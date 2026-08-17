# RoboFoundation

Foundation cho app giao dịch chứng khoán & quản lý danh mục — React Native (Expo SDK 57, CNG, New Architecture), chuẩn bảo mật fintech, test harness đầy đủ, CI/CD không phụ thuộc EAS.

> ⚠️ **Đây là một _foundation_ (nền tảng khởi đầu), KHÔNG phải sản phẩm hoàn chỉnh.**
> Mọi thành phần — feature mẫu, mock (in-memory / mock WS), control bảo mật, pattern — là **điểm khởi đầu cần được enhance/điều chỉnh** cho phù hợp yêu cầu thực tế (backend thật, auth thật, siết bảo mật, thêm test), không nên coi là bản cuối hay bất biến. Xem `docs/project-roadmap.md` và `docs/security-posture.md` cho phần "phải làm trước prod".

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
| `npm run start:staging` / `android:staging` / `ios:staging` | Chạy với env staging (`.env.staging`, copy từ `.env.staging.example`) |

E2E + đo hiệu năng device: xem `e2e/README.md`.

## Environments

3 môi trường qua `APP_ENV` (`development` mặc định / `staging` / `production`): bundle id suffix `.dev`/`.staging` cho phép cài song song, tên app hiển thị khác nhau, còn `EXPO_PUBLIC_*` load từ file `.env`/`.env.staging` (local) hoặc repo variables (CI). Chi tiết + bảng variables: `docs/ci-cd.md`.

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

## Custom Skills

Các skill **tuỳ chỉnh riêng cho dự án** (nằm trong `.claude/skills/`). Gõ lệnh tương ứng trong Claude Code để dùng.

> ⚠️ **Quy ước:** mọi skill custom mới **đều phải được thêm vào bảng này** để cả team biết và dùng — như một skill list chung.

| Skill | Lệnh | Mục đích |
|---|---|---|
| onboard-member | `/onboard-member` | Onboard kỹ sư mới theo kiểu senior kèm junior: bám code thật, từng bước nhỏ, luôn giải thích *why*. Dùng khi có người mới vào hoặc muốn hiểu foundation/kiến trúc. 2 nhánh: tour kiến trúc (đọc code rồi dạy) & build feature thực hành (bottom-up, verify từng bước). Trả lời theo ngôn ngữ người học. |
| decision-record | `/decision-record` | Ghi lại quyết định dự án dưới dạng ADR trong `docs/decisions/` để team truy vết lý do sau này. Dùng khi có quyết định/trade-off, chọn lib–pattern–threshold–schema, hoặc trả lời câu hỏi "vì sao làm thế này". 2 mức: 1 dòng trong Decision log, hoặc file ADR đánh số cho trade-off thật. |
