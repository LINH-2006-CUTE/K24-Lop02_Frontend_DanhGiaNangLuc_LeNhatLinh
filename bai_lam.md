# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 04
- **Họ tên:**
- **Lớp:**
- **Link repository:**
- **Hệ điều hành (Windows/macOS):**
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):**
- **Phiên bản Node.js (gõ `node -v`):**

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục homechef_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [x] 4.1.1. Bố cục trang
- [x] 4.1.2. Bảng sản phẩm
- [x] 4.1.3. Định dạng dữ liệu
- [x] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục homechef_admin.

- [x] 4.2.1. Tải danh sách
- [x] 4.2.2. Form thêm sản phẩm
- [x] 4.2.3. Gửi form
- [x] 4.2.4. Sửa sản phẩm
- [x] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [x] 4.3.1. Tìm kiếm và lọc
- [x] 4.3.2. Phân trang
- [x] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Chạy API ở chế độ chậm bằng lệnh `npm run api:cham` (request có từ khoá bắt đầu bằng "noi" trễ 2,5 giây; request khác trễ 0,1 giây) và mở trang `/products`.
2. Gõ "noi" vào ô tìm kiếm (`search-input`) và đợi khoảng 0,5 giây để request `GET /api/products?q=noi` được gửi đi.
3. Trong lúc request "noi" chưa phản hồi (trước 2,5 giây), xoá nhanh và gõ "dao" vào ô tìm kiếm (đợi 450 ms để gửi request `GET /api/products?q=dao`).
4. Quan sát bảng sản phẩm sau khi request "dao" trả về (0,1 giây) và tiếp tục đợi thêm hơn 2 giây nữa.
```

Kết quả hiển thị:

```text
Lúc đầu bảng hiển thị đúng các sản phẩm của "dao", nhưng khoảng 2 giây sau khi request "noi" trả về muộn hơn, bảng bị ghi đè thành danh sách sản phẩm của "noi" trong khi ô tìm kiếm vẫn đang là "dao".
```

Kết quả đúng:

```text
Bảng sản phẩm phải giữ nguyên danh sách khớp với từ khoá mới nhất là "dao" (24 sản phẩm), và request cũ của "noi" phải bị huỷ bỏ, không được cập nhật đè lên giao diện.
```

#### b) Vì sao hook hiển thị sai

Hook `useProductSearch_ai.js` bị lỗi tranh chấp thứ tự phản hồi bất đồng bộ (race condition): khi tham số tìm kiếm đổi và gửi request mới, hook không huỷ request trước đó bằng `AbortController` và cũng không kiểm tra trạng thái cleanup trước khi gọi `setData` / `setTotal`. Do đó request gửi trước nhưng phản hồi chậm hơn ("noi", 2,5 giây) vẫn chạy `setData` sau request gửi sau ("dao", 0,1 giây) và ghi đè kết quả cũ lên giao diện.

#### c) Hook đã sửa

> Chấm trực tiếp trên file src/hooks/useProductSearch.js và trang danh sách.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | Viết custom hook `useProductSearch` có `AbortController` và `useDebounce` 450 ms cho Pha 2 (`src/hooks/useProductSearch.js`, `src/hooks/useDebounce.js`) | Sinh `useDebounce(value, 450)` bằng `setTimeout`/`clearTimeout` và `useProductSearch` dùng `AbortController` huỷ request cũ trong cleanup `useEffect`, bỏ qua lỗi `axios.isCancel(err)` | Giữ và sửa thêm kiểm tra `!controller.signal.aborted` trong `finally` | Nếu không kiểm tra `aborted` trong `finally`, request cũ bị huỷ có thể tắt sớm trạng thái `loading` của request mới đang chờ | Chạy thử với `mock-api/server.js --mode cham` (`q=noi` rồi huỷ sau 100 ms chuyển `q=dao`): `/__admin/log` ghi nhận `{ q: "noi", aborted: true }`, `{ q: "dao", aborted: false }`; Vitest xác nhận `dao 1` không bị `Nồi 1` ghi đè |
| 2 | Đồng bộ ô tìm kiếm, bộ lọc và phân trang với URL bằng `useSearchParams` hỗ trợ mở thẳng URL và Back/Forward (`src/pages/ProductListPage.jsx`) | Gợi ý đồng bộ hai chiều giữa `searchInput`, `debouncedSearch` và `searchParams`; đồng thời xử lý ngoại lệ `page` | Sửa điều kiện đồng bộ chỉ cập nhật URL khi `debouncedSearch === searchInput` và `trimmed !== urlQ` | Tránh trường hợp vừa bấm Back trình duyệt đổi `urlQ` thì 450 ms sau giá trị `debouncedSearch` cũ ghi đè ngược lại lên URL | Chạy kiểm thử Vitest trên `ProductListPage`: gõ liền `"noi"` chỉ gửi 1 request sau 450 ms, mở URL `/products?q=dao&category=knife&status=active&page=2` hiển thị đúng các ô và trang `2 / 8`, bấm Back/Forward đồng bộ đúng trạng thái |

## Ghi chú (không tính điểm)

- **Từ khoá chỉ có khoảng trắng (ví dụ `"   "`):** `searchInput.trim()` trả về `""`, không gắn tham số `q` lên URL và không gửi request dư thừa khi nội dung trim không đổi so với `urlQ`.
- **Số trang không hợp lệ (`page=-3`, `page=0`, `page=abc`):** Hàm `parsePage` kiểm tra `Number.isInteger(num) && num >= 1`, mọi giá trị sai đều chuẩn hoá về trang `1`.
- **Số trang vượt quá tổng số trang (`page=999`):** Sau khi API trả về `total > 0` và `currentPage > Math.ceil(total / 15)`, `ProductListPage` tự động thay thế URL bằng `{ replace: true }` về trang cuối hợp lệ (`totalPages`, ví dụ `8 / 8`).
