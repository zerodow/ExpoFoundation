# Code Standards

Quy ước riêng của dự án — bổ sung cho lint/prettier (tự động hóa rồi, không nhắc lại).

## Quy tắc kiến trúc

- **Tick không chạm React state**: mọi dữ liệu real-time đi qua `TickStore` + `useQuote`. KHÔNG BAO GIỜ setState/context per-tick. Integration test khóa hành vi này.
- **Contract-first**: mọi shape dữ liệu qua biên (REST/WS) khai báo zod trong `src/core/api/contracts/` TRƯỚC, cả app lẫn mocks import từ đó. Response nào cũng `safeParse`.
- **Phụ thuộc một chiều**: `app → features → core`. Feature không import feature. `shared` thuần túy.
- **Native**: code trong `modules/`, project mutation trong `plugins/` — không sửa `ios/`/`android/` (không tồn tại trong git). Xem `docs/native-integration-guide.md`.
- **Secrets**: không bao giờ trong code/bundle; runtime config qua `EXPO_PUBLIC_*`, build secrets qua GitHub Secrets. Placeholder phải chứa chuỗi `PLACEHOLDER` (release gate grep nó).

## Quy ước code

- File kebab-case; component export PascalCase; hooks `use-*.ts`.
- zustand selector: primitive/stable reference only — mảng dẫn xuất phải `useMemo` (xem `orders-screen.tsx`).
- Formatter (`Intl.NumberFormat`) là singleton module-level — không tạo trong render.
- `testID` bắt buộc cho phần tử E2E chạm tới: `screen-*`, `price-row-{ticker}`, `order-*`, `login-*`.
- Error tầng API: `ApiError` / `ContractViolationError` / taxonomy secure-storage — không throw string/Error trần từ core.

## Testing

- Gate: coverage ≥80% (`src/core`, `src/shared/utils`); realtime core giữ ≥85%.
- Fake timers cho mọi logic thời gian; KHÔNG sleep thật trong unit test.
- RNTL v14: `await render(...)`; test có RHF-validation-error path → 1 render/file (xem `login-screen-test-helpers.tsx` — renderer poisoning).
- Node-only tests (mock server, scripts) đánh dấu `/** @jest-environment node */`.
- Perf: component nóng mới → thêm Reassure perf-test (`__perf__/*.perf-test.tsx`), commit baseline.

## Commit

Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`...), không AI attribution, mô tả invariant thay vì nhắc plan/phase ID.
