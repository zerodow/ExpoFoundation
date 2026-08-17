# E2E & Device Performance

Maestro (functional) + Flashlight (FPS/CPU/RAM, Android-only). Chạy tự động mỗi đêm qua `.github/workflows/nightly-e2e-perf.yml`; hướng dẫn này cho chạy tay.

## Chạy local (Android)

```bash
# 1. Mock backend (storm x10 + REST) — terminal riêng
npm run mock:ws -- --speed 10 --rest

# 2. Build E2E (cleartext bật cho emulator → host)
# APP_ENV=production để giữ bundle id com.robofoundation.app — Maestro flows
# và Flashlight hardcode appId này (env khác sẽ thêm suffix .dev/.staging).
export APP_ENV=production E2E_BUILD=true \
       EXPO_PUBLIC_API_URL=http://10.0.2.2:8082 \
       EXPO_PUBLIC_WS_URL=ws://10.0.2.2:8083 SENTRY_DISABLE_AUTO_UPLOAD=true
npx expo prebuild --platform android --no-install
(cd android && ./gradlew assembleRelease)
adb install android/app/build/outputs/apk/release/app-release.apk

# 3. Functional flows
maestro test e2e/flows/login.yaml e2e/flows/price-board-ticking.yaml e2e/flows/place-order.yaml

# 4. Perf measurement + budget check (PERF_GATE=fail để chặn cứng)
./e2e/scripts/run-flashlight.sh
```

Cài CLI: `curl -Ls "https://get.maestro.mobile.dev" | bash` · `curl https://get.flashlight.dev | bash`.

## Perf budgets

Nguồn duy nhất: `e2e/config/perf-budgets.json` (score ≥70, fps ≥55, cpu ≤85%, ram ≤600MB; cold start <2s, TTI board <1.5s). Checker: `e2e/scripts/check-budgets.cjs` — gate mặc định `warn` tháng đầu, chuyển `PERF_GATE=fail` khi baseline ổn định.

## Ghi chú

- **Biometric**: emulator không enroll → gate degrade-open theo policy dev; flow hủy-biometric chỉ test được trên thiết bị thật có enrollment.
- **iOS perf**: Flashlight không hỗ trợ iOS. Quy trình tay: build release lên thiết bị, Xcode Instruments (Core Animation FPS + Time Profiler) trong lúc chạy `maestro test e2e/flows/watchlist-scroll.yaml`. Ghi kết quả vào PR/report.
- **Cold start**: đo bằng `flashlight test` với `--testCommand "maestro test e2e/flows/login.yaml"` — app launch nằm trong flow.
- Selector dùng `testID` — quy ước: `screen-*`, `price-row-{ticker}`, `order-*`, `login-*`. Flow đầu chạy trên CI có thể cần chỉnh selector nhỏ (chưa chạy trên emulator thật trong lúc dựng foundation — known follow-up).
