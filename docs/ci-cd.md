# CI/CD

Triết lý: CI chỉ chạy những gì dev chạy được local (`npm run verify` là mirror); mọi bước cần credential đều guard — pipeline XANH từ ngày 0, "sáng dần" khi secrets được thêm.

## Pipelines

| Workflow | Trigger | Nội dung |
|---|---|---|
| `pr-checks.yml` | PR + push main | verify (lint+type+test+coverage) · expo config sanity · gitleaks · osv-scanner |
| `build-dev.yml` | push main | quality gate → Android release build (ký nếu có keystore) → Firebase distribute (nếu có) · iOS build (bật bằng repo var `IOS_BUILD_ENABLED=true`) |
| `nightly-e2e-perf.yml` | cron 01:30 VN | build E2E APK → emulator KVM → Maestro flows → Flashlight + budget check (`PERF_GATE=warn`) |
| `release.yml` | tag `v*` | quality + hardening gate (chặn placeholder pins) → environment `production` (manual approval) → Play internal + TestFlight → sourcemaps Sentry → GitHub Release notes |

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

Repo **variable**: `IOS_BUILD_ENABLED=true` để bật job iOS (mặc định tắt cho tới khi có signing).

## Ghi chú vận hành

- Build đầy đủ (prebuild + gradle/xcode) ~25-35 phút — quality gate tách job riêng để fail nhanh.
- `SENTRY_DISABLE_AUTO_UPLOAD=true` trong build không-release (plugin Sentry không chặn build khi thiếu token).
- Nightly E2E build đặt `E2E_BUILD=true` → cleartext cho emulator↔host; **không bao giờ** dùng flag này cho build phát hành.
- Chuyển perf gate sang chặn cứng: đặt env `PERF_GATE=fail` trong nightly sau khi baseline ổn (~1 tháng dữ liệu).
- Lần chạy iOS đầu: kiểm tra Xcode version trên `macos-14` image, chỉnh bước "Pin Xcode" nếu 16.2 không còn.
