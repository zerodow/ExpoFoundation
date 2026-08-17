# CI/CD

Triết lý: CI chỉ chạy những gì dev chạy được local (`npm run verify` là mirror); mọi bước cần credential đều guard — pipeline XANH từ ngày 0, "sáng dần" khi secrets được thêm.

## Pipelines

| Workflow | Trigger | Nội dung |
|---|---|---|
| `pr-checks.yml` | PR + push main | verify (lint+type+test+coverage) · expo config sanity · gitleaks · osv-scanner |
| `build-dev.yml` | push main | quality gate → Android release build (ký nếu có keystore) → Firebase distribute (nếu có) · iOS build (bật bằng repo var `IOS_BUILD_ENABLED=true`) |
| `nightly-e2e-perf.yml` | cron 01:30 VN | build E2E APK → emulator KVM → Maestro flows → Flashlight + budget check (`PERF_GATE=warn`) |
| `release.yml` | tag `v*` | quality + hardening gate (chặn placeholder pins) → environment `production` (manual approval) → Play internal + TestFlight → sourcemaps Sentry → GitHub Release notes |

## Environments (APP_ENV)

`app.config.ts` đọc `APP_ENV` (`development` mặc định / `staging` / `production`) — quyết định suffix bundle id (`.dev` / `.staging` / trống) và tên hiển thị app (CFBundleDisplayName + strings.xml qua `plugins/with-android-app-label.ts`). `expo.name` giữ nguyên `RoboFoundation` cho mọi env vì prebuild sinh tên Xcode project/scheme từ nó và Fastfile hardcode scheme này.

| Env | Ai build | Bundle id | Giá trị `EXPO_PUBLIC_*` từ đâu |
|---|---|---|---|
| development | local (`npm start`, `expo run:*`) | `com.robofoundation.app.dev` | `.env` (copy từ `.env.example`) |
| staging | local (`npm run start:staging` / `android:staging` / `ios:staging`) hoặc `build-dev.yml` | `com.robofoundation.app.staging` | local: `.env.staging` (copy từ `.env.staging.example`, load qua dotenv-cli) · CI: repo variables `STAGING_*` |
| production | `release.yml` (tag `v*`) | `com.robofoundation.app` | repo variables `PROD_*` (hardening gate chặn release nếu thiếu) |

Ngoại lệ: nightly E2E build đặt `APP_ENV=production` (bundle id không suffix) vì Maestro flows + Flashlight hardcode `appId: com.robofoundation.app` — endpoint vẫn trỏ mock qua env của workflow.

`EXPO_PUBLIC_*` được inline vào JS bundle lúc build → **không phải secret**; secret thật vẫn đi qua GitHub Secrets như bảng dưới.

## Secrets matrix (Settings → Secrets and variables → Actions)

| Secret | Dùng bởi | Lấy từ đâu |
|---|---|---|
| `ANDROID_KEYSTORE_B64` | build-dev, release | `base64 -i release.keystore` (tạo bằng keytool, giữ bản gốc trong vault) |
| `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD` | build-dev, release | Lúc tạo keystore |
| `PLAY_STORE_CREDENTIALS_JSON_B64` | release | Service account JSON (Play Console → API access), base64 |
| `MATCH_GIT_URL` / `MATCH_PASSWORD` | ios build | Private repo chứa certs + passphrase match |
| `APP_STORE_CONNECT_API_KEY_B64` / `_KEY_ID` / `_ISSUER_ID` | release iOS | App Store Connect → Keys (.p8 base64) |
| `FIREBASE_APP_ID` / `FIREBASE_CREDENTIALS_JSON_B64` | build-dev distribute | Firebase console + service account |
| `SENTRY_AUTH_TOKEN` / `SENTRY_ORG` / `SENTRY_PROJECT` | release sourcemaps | sentry.io → Auth Tokens |

Repo **variables** (không phải secret — giá trị bị inline vào bundle):

| Variable | Dùng bởi | Ý nghĩa |
|---|---|---|
| `IOS_BUILD_ENABLED=true` | build-dev, release | Bật job iOS (mặc định tắt cho tới khi có signing) |
| `STAGING_API_URL` / `STAGING_WS_URL` / `STAGING_SENTRY_DSN` | build-dev | Endpoint staging cho build phân phối nội bộ |
| `PROD_API_URL` / `PROD_WS_URL` / `PROD_SENTRY_DSN` | release | Endpoint production — hardening gate fail nếu `PROD_API_URL`/`PROD_WS_URL` chưa set |

Lưu ý iOS staging: bundle id `.staging` cần được đăng ký trong App Store Connect + provisioning qua match trước khi bật `IOS_BUILD_ENABLED` cho build-dev.

## Ghi chú vận hành

- Build đầy đủ (prebuild + gradle/xcode) ~25-35 phút — quality gate tách job riêng để fail nhanh.
- `SENTRY_DISABLE_AUTO_UPLOAD=true` trong build không-release (plugin Sentry không chặn build khi thiếu token).
- Nightly E2E build đặt `E2E_BUILD=true` → cleartext cho emulator↔host; **không bao giờ** dùng flag này cho build phát hành.
- Chuyển perf gate sang chặn cứng: đặt env `PERF_GATE=fail` trong nightly sau khi baseline ổn (~1 tháng dữ liệu).
- Lần chạy iOS đầu: kiểm tra Xcode version trên `macos-14` image, chỉnh bước "Pin Xcode" nếu 16.2 không còn.
