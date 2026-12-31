# Tra Chữ — frontend (Next.js + Bootstrap)

Ứng dụng tra cứu chữ Nôm, chỉ đọc. Toàn bộ giao diện quản trị và API cập nhật dữ liệu nằm ở bản
Vaadin trong `backend/` và **không** được triển khai ở đây.

## Chạy

```bash
# 1. Backend (Spring Boot) — cổng 8080
cd ../backend
./mvnw spring-boot:run

# 2. Frontend — cổng 3000
cd ../frontend
npm install
npm run dev
```

Mở http://localhost:3000.

Nếu backend chạy ở địa chỉ khác, tạo `frontend/.env.local`:

```
BACKEND_URL=http://localhost:8080
```

Khi deploy frontend, đặt biến môi trường `BACKEND_URL` thành URL backend có thể truy cập từ máy chủ frontend (ví dụ `https://api.nom.ap.vn/trachu`) rồi deploy lại.

Tab **Quản lý** được ẩn mặc định và luôn ẩn ở môi trường production. Để hiện tab
khi phát triển nội bộ, đặt `SHOW_ADMIN_TAB=true` trong `frontend/.env.local` rồi
khởi động lại frontend. Tệp này được Git bỏ qua.

## Trang

| Đường dẫn | Nội dung |
|---|---|
| `/` | Giới thiệu và ô tra cứu |
| `/search?q=...` | Danh sách kết quả tra cứu |
| `/entity/[id]` | Mục từ: chữ, cách đọc, ý nghĩa, cấu tạo, dị thể, ví dụ… |

## API sử dụng (chỉ đọc)

| Endpoint | Mô tả |
|---|---|
| `GET /api/search?q=...&limit=...` | Tra cứu theo quốc ngữ / chữ Nôm / âm đọc |
| `GET /api/entities/{id}` | Chi tiết một thực thể |
| `GET /api/structures/{id}` | Cấu tạo: ký tự bao, các bộ, xâu IDS |
| `GET /api/structures/{id}/tree` | Cây cấu tạo (đệ quy, kèm phân loại hình bàng / thanh bàng) |
| `GET /api/config` | Trạng thái cấu hình, ví dụ `{"updateEnabled":false}` |

## API cập nhật (mặc định TẮT)

Backend đọc cấu hình `app.api.update.enabled` (trong `backend/src/main/resources/application.properties`,
hoặc `application.private.properties` nếu muốn giữ riêng):

```properties
app.api.update.enabled=false   # mặc định: controller cập nhật không được đăng ký
```

- **Khi tắt**: các đường dẫn `/api/update/**` trả **404** kèm JSON giải thích
  (`{"error": "...", "updateEnabled": false, "hint": "..."}`) — do `ApiFallbackController`.
- **Khi bật** (`true`): các endpoint sau được đăng ký:

| Endpoint | Mô tả |
|---|---|
| `PUT /api/update/entities/{id}` | Cập nhật `description`, `compound`, `attested`, `standardised` (trường `null` giữ nguyên) |
| `PUT /api/update/characters/{unicode}` | Cập nhật `ids`, `additionalStrokeNumber`, `totalStrokeNumber` |

Ví dụ:

```bash
curl -X PUT http://localhost:8080/api/update/entities/363 \
     -H 'Content-Type: application/json' \
     -d '{"attested":true}'
```

Lưu ý: khi bật, `/api/update/**` không yêu cầu đăng nhập (CSRF cũng đã tắt cho `/api/**`),
nên chỉ bật ở môi trường tin cậy (máy cá nhân, mạng nội bộ).

## Cấu trúc

```
frontend/
├── app/
│   ├── layout.tsx          # khung trang, nạp Bootstrap
│   ├── page.tsx            # trang chủ
│   ├── search/page.tsx     # kết quả tra cứu
│   └── entity/[id]/page.tsx# mục từ
├── components/
│   ├── SearchForm.tsx
│   ├── NomGlyph.tsx        # chữ Nôm + chú thích âm đọc phía trên (HnomQngu bản cũ)
│   └── StructureTree.tsx   # sơ đồ cấu tạo (AnalyseStructure bản cũ)
├── lib/api.ts              # gọi backend
└── lib/types.ts            # kiểu dữ liệu DTO
```
