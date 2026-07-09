# Native Integration Guide

Cách team tích hợp native code và vendor SDK (eKYC, SmartOTP, chữ ký số) trong kiến trúc CNG. Ví dụ mẫu hoạt động: `modules/device-security-probe`.

## Nguyên tắc

- `ios/`/`android/` là artifact sinh từ `npx expo prebuild` — KHÔNG commit, KHÔNG sửa tay.
- Native code CỦA TA sống trong `modules/<tên-module>/` (Expo Modules API, Swift + Kotlin).
- Mọi thay đổi native PROJECT (gradle, manifest, plist, embed framework) biểu diễn bằng config plugin trong `plugins/` — chạy lại được vô hạn lần qua mọi lần upgrade RN.

## 1. Tạo local module mới

```bash
npx create-expo-module@latest --local <ten-module> --no-example   # chạy từ REPO ROOT
```

Cấu trúc chuẩn (xem `modules/device-security-probe`): `expo-module.config.json` khai báo module class hai nền tảng; Kotlin ở `android/src/main/java/...`; Swift ở `ios/`; API TS ở `src/index.ts` — **resolve native bằng `requireNativeModule` tại thời điểm GỌI** (không phải import) để jest/checkout mới không vỡ; caller try/catch.

Dev loop: sửa native → `npx expo prebuild --clean` (nếu cần) → `npx expo run:android|ios`. JS wrapper test bằng jest với `jest.mock` đường dẫn module.

## 2. Wrap vendor SDK đóng (eKYC/SmartOTP/ký số)

Timebox spike: **4 ngày/SDK** (quyết định brainstorm). Quy trình:

1. Đặt binary vào `vendor/<ten-sdk>/` (`.aar`, `.xcframework`) — thư mục này gitignored nếu license cấm redistribute; ghi hướng dẫn tải vào README của vendor dir.
2. Copy `plugins/with-vendor-sdk-template.ts` → `plugins/with-<ten-sdk>.ts`, adapt: flatDir repo + dependency (Android), usage strings (iOS), permissions, proguard rules. Template minh họa đủ 5 loại mod: `withProjectBuildGradle`, `withAppBuildGradle`, `withAndroidManifest`, `withInfoPlist`, `withDangerousMod`.
3. Tạo local module bridge (bước 1) gọi API của SDK; nếu SDK tự present màn hình native (camera eKYC), gọi từ module — hoạt động bình thường với expo-router (native-stack là UINavigationController/Fragment thật).
4. Đăng ký plugin vào `app.config.ts`, verify: `npx expo config --type prebuild` rồi `npx expo prebuild --platform android --no-install` phải sinh project sạch.
5. Nếu vendor có sẵn RN wrapper (VNPT eKYC, FPT.AI có) → dùng wrapper của họ, thường chỉ cần config plugin rất mỏng hoặc không cần.

## 3. Cửa thoát (escape hatch) — quyết định reversible

Nếu sau timebox SDK vẫn kẹt với CNG:

```bash
npx expo prebuild --clean
git add ios android && git commit -m "chore: commit native projects (hybrid mode)"
```

Sau đó sửa native project trực tiếp theo docs vendor. **Không mất dòng code nào** — bridge trong `modules/` và toàn bộ JS giữ nguyên. Đánh đổi: upgrade RN từ đó trở đi phải diff native tay. Ghi quyết định vào `docs/security-posture.md` hoặc ADR.

## 4. Verify native compile

Local gate của repo (lint/typecheck/jest) KHÔNG compile native. Compile được verify ở: dev machine (`npx expo run:android|ios`) và CI build workflow (phase build-dev). Trước khi merge module mới: chạy được app trên ít nhất 1 nền tảng.

## Checklist thêm module/SDK mới

- [ ] Module scaffold từ repo root, nằm trong `modules/`
- [ ] API TS lazy-resolve native, caller có nhánh degrade
- [ ] jest test cho JS wrapper (mock native)
- [ ] Config plugin (nếu đụng native project) + `npx expo config --type prebuild` xanh
- [ ] `npm run verify` xanh
- [ ] Chạy thật trên 1 nền tảng, ghi kết quả vào PR
