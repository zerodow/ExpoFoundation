# Security Posture

Trạng thái các control bảo mật của foundation. Cập nhật khi thêm/bớt control.

## Controls đang bật

| Control | Cơ chế | Code | Trạng thái |
|---|---|---|---|
| SSL public-key pinning | react-native-ssl-public-key-pinning (OkHttp/TrustKit), init runtime | `src/core/security/pinning.ts` + `pinning-config.ts` | Wired — CHỜ pin hash thật (xem bên dưới) |
| RASP (root/JB, hooks, tamper, emulator...) | freeRASP 5.x, Expo plugin | `src/core/security/rasp.ts`, plugin trong `app.config.ts` | Wired — chờ signing hash + Team ID + xác nhận license |
| Threat policy | Ma trận threat→allow/warn/block, dev vs prod | `src/core/security/threat-policy.ts` | Hoạt động |
| Secure storage | expo-secure-store (Keychain/Keystore), refresh token gated biometric | `src/core/security/secure-storage.ts` | Hoạt động; xử lý invalidation khi đổi sinh trắc học |
| Biometric gate | expo-local-authentication; lock sau 60s background | `session-gate.ts`, `use-session-lifecycle.ts` | Hoạt động; degrade khi không có hardware |
| Chống screenshot | expo-screen-capture: FLAG_SECURE (Android only); bật trên order ticket + portfolio. iOS TẮT — secure-field glitch UIKit làm đen window khi đổi view hierarchy nhanh; chờ M6 privacy overlay | `screen-protection.ts` | Android hoạt động / iOS chờ M6 |
| Obfuscation | Hermes bytecode + R8 (`enableProguardInReleaseBuilds`) | `app.config.ts` (expo-build-properties) | Bật cho release build |
| Cleartext | `usesCleartextTraffic: false` | `app.config.ts` | Bật |
| Crash/observability | Sentry (no-op khi thiếu DSN, không gửi PII) | `sentry.ts` | Wired — chờ DSN |
| Security event bus | Bus typed nội bộ; RASP/pinning/screenshot đổ về đây; Sentry breadcrumb | `security-events.ts` | Hoạt động |
| OTA | expo-updates TẮT hoàn toàn | `app.config.ts` (`updates.enabled: false`) | Theo quyết định compliance |
| Secret scanning + dep audit CI | gitleaks + osv-scanner mỗi PR | `.github/workflows/pr-checks.yml` | Hoạt động |

## Threat policy matrix (prod)

block: privilegedAccess, appIntegrity, hooks · warn: unofficialStore, debug, simulator, deviceBinding, obfuscationIssues, devMode, passcode, screenRecording · allow: screenshot (đã chặn bằng FLAG_SECURE). Dev build hạ block→warn để dev được. Nguồn: `threat-policy.ts`.

## Việc user PHẢI làm trước production

1. **Pin hashes**: thay placeholder trong `pinning-config.ts` bằng SPKI SHA-256 thật (lệnh openssl trong file), luôn có pin backup. Bật `EXPO_PUBLIC_PINNING_ENABLED=true` cho build prod.
2. **freeRASP**: điền release signing hash + Apple Team ID trong `rasp.ts`; đăng ký watcherMail trên Talsec portal; **xác nhận license thương mại với Talsec** (ranh giới free tier cho app fintech có doanh thu chưa rõ).
3. **Sentry**: tạo project, đặt `EXPO_PUBLIC_SENTRY_DSN` + secrets CI (`SENTRY_AUTH_TOKEN/ORG/PROJECT`) cho sourcemap upload.

## Rotation runbook (pinning)

Cert sắp hết hạn → tạo key mới → thêm pin MỚI làm backup vào `pinning-config.ts` → release app (pin cũ + mới) → sau khi đủ adoption, xoay cert server sang key mới → release sau xóa pin cũ. Không bao giờ chỉ có 1 pin.

## Open hardening items (từ code review 2026-07-09)

- **H4**: `requireAuthentication` trên refreshToken cần kiểm chứng trên thiết bị thật (iOS chưa enroll biometric + Android không lock screen) — nếu chặn login, đổi sang accessibility `WHEN_UNLOCKED_THIS_DEVICE_ONLY` và giữ gate biometric ở tầng UX.
- **H6**: WS chưa có auth seam (token handshake) — thêm khi backend chốt protocol; mock hiện broadcast orderUpdate cho mọi client.
- **M2**: backoff bị reset ngay khi open — server accept-rồi-đóng sẽ tạo vòng reconnect ~500ms; thêm grace period trước khi reset attempt.
- **M5**: biometric gate degrade-open khi thiết bị không enroll — prod nên fail-closed hoặc fallback device credential (quyết định policy của user).
- **M6**: chưa có privacy overlay che app-switcher snapshot; lock chạy on-resume nên có 1 frame lộ nội dung.

## Open hardening items

- **Device attestation (Play Integrity / App Attest)**: npm `expo-app-integrity` là package bên thứ 3 cũ (peer SDK 48) — ĐÃ LOẠI. Interface sẵn tại `attestation.ts` (noop provider); triển khai native qua local Expo Module (`modules/`, hạ tầng phase 8) khi backend có endpoint `/attest`. 
- iOS screenshot: secure-field technique có edge case với custom GL view — test khi thêm chart Skia.
- CI release gate kiểm tra `EXPO_PUBLIC_PINNING_ENABLED=true` + không còn chuỗi PLACEHOLDER — thêm ở phase 10.
