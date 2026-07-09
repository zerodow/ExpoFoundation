# RoboFoundation

Foundation cho app giao dịch chứng khoán & quản lý danh mục — React Native (Expo SDK 57, CNG, New Architecture), chuẩn bảo mật fintech, test harness đầy đủ, CI/CD không phụ thuộc EAS.

## Quickstart

```bash
npm ci
cp .env.example .env

# Terminal 1 — mock backend (tick storm + REST)
npm run mock:ws -- --rest

# Terminal 2 — dev client (cần build 1 lần: npx expo run:android|ios)
npm start
```

Đăng nhập dev: username/password bất kỳ (≥3/≥6 ký tự) — mock chấp nhận tất cả.

## Scripts

| Script | Chức năng |
|---|---|
| `npm run verify` | Gate đầy đủ: lint + typecheck + test + coverage (mirror của CI) |
| `npm test` / `npm run test:coverage` | Jest (+ coverage ≥80% cho `src/core` + utils) |
| `npm run test:perf` / `test:perf:baseline` | Reassure — perf regression JS render |
| `npm run mock:ws [-- --speed 10 --rest --chaos]` | Mock WS market + REST sidecar |
| `npm run lint` / `typecheck` / `format` | Từng gate riêng |

E2E + đo hiệu năng device: xem `e2e/README.md`.

## Kiến trúc 10 dòng

- **CNG**: `ios/`/`android/` sinh từ `app.config.ts` qua prebuild — không commit, không sửa tay. Native code trong `modules/`, project mutation qua `plugins/`.
- **Realtime**: tick KHÔNG BAO GIỜ chạm React state — WS → coalesce (latest-wins, 100ms) → external store → `useQuote` per-symbol → chỉ ô đổi giá re-render.
- **Contract-first**: zod schemas (`src/core/api/contracts/`) là nguồn sự thật duy nhất; app, mock WS server và MSW dùng chung. Swap backend thật = viết `TickSource` implementation mới.
- **Auth**: access token in-memory, refresh token trong Keychain/Keystore, single-flight refresh, biometric gate, sign-out wipe toàn bộ.
- **Security**: pinning + freeRASP + screen-capture protection + threat policy — xem `docs/security-posture.md`.

## Docs

- `docs/system-architecture.md` — kiến trúc chi tiết + sơ đồ realtime
- `docs/code-standards.md` — quy ước dự án
- `docs/security-posture.md` — trạng thái control bảo mật + việc phải làm trước prod
- `docs/native-integration-guide.md` — thêm native module / wrap vendor SDK (eKYC...)
- `docs/ci-cd.md` — pipelines + bảng secrets
- `docs/project-roadmap.md` — việc tiếp theo sau foundation
