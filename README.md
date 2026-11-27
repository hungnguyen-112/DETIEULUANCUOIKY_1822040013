# Nền tảng học tập trực tuyến (LMS) – MERN Stack

## Mục lục

1. [Giới thiệu tổng quan và tính năng](#1-giới-thiệu-tổng-quan-và-tính-năng)
2. [Thiết kế cơ sở dữ liệu](#2-thiết-kế-cơ-sở-dữ-liệu)
3. [Tài liệu API](#3-tài-liệu-api)
4. [Hướng dẫn cài đặt và khởi chạy](#4-hướng-dẫn-cài-đặt-và-khởi-chạy)
5. [Kiểm thử, cấu trúc thư mục, giới hạn](#5-kiểm-thử-cấu-trúc-thư-mục-và-giới-hạn)

---

## 1. Giới thiệu tổng quan và tính năng

### 1.1. Tổng quan

LMS là ứng dụng web cho phép **giảng viên** tạo khóa học, đăng tài liệu, giao bài tập và chấm điểm; **sinh viên** ghi danh, học, nộp bài và theo dõi tiến trình; **quản trị viên** quản lý người dùng và danh mục khóa học.

### 1.2. Công nghệ

| Tầng | Công nghệ | Ghi chú |
|---|---|---|
| Frontend | **React 19**, React Router, Axios, Vite | Functional Components + Hooks |
| Quản lý state | **React Context API** | `AuthContext` (đăng nhập, người dùng hiện tại), `ToastContext` (thông báo) |
| Giao diện | **Tailwind CSS 4** | Responsive, dùng được trên điện thoại |
| Backend | **Node.js + Express 5** | Kiến trúc RESTful API |
| Cơ sở dữ liệu | **MongoDB + Mongoose** | 8 collection |
| Bảo mật | JWT, bcrypt, helmet, CORS, rate limit | Upload có whitelist đuôi tệp và tên UUID |

### 1.3. Kiến trúc

```
┌──────────────┐   HTTP/JSON    ┌──────────────────────────────────┐    ┌───────────┐
│ React (Vite) │ ─────────────▶ │ Express                          │ ─▶ │ MongoDB   │
│ Context API  │  /api + JWT    │ routes → controllers → models    │    │ (Mongoose)│
└──────────────┘                │ middleware: auth, upload, error  │    └───────────┘
                                │ services: access, progress, ...  │
                                └──────────────────────────────────┘
```

Backend tách các lớp rõ ràng: **Routes** (khai báo endpoint và phân quyền) → **Controllers** (xử lý nghiệp vụ) → **Models** (schema Mongoose). Mọi lỗi đều chảy về một **error handler** tập trung và trả về dạng `{"error": "thông báo"}`.

### 1.4. Tính năng đã hoàn thiện

**Chung**
- Đăng ký (sinh viên hoặc giảng viên), đăng nhập, đăng xuất, đổi mật khẩu.
- Xác thực bằng JWT (hết hạn sau 12 giờ). Mỗi request đều đọc lại người dùng từ CSDL, nên **khóa tài khoản hoặc đổi vai trò có hiệu lực ngay** kể cả với token đã cấp.
- Phân quyền theo vai trò ở cả backend lẫn giao diện (giao diện chỉ hiện chức năng phù hợp, backend mới là nơi chặn thật sự).

**Giảng viên**
- Tạo, sửa, xóa khóa học của mình; đóng hoặc mở ghi danh.
- Đăng tài liệu: **PDF**, **tệp khác**, **link video**, **bài đọc** (văn bản).
- Tạo, sửa, xóa bài tập (hạn nộp, điểm tối đa).
- Xem danh sách sinh viên ghi danh kèm tiến trình học.
- Xem bài nộp, tải tệp sinh viên nộp, chấm điểm và viết nhận xét. Bài nộp trễ hạn được đánh dấu.

**Sinh viên**
- Tìm kiếm khóa học theo từ khóa, lọc theo danh mục; ghi danh và hủy ghi danh.
- Xem và tải tài liệu; đánh dấu **đã học** từng tài liệu.
- Nộp bài bằng văn bản và/hoặc tệp; được nộp lại cho đến khi bài bị chấm.
- Xem điểm, nhận xét và điểm trung bình; theo dõi thanh tiến trình từng khóa.

**Quản trị viên**
- Khóa hoặc mở khóa tài khoản, đổi vai trò, xóa người dùng.
- Thêm, sửa, xóa danh mục khóa học.
- Xem và xóa mọi khóa học.
- Xem thống kê hệ thống (số người dùng theo vai trò, khóa học, lượt ghi danh, bài tập, bài nộp).

**Tiến trình học tập** = (số tài liệu đã đánh dấu học + số bài tập đã nộp) / (tổng số tài liệu + tổng số bài tập). Điểm trung bình được quy về phần trăm theo điểm tối đa của từng bài.

**Các quy tắc nghiệp vụ đáng chú ý**
- Không cho tự đăng ký vai trò admin.
- Khóa đã đóng ghi danh không hiện với sinh viên chưa ghi danh.
- Sinh viên chỉ xem tài liệu và nộp bài khi đã ghi danh; giảng viên chỉ sửa được khóa học của chính mình.
- Bài đã được chấm điểm thì không nộp lại được.
- Xóa khóa học, tài liệu, bài tập hoặc người dùng sẽ **xóa luôn dữ liệu liên quan** (kể cả tệp trên đĩa).

---

## 2. Thiết kế cơ sở dữ liệu

### 2.1. Sơ đồ quan hệ (ERD)

Sơ đồ dưới được viết bằng Mermaid, hiển thị trực tiếp trên GitHub và VS Code (có tiện ích Mermaid). Bản ảnh nằm ở `docs/erd.png`.

```mermaid
erDiagram
    USER ||--o{ COURSE : "giảng dạy (teacher)"
    CATEGORY |o--o{ COURSE : "phân loại"
    USER ||--o{ ENROLLMENT : "ghi danh (student)"
    COURSE ||--o{ ENROLLMENT : "có"
    COURSE ||--o{ MATERIAL : "chứa"
    COURSE ||--o{ ASSIGNMENT : "chứa"
    USER ||--o{ MATERIAL_PROGRESS : "đã học (student)"
    MATERIAL ||--o{ MATERIAL_PROGRESS : "được đánh dấu"
    ASSIGNMENT ||--o{ SUBMISSION : "nhận"
    USER ||--o{ SUBMISSION : "nộp (student)"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash"
        string role "admin | teacher | student"
        boolean isActive
        date createdAt
        date updatedAt
    }
    CATEGORY {
        ObjectId _id PK
        string name
        string nameKey UK "tên chữ thường, chống trùng"
        string description
    }
    COURSE {
        ObjectId _id PK
        string title
        string description
        ObjectId category FK
        ObjectId teacher FK
        string status "open | closed"
        date createdAt
        date updatedAt
    }
    ENROLLMENT {
        ObjectId _id PK
        ObjectId course FK
        ObjectId student FK
        date createdAt
    }
    MATERIAL {
        ObjectId _id PK
        ObjectId course FK
        string title
        string type "pdf | file | video | reading"
        string url
        string content
        object file "originalName, storedName"
        date createdAt
    }
    MATERIAL_PROGRESS {
        ObjectId _id PK
        ObjectId student FK
        ObjectId material FK
        date createdAt
    }
    ASSIGNMENT {
        ObjectId _id PK
        ObjectId course FK
        string title
        string description
        date dueDate
        number maxScore
        date createdAt
    }
    SUBMISSION {
        ObjectId _id PK
        ObjectId assignment FK
        ObjectId student FK
        string textContent
        object file "originalName, storedName"
        date submittedAt
        number score
        string feedback
        date gradedAt
    }
```

### 2.2. Mô tả schema (Mongoose)

Tên collection trong MongoDB do Mongoose tự đặt theo dạng số nhiều viết thường. Mọi collection đều có `_id` (ObjectId). Khi trả JSON, API đổi `_id` thành `id`, bỏ `__v` và không bao giờ trả mật khẩu.

#### `users` — người dùng
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `name` | String | bắt buộc, tối đa 100 ký tự |
| `email` | String | bắt buộc, **duy nhất**, tự chuyển chữ thường, đúng định dạng email |
| `password` | String | bắt buộc, tối thiểu 8 ký tự, lưu **bcrypt hash**, mặc định không được truy vấn (`select: false`) |
| `role` | String | `admin` / `teacher` / `student`, mặc định `student` |
| `isActive` | Boolean | mặc định `true` (`false` = bị khóa) |
| `createdAt`, `updatedAt` | Date | tự động |

#### `categories` — danh mục khóa học
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `name` | String | bắt buộc, tối đa 100 ký tự |
| `nameKey` | String | **duy nhất**; bản chữ thường của `name`, dùng để tên danh mục không trùng dù khác hoa/thường |
| `description` | String | tối đa 500 ký tự |

#### `courses` — khóa học
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `title` | String | bắt buộc, tối đa 200 ký tự |
| `description` | String | tối đa 5000 ký tự |
| `category` | ObjectId → `categories` | không bắt buộc (`null` khi danh mục bị xóa) |
| `teacher` | ObjectId → `users` | bắt buộc, có index |
| `status` | String | `open` / `closed`, mặc định `open` |
| `createdAt`, `updatedAt` | Date | tự động |

#### `enrollments` — ghi danh
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `course` | ObjectId → `courses` | bắt buộc |
| `student` | ObjectId → `users` | bắt buộc, có index |
| | | **Index duy nhất** `(course, student)`: một sinh viên chỉ ghi danh một khóa một lần |

#### `materials` — tài liệu
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `course` | ObjectId → `courses` | bắt buộc, có index |
| `title` | String | bắt buộc, tối đa 200 ký tự |
| `type` | String | `pdf` / `file` / `video` / `reading` |
| `url` | String | chỉ dùng cho `video`, chỉ chấp nhận `http(s)://` |
| `content` | String | chỉ dùng cho `reading`, tối đa 50.000 ký tự |
| `file.originalName` | String | tên tệp gốc để hiển thị khi tải |
| `file.storedName` | String | tên UUID trên đĩa (không lộ ra API) |

#### `materialprogresses` — tiến trình học tài liệu
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `student` | ObjectId → `users` | bắt buộc |
| `material` | ObjectId → `materials` | bắt buộc |
| | | **Index duy nhất** `(student, material)`. Có bản ghi = đã học |

#### `assignments` — bài tập
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `course` | ObjectId → `courses` | bắt buộc, có index |
| `title` | String | bắt buộc, tối đa 200 ký tự |
| `description` | String | tối đa 5000 ký tự |
| `dueDate` | Date | không bắt buộc (`null` = không giới hạn hạn nộp) |
| `maxScore` | Number | mặc định 10, từ 1 đến 1000 |

#### `submissions` — bài nộp
| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `assignment` | ObjectId → `assignments` | bắt buộc |
| `student` | ObjectId → `users` | bắt buộc, có index |
| `textContent` | String | tối đa 20.000 ký tự |
| `file.originalName`, `file.storedName` | String | tệp đính kèm (nếu có) |
| `submittedAt` | Date | thời điểm nộp gần nhất |
| `score` | Number | `null` khi chưa chấm; phải trong khoảng 0 đến `maxScore` |
| `feedback` | String | nhận xét của giảng viên |
| `gradedAt` | Date | `null` khi chưa chấm; có giá trị thì không nộp lại được |
| | | **Index duy nhất** `(assignment, student)`: mỗi sinh viên chỉ có một bài nộp cho một bài tập |

### 2.3. Các quyết định thiết kế

- **Tham chiếu (reference) thay vì nhúng (embed).** Khóa học, tài liệu, bài tập và bài nộp có vòng đời và cách truy cập khác nhau (ví dụ giảng viên cần liệt kê bài nộp theo bài tập, sinh viên cần liệt kê điểm theo sinh viên), nên mỗi loại là một collection riêng và liên kết bằng ObjectId.
- **Enrollment tách riêng** vì quan hệ nhiều-nhiều giữa sinh viên và khóa học, cần có ngày ghi danh và đếm nhanh số sinh viên.
- **Index duy nhất tổng hợp** ở `enrollments`, `materialprogresses`, `submissions` để CSDL tự chặn dữ liệu trùng, kể cả khi hai request đến cùng lúc.
- **MongoDB không có `ON DELETE CASCADE`**, nên module `services/cascade.js` dọn dữ liệu liên quan thủ công (xóa khóa học kéo theo tài liệu, bài tập, bài nộp, ghi danh, tiến trình và tệp trên đĩa).
- **Không dùng transaction** để chạy được cả trên MongoDB độc lập (standalone) mà không cần replica set.

---

## 3. Tài liệu API

- **Base URL:** `http://localhost:5000/api`
- **Định dạng:** JSON (riêng upload tệp dùng `multipart/form-data`).
- **Xác thực:** mọi endpoint, trừ đăng ký và đăng nhập, cần header `Authorization: Bearer <token>`.
- **Lỗi:** luôn có dạng `{"error": "thông báo"}` kèm mã HTTP.

| Mã | Ý nghĩa |
|---|---|
| 400 | Dữ liệu không hợp lệ |
| 401 | Chưa đăng nhập, token sai hoặc hết hạn |
| 403 | Không đủ quyền, hoặc tài khoản bị khóa |
| 404 | Không tìm thấy tài nguyên |
| 409 | Xung đột (email trùng, ghi danh trùng, bài đã chấm không nộp lại được) |
| 413 | Tệp quá lớn (tối đa 20 MB) |
| 500 | Lỗi máy chủ |

Cột **Quyền**: `Mọi người` = ai đã đăng nhập; `GV` = teacher; `SV` = student; `Admin` = admin; `Chủ khóa` = giảng viên sở hữu khóa học đó.

### 3.1. Xác thực (`/auth`)

| Method | Endpoint | Quyền | Mô tả | Body chính |
|---|---|---|---|---|
| POST | `/auth/register` | Công khai | Đăng ký, trả `{token, user}` | `name`, `email`, `password` (≥ 8), `role` (`student`/`teacher`) |
| POST | `/auth/login` | Công khai | Đăng nhập, trả `{token, user}` | `email`, `password` |
| GET | `/auth/me` | Mọi người | Thông tin người dùng hiện tại | — |
| POST | `/auth/change-password` | Mọi người | Đổi mật khẩu | `currentPassword`, `newPassword` |

Đăng ký và đăng nhập có giới hạn 20 lần mỗi 15 phút (chống dò mật khẩu).

### 3.2. Khóa học và ghi danh (`/courses`)

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/courses` | Mọi người | Danh sách khóa học. Query: `q` (từ khóa), `category` (id), `scope=mine` (giảng viên: khóa của mình; sinh viên: khóa đã ghi danh) |
| POST | `/courses` | GV | Tạo khóa học. Body: `title`, `description`, `category`, `status` |
| GET | `/courses/:id` | Mọi người | Chi tiết khóa học, kèm `role` của người gọi đối với khóa này |
| PUT | `/courses/:id` | Chủ khóa | Sửa khóa học |
| DELETE | `/courses/:id` | Chủ khóa, Admin | Xóa khóa học và toàn bộ dữ liệu liên quan |
| POST | `/courses/:id/enroll` | SV | Ghi danh (khóa phải đang mở) |
| DELETE | `/courses/:id/enroll` | SV | Hủy ghi danh |
| GET | `/courses/:id/students` | Chủ khóa, Admin | Danh sách sinh viên kèm tiến trình |
| GET | `/courses/:id/progress` | SV đã ghi danh, Chủ khóa, Admin | Sinh viên: tiến trình của mình. Giảng viên: tiến trình của cả lớp |

### 3.3. Tài liệu

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/courses/:id/materials` | SV đã ghi danh, Chủ khóa, Admin | Danh sách tài liệu (sinh viên có thêm cờ `completed`) |
| POST | `/courses/:id/materials` | Chủ khóa | Thêm tài liệu. `multipart/form-data`: `title`, `type`; kèm `file` (pdf/file), `url` (video) hoặc `content` (reading) |
| PUT | `/materials/:id` | Chủ khóa | Sửa tiêu đề, `url` hoặc `content` |
| DELETE | `/materials/:id` | Chủ khóa | Xóa tài liệu và tệp |
| GET | `/materials/:id/download` | SV đã ghi danh, Chủ khóa, Admin | Tải tệp đính kèm |
| PUT | `/materials/:id/progress` | SV đã ghi danh | Đánh dấu đã học. Body: `{"completed": true/false}` |

### 3.4. Bài tập, nộp bài và chấm điểm

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/courses/:id/assignments` | SV đã ghi danh, Chủ khóa, Admin | Danh sách bài tập (sinh viên kèm bài nộp của mình, giảng viên kèm số bài nộp) |
| POST | `/courses/:id/assignments` | Chủ khóa | Tạo bài tập. Body: `title`, `description`, `dueDate`, `maxScore` |
| PUT | `/assignments/:id` | Chủ khóa | Sửa bài tập |
| DELETE | `/assignments/:id` | Chủ khóa | Xóa bài tập cùng bài nộp |
| POST | `/assignments/:id/submit` | SV đã ghi danh | Nộp hoặc nộp lại. `multipart/form-data`: `textContent` và/hoặc `file`. Trả 409 nếu bài đã chấm |
| GET | `/assignments/:id/submissions` | Chủ khóa, Admin | Danh sách bài nộp (có cờ `isLate`) |
| PUT | `/submissions/:id/grade` | Chủ khóa | Chấm điểm. Body: `score` (0 đến `maxScore`), `feedback` |
| GET | `/submissions/:id/download` | Chủ khóa, Admin, chính sinh viên đó | Tải tệp bài nộp |
| GET | `/my/grades` | SV | Danh sách điểm và nhận xét của mình |

### 3.5. Danh mục

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/categories` | Mọi người | Danh sách danh mục |
| POST | `/categories` | Admin | Tạo danh mục. Body: `name`, `description` |
| PUT | `/categories/:id` | Admin | Sửa danh mục |
| DELETE | `/categories/:id` | Admin | Xóa danh mục (các khóa học thuộc danh mục chuyển về "không có danh mục") |

### 3.6. Quản trị (`/admin`)

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/admin/users` | Admin | Danh sách người dùng. Query: `q`, `role` |
| PUT | `/admin/users/:id/status` | Admin | Khóa hoặc mở khóa. Body: `{"isActive": true/false}` |
| PUT | `/admin/users/:id/role` | Admin | Đổi vai trò. Body: `{"role": "student"/"teacher"/"admin"}` |
| DELETE | `/admin/users/:id` | Admin | Xóa người dùng và dữ liệu liên quan |
| GET | `/admin/stats` | Admin | Thống kê hệ thống |

Admin không thể khóa, đổi vai trò hoặc xóa chính tài khoản của mình.

Ngoài ra có `GET /api/health` để kiểm tra máy chủ còn sống (không cần đăng nhập).

### 3.7. Ví dụ

```bash
# Đăng nhập
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student1@lms.local","password":"Student@123"}'
# → {"token":"eyJ...","user":{"id":"...","name":"Lê Minh Châu","role":"student",...}}

# Lấy danh sách khóa học (thay <token>)
curl "http://localhost:5000/api/courses?q=mern" -H "Authorization: Bearer <token>"
```

---

## 4. Hướng dẫn cài đặt và khởi chạy

### 4.1. Yêu cầu

- **Node.js 18 trở lên** (kiểm tra bằng `node -v`).
- **MongoDB Community Server** đang chạy, cổng mặc định 27017. MongoDB Compass là tùy chọn, dùng để xem dữ liệu.

### 4.2. Các bước

Mở **hai terminal** tại thư mục gốc của dự án.

**Terminal 1: Backend** (chạy ở http://localhost:5000)

```bash
cd server
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm run seed                # nạp dữ liệu mẫu
npm run dev
```

**Terminal 2: Frontend** (chạy ở http://localhost:5173)

```bash
cd client
npm install
npm run dev
```

Mở http://localhost:5173 trên trình duyệt. Trong MongoDB Compass, bấm Refresh sẽ thấy database **`lms`**.

> `npm run seed` **xóa toàn bộ dữ liệu** trong database đang cấu hình (mặc định `lms`) rồi tạo lại dữ liệu mẫu. Chỉ chạy khi chấp nhận mất dữ liệu cũ. Có thể bỏ qua bước seed: backend tự tạo tài khoản admin khi khởi động nếu chưa có.

### 4.3. Tài khoản mẫu (sau `npm run seed`)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@lms.local` | `Admin@12345` |
| Giảng viên | `teacher1@lms.local`, `teacher2@lms.local` | `Teacher@123` |
| Sinh viên | `student1@lms.local`, `student2@lms.local`, `student3@lms.local` | `Student@123` |

### 4.4. Cấu hình (`server/.env`)

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `PORT` | Cổng API | `5000` |
| `MONGODB_URI` | Chuỗi kết nối MongoDB (có thể dùng Atlas `mongodb+srv://...`) | `mongodb://localhost:27017/lms` |
| `JWT_SECRET` | Khóa ký JWT, **phải đổi khi triển khai** | giá trị dev |
| `JWT_EXPIRES_IN` | Thời hạn token | `12h` |
| `CLIENT_ORIGIN` | Địa chỉ frontend cho CORS (nhiều địa chỉ cách nhau bằng dấu phẩy) | `http://localhost:5173` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Tài khoản admin mặc định | `admin@lms.local` / `Admin@12345` |

Frontend gọi `/api` và Vite chuyển tiếp (proxy) sang `http://localhost:5000`. Nếu API ở nơi khác, xem `client/.env.example` (`VITE_API_URL`, `VITE_PROXY_TARGET`).

### 4.5. Xử lý sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `Không kết nối được MongoDB` | Bật dịch vụ MongoDB (Windows: `services.msc` → MongoDB Server) hoặc sửa `MONGODB_URI` |
| Cổng 5000 hoặc 5173 đã bị dùng | Đổi `PORT` trong `server/.env`; nếu đổi cổng backend, đặt thêm `VITE_PROXY_TARGET=http://localhost:<cổng>` khi chạy client |
| Giao diện báo "Không kết nối được máy chủ" | Backend chưa chạy hoặc đang lỗi; xem terminal 1 |
| Đăng nhập báo "Quá nhiều lần thử" | Chờ 15 phút hoặc khởi động lại backend |

### 4.6. Chạy bản production (tùy chọn)

```bash
cd client && npm run build        # tạo client/dist
cd ../server && NODE_ENV=production npm start
```

Khi có `client/dist`, Express phục vụ luôn giao diện tại cổng của API (ví dụ http://localhost:5000). Nhớ đặt `JWT_SECRET` riêng.

---

## 5. Kiểm thử, cấu trúc thư mục và giới hạn

### 5.1. Kiểm thử

```bash
cd server
npm test        # dùng database riêng "lms_test", tự xóa sau khi chạy
```

Gồm **30 test tích hợp** (node:test + supertest) cho: xác thực, phân quyền theo vai trò, khóa học, ghi danh, tài liệu và upload, tiến trình, nộp bài, chấm điểm, quản trị và xóa dây chuyền.

### 5.2. Cấu trúc thư mục

```
server/
  src/
    config/        env.js, db.js (kết nối Mongoose)
    models/        User, Category, Course, Enrollment, Material, MaterialProgress, Assignment, Submission
    controllers/   auth, course, material, assignment, admin
    routes/        index.js (toàn bộ endpoint /api và phân quyền)
    middleware/    auth (JWT + phân quyền), upload (multer), error (xử lý lỗi tập trung)
    services/      access (quyền truy cập khóa học), progress (tiến trình), cascade (xóa dây chuyền)
    utils/         ApiError, asyncHandler, validate, files
    app.js · server.js · seed.js · bootstrap.js
  tests/api.test.js
client/
  src/
    api/           axios client, tải tệp có xác thực
    context/       AuthContext, ToastContext
    hooks/         useFetch
    components/    Layout, ProtectedRoute, CourseCard, CourseFormModal, ui.jsx
    pages/         Login, Register, Courses, MyGrades, Profile, course/*, admin/*
docs/
  erd.png          sơ đồ ERD dạng ảnh
```

### 5.3. Giới hạn hiện tại và hướng mở rộng

- Chưa có đăng nhập Google/Facebook, quên mật khẩu, xác thực email.
- Đăng ký giảng viên đang tự do; hệ thống thật nên để admin duyệt.
- Danh sách chưa phân trang (phù hợp quy mô bài tập/demo).
- Token lưu trong `localStorage`; triển khai thật nên dùng HTTPS và cân nhắc cookie `HttpOnly`.
- Tệp tải lên lưu trên đĩa (`server/uploads`); production nên dùng object storage (S3...).
