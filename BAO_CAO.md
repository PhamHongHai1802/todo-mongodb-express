# Báo cáo: Hệ thống To-do List với MongoDB, Node.js, Express.js

## 1. Thiết kế collections

### 1.1. `users`

| Trường        | Kiểu     | Mô tả                          |
| ------------- | -------- | ------------------------------ |
| `_id`         | ObjectId | Khóa chính                     |
| `fullName`    | String   | Họ tên                         |
| `email`       | String   | Email (duy nhất, đăng nhập)    |
| `passwordHash`| String   | Mật khẩu đã băm (bcrypt)       |
| `createdAt`   | Date     | Ngày tạo (Mongoose timestamps) |
| `updatedAt`   | Date     | Ngày cập nhật                  |

### 1.2. `categories`

| Trường      | Kiểu     | Mô tả                                      |
| ----------- | -------- | ------------------------------------------ |
| `_id`       | ObjectId | Khóa chính                                 |
| `name`      | String   | Tên category (ví dụ: Học tập)              |
| `slug`      | String   | Chuỗi URL-friendly (sinh từ tên)           |
| `createdBy` | ObjectId | Tham chiếu `users._id` — người tạo nhóm    |
| `createdAt` | Date     | Ngày tạo                                   |
| `updatedAt` | Date     | Ngày cập nhật                              |

Ràng buộc: cặp `(name, createdBy)` duy nhất để trùng tên trong cùng user.

### 1.3. `tasks`

| Trường        | Kiểu     | Mô tả                                                                 |
| ------------- | -------- | --------------------------------------------------------------------- |
| `_id`         | ObjectId | Khóa chính                                                            |
| `title`       | String   | Tiêu đề (bắt buộc)                                                    |
| `description` | String   | Mô tả                                                                 |
| `status`      | String   | `pending` \| `in_progress` \| `completed` \| `cancelled`              |
| `priority`    | String   | `low` \| `medium` \| `high`                                           |
| `dueDate`     | Date     | Hạn hoàn thành                                                        |
| `category`    | ObjectId | Tham chiếu `categories._id`                                           |
| `createdBy`   | ObjectId | Tham chiếu `users._id` — người tạo task                               |
| `completedAt` | Date     | Thời điểm hoàn thành (khi `status === completed`), phục vụ thống kê     |
| `createdAt`   | Date     | Ngày tạo                                                              |
| `updatedAt`   | Date     | Ngày cập nhật                                                         |

Chỉ mục: text index trên `title`, `description` (tìm kiếm full-text); index `{ createdBy, dueDate }`, `{ status, dueDate }`.

---

## 2. Quan hệ dữ liệu

- **User → Categories**: một user tạo nhiều category (`categories.createdBy` → `users._id`). Xóa user trong thực tế nên cân nhắc cascade hoặc chặn xóa (ở bài tập có thể xóa tay dữ liệu liên quan).
- **User → Tasks**: một user tạo nhiều task (`tasks.createdBy` → `users._id`).
- **Category → Tasks**: một category có nhiều task (`tasks.category` → `categories._id`). Không cho xóa category nếu còn task (đã xử lý trong API).

Sơ đồ quan hệ:

```text
users (1) ──< categories (createdBy)
users (1) ──< tasks (createdBy)
categories (1) ──< tasks (category)
```

---

## 3. Danh sách API

**Base URL:** `http://localhost:3000` (mặc định).  
**Đăng ký / đăng nhập:** không cần header.  
**Các route còn lại:** header `Authorization: Bearer <JWT>` (lấy từ `/api/auth/login` hoặc `/api/auth/register`).

### 3.1. Xác thực

| Phương thức | Đường dẫn              | Mô tả |
| ----------- | ---------------------- | ----- |
| POST        | `/api/auth/register`   | Body: `{ fullName, email, password }` |
| POST        | `/api/auth/login`      | Body: `{ email, password }` → trả `token` |

### 3.2. CRUD `users`

| Phương thức | Đường dẫn        | Mô tả |
| ----------- | ---------------- | ----- |
| GET         | `/api/users`     | Danh sách user (không trả password) |
| GET         | `/api/users/:id` | Chi tiết user |
| POST        | `/api/users`     | Tạo user (admin/seed; body giống register) |
| PUT         | `/api/users/:id` | Cập nhật `fullName`, `email`, `password` |
| DELETE      | `/api/users/:id` | Xóa user |

### 3.3. CRUD `categories`

| Phương thức | Đường dẫn               | Mô tả |
| ----------- | ----------------------- | ----- |
| GET         | `/api/categories`       | Query: `?createdBy=<userId>` (tùy chọn) |
| GET         | `/api/categories/:id`   | Chi tiết |
| POST        | `/api/categories`       | Body: `{ name, createdBy? }` — mặc định `createdBy` = user đăng nhập |
| PUT         | `/api/categories/:id`   | Body: `{ name }` |
| DELETE      | `/api/categories/:id`   | Chặn nếu còn task |

### 3.4. CRUD `tasks` + tìm kiếm + sắp xếp

| Phương thức | Đường dẫn     | Mô tả |
| ----------- | ------------- | ----- |
| GET         | `/api/tasks`  | Danh sách có phân trang và lọc |
| GET         | `/api/tasks/:id` | Chi tiết (populate category, user) |
| POST        | `/api/tasks`  | Body: `title`, `description?`, `status?`, `priority?`, `dueDate`, `category`, `createdBy?` |
| PUT         | `/api/tasks/:id` | Cập nhật; khi `status` = `completed` tự ghi `completedAt` |
| DELETE      | `/api/tasks/:id` | Xóa |

