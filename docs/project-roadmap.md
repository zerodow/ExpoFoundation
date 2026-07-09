# Project Roadmap (hậu foundation)

Foundation (10 phases, hoàn thành 2026-07-09) = skeleton + vertical slice: auth+biometric, price board real-time, order ticket mock lifecycle, security hardening, test harness, CI/CD. Dưới đây là việc tiếp theo theo thứ tự khuyến nghị.

## Ngay lập tức (tuần đầu sau khi dậy 😴)

1. **Chạy app lần đầu trên máy dev**: `npx expo run:android` (hoặc ios) + `npm run mock:ws -- --rest` — xác nhận dev-client build compile native (local gate không compile native được).
2. **Chạy nightly E2E lần đầu** (workflow_dispatch) — selector Maestro có thể cần chỉnh nhỏ.
3. **Liên hệ Talsec** xác nhận license freeRASP cho app fintech thương mại.
4. **Push repo lên GitHub** + bật Actions; thêm secrets theo `docs/ci-cd.md` khi có.

## Chặng 1 — Kết nối backend thật

- Auth seam cho WS (token handshake) — review finding H6; contract đề xuất: hello frame sau open.
- `WsTickSource` cho protocol thật của backend (nếu khác JSON envelope → transport mới, UI không đổi).
- REST thật thay MSW fixtures; `GET /orders` re-sync (mock chỉ có stream).
- Attestation endpoint `/attest` + native provider (Play Integrity/App Attest qua local module — interface sẵn ở `attestation.ts`).

## Chặng 2 — Tính năng giao dịch đầy đủ

- eKYC vendor SDK spike (timebox 4 ngày, theo `docs/native-integration-guide.md`).
- Symbol picker + market depth (bid/ask 3 mức đã có trong contract).
- Portfolio thật (P&L, giá vốn) + chart Skia (victory-native-xl đã chọn; đo trước khi cân nhắc native chart).
- SmartOTP + chữ ký số SDK.
- Push notifications (lệnh khớp) — cân nhắc expo-notifications + FCM/APNs.

## Chặng 3 — Hardening trước production

Danh sách đầy đủ trong `docs/security-posture.md`: pin hashes thật + bật pinning, signing hash freeRASP, H4 (kiểm chứng secure-store trên thiết bị), M5 (fail-closed biometric prod), M6 (privacy overlay app-switcher), M2 (backoff grace), Sentry DSN, `PERF_GATE=fail`.

## Nợ kỹ thuật đã biết (có chủ đích)

- iOS perf automation không có (Flashlight Android-only) — quy trình Instruments tay trong `e2e/README.md`.
- Maestro flows chưa chạy trên emulator thật lần nào (foundation dựng offline) — lần chạy đầu là gate thật.
- RNTL v14 + RHF error path: 1 render/file workaround (`login-screen-test-helpers.tsx`) — theo dõi upstream fix.
- `jest-expo` transformIgnorePatterns override thủ công cho @sentry — bỏ khi jest-expo cập nhật.
