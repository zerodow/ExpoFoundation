# System Architecture

## Tech anchor

Expo SDK 57 / RN 0.86 / React 19.2, New Architecture (bắt buộc), TypeScript strict, CNG (prebuild, không commit native dirs, không OTA, không EAS). Quyết định gốc: `plans/reports/brainstorm-260709-1203-rn-stock-trading-foundation-report.md`.

## Module boundaries

```
app/                # expo-router routes (mỏng — chỉ mount features)
src/core/           # hạ tầng, KHÔNG business logic
  api/              # http client (zod-validated), token manager, contracts/
  realtime/         # TickSource, ws client, tick store, flush, subscriptions
  security/         # pinning, RASP, secure storage, session gate, event bus
  theme/ i18n/
src/features/       # auth, watchlist, order, portfolio — mỗi feature tự chứa
src/shared/         # UI kit + utils thuần
modules/            # native code (Expo Modules API) — device-security-probe mẫu
plugins/            # config plugins (vendor SDK template)
mocks/              # mock WS market server + REST sidecar + MSW handlers
e2e/                # Maestro flows + Flashlight harness + perf budgets
```

Quy tắc phụ thuộc: `app → features → core → (nothing)`. `shared` không import feature/core-api. Features không import lẫn nhau (ngoại lệ có chủ đích: auth sign-out wipe orders store — composition ở app layer nếu mở rộng).

## Realtime pipeline (trái tim performance)

```
WS frame → zod parse → FlushScheduler.push (Map, latest-wins)
   └─ mỗi 100ms → TickStore.apply(batch) → notify per-ticker
        └─ useQuote(ticker) [useSyncExternalStore] → CHỈ PriceRow đó re-render
              └─ flash animation: Reanimated shared value (UI thread)
```

- `TickSource` interface = seam duy nhất với backend. `WsTickSource` (prod/dev), `MemoryTickSource` (test). Backend thật = implementation mới, không đụng UI.
- Reconnect: exponential backoff + jitter (cap 30s); heartbeat ping 15s, 2 miss → degraded → reconnect; socket identity guard chống race disconnect/connect.
- Subscriptions: refcount theo symbol, theo viewport (FlashList viewability, debounce 150ms), tự resubscribe khi reopen.
- `send()` (đặt lệnh): ghi trực tiếp, KHÔNG queue — trả false khi link không open.

## Auth & session

Login (RHF+zod) → `LoginResponse` → access token in-memory + refresh token Keychain/Keystore (expo-secure-store) → biometric gate (cold start + background >60s). 401 → single-flight refresh (timeout 10s, generation counter) → retry 1 lần; refresh fail → teardown session toàn bộ (tokens + orders store + query cache). WS envelope contract: `src/core/api/contracts/ws-envelope.ts` (subscribe/unsubscribe/ping/placeOrder ⇄ tick/orderUpdate/pong).

## Decision log

| Quyết định | Lý do | Nguồn |
|---|---|---|
| Expo+CNG thay vì bare RN | Runtime perf ngang nhau; upgrade rẻ 5-10×; local modules + config plugins cover vendor SDK | Brainstorm §3 |
| Tick ngoài React state | Re-render là chi phí lớn nhất của price board | Brainstorm §5, chứng minh bằng integration test |
| Zod v4 classic import | Chạy sạch trong jest-expo env; theo dõi bug navigator trên device | Deviation phase 3 |
| Bỏ expo-app-integrity | Package npm là bên thứ 3 cũ (peer SDK 48), không phải official | Deviation phase 7; attestation.ts giữ interface |
| Maestro thay Detox | Expo support chính thống hơn, setup CI đơn giản | Research phase 9 |