**Query `GET /api/tasks`:**

| Tham số      | Ý nghĩa |
| ------------ | ------- |
| `createdBy`  | ObjectId user — chỉ task của user đó |
| `category`   | ObjectId category |
| `status`     | Trạng thái |
| `priority`   | `low` \| `medium` \| `high` |
| `q` / `search` / `keyword` | Tìm full-text trên `title`, `description` |
| `sortBy`     | `dueDate` \| `createdAt` \| `updatedAt` \| `priority` \| `title` |
| `order`      | `asc` \| `desc` |
| `incomplete` | `true` — task chưa hoàn thành (không `completed`/`cancelled`) |
| `overdue`    | `true` — quá hạn và chưa hoàn thành |
| `page`, `limit` | Phân trang |

### 3.5. Các endpoint truy vấn báo cáo (analytics)

| GET | Đường dẫn | Nội dung tương ứng |
| --- | --------- | ------------------ |
| `/api/analytics/queries/tasks-by-user/:userId` | Tất cả task của user A |
| `/api/analytics/queries/high-priority` | Task priority `high` |
| `/api/analytics/queries/incomplete` | Task chưa hoàn thành |
| `/api/analytics/queries/search-keyword?q=report` | Task chứa từ khóa (text search) |
| `/api/analytics/queries/sort-by-due-date` | Sắp xếp theo hạn gần nhất (`dueDate` tăng) |
| `/api/analytics/queries/overdue-incomplete` | Quá hạn, chưa hoàn thành |
| `/api/analytics/queries/hoc-tap-high` | Category tên **Học tập** + `priority` high |
| `/api/analytics/queries/tasks-with-category-names` | Task kèm tên category (`$lookup`) |
| `/api/analytics/queries/count-by-status` | Đếm task theo `status` |
| `/api/analytics/queries/top-categories` | Top 3 category nhiều task nhất |
| `/api/analytics/queries/completion-rate-by-user` | Tỷ lệ hoàn thành theo user |
| `/api/analytics/queries/tasks-per-month` | Số task tạo theo tháng (sắp theo số lượng giảm) |
| `/api/analytics/queries/completed-after-deadline` | Hoàn thành sau deadline |
| `/api/analytics/queries/avg-completion-time` | Thời gian trung bình từ `createdAt` → `completedAt` |

---

## 4. Giải thích chi tiết 5 câu truy vấn (MongoDB)

Dưới đây là phân tích **5 truy vấn** đại diện; các phần còn lại đã được triển khai tương ứng trong các endpoint trên.

### 4.1. Lấy tất cả task của user A

- **Ý tưởng:** lọc theo khóa ngoại `createdBy` trỏ tới `_id` của user A.
- **MongoDB (tương đương):**  
  `db.tasks.find({ createdBy: ObjectId("...userA...") })`
- **Trong dự án:** `GET /api/tasks?createdBy=<userId>` hoặc `GET /api/analytics/queries/tasks-by-user/:userId`.

### 4.2. Tìm các task chứa từ khóa “report”

- **Ý tưởng:** dùng **text index** trên `title` và `description` (toán tử `$text`).
- **MongoDB:**  
  `db.tasks.find({ $text: { $search: "report" } })`
- **Lưu ý:** cần đã tạo index `db.tasks.createIndex({ title: "text", description: "text" })` (Mongoose đã khai báo trong schema).

### 4.3. Lấy các task quá hạn nhưng chưa hoàn thành

- **Ý tưởng:** `dueDate` nhỏ hơn thời điểm hiện tại; `status` không thuộc `completed` hoặc `cancelled`.
- **MongoDB:**  
  `db.tasks.find({ dueDate: { $lt: new Date() }, status: { $nin: ["completed", "cancelled"] } })`

### 4.4. Hiển thị task kèm tên category (`$lookup`)

- **Ý tưởng:** **join** `tasks` với `categories` theo `tasks.category = categories._id`, rồi chiếu trường `name` thành `categoryName`.
- **MongoDB (pipeline rút gọn):**

```javascript
db.tasks.aggregate([
  { $lookup: {
      from: "categories",
      localField: "category",
      foreignField: "_id",
      as: "cat"
  }},
  { $unwind: "$cat" },
  { $project: { title: 1, categoryName: "$cat.name" } }
])
```

### 4.5. Tìm top 3 category có nhiều task nhất

- **Ý tưởng:** `$group` theo `category`, đếm; `$sort` giảm `taskCount`; `$limit: 3`; `$lookup` để lấy tên category.
- **MongoDB (ý tưởng):**  
  `group` → `sort` → `limit` → `lookup` từ collection `categories`.

---

## 5. Cách chạy

1. Cài MongoDB, tạo DB (mặc định URI: `mongodb://127.0.0.1:27017/todo_app`).
2. Copy `.env.example` thành `.env` và chỉnh `JWT_SECRET`, `MONGODB_URI` nếu cần.
3. `npm install`
4. `npm start`
5. (Tùy chọn) `npm run seed` — tạo user mẫu `usera@test.com` / `123456` và dữ liệu `Học tập`, task có chữ “report”.

---

*Tài liệu này đi kèm mã nguồn thư mục `todo-mongodb-express`.*
