# CampusPDF — College Assignment PDF Marketplace

A production-ready full-stack digital marketplace where college students can purchase and download educational PDF study materials securely.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router DOM, Tailwind CSS, Axios, React Context API |
| Backend | Node.js, Express 5, MongoDB with Mongoose, JWT (HTTP-only cookies), bcryptjs, Multer, pdf-lib |
| Payments | Razorpay (INR), server-side HMAC signature verification, webhook verification |
| Storage | Private AWS S3 (or S3-compatible R2/MinIO), short-lived signed download URLs (60–120s) |

---

## Project Structure

```
campus-pdf/
├── frontend/
│   ├── src/
│   │   ├── components/    # Navbar, Footer, PDFCard, SkeletonCard, EmptyState, ProtectedRoute
│   │   ├── context/       # AuthContext (cookie-based session, no localStorage tokens)
│   │   ├── layouts/       # MainLayout, AdminLayout
│   │   ├── pages/         # Public, Student, and Admin pages
│   │   └── services/      # Axios client with CSRF header & silent refresh queue
│   ├── .env.example
│   └── package.json
└── backend/
    ├── src/
    │   ├── config/        # MongoDB connection
    │   ├── controllers/   # Auth, User, PDF, Order, Payment/Webhook, Purchase, Admin
    │   ├── middleware/    # Auth, Role guards, CSRF, NoSQL sanitize, Rate limit, Upload validation, Error handler
    │   ├── models/        # User, PDF, Order, Purchase, RefreshToken, DownloadLog, Category
    │   ├── routes/        # REST v1 routers
    │   ├── services/      # S3 private storage, Razorpay, PDF preview/inspection
    │   ├── tests/         # Jest + Supertest automated tests
    │   ├── utils/         # Logger (with redaction), tokens, ApiResponse, seed
    │   ├── validators/    # express-validator request rules
    │   ├── app.js
    │   └── server.js
    ├── .env.example
    └── package.json
```

---

## Prerequisites

- Node.js 18+ (tested on Node 24)
- MongoDB 6+ (local `mongod` or MongoDB Atlas)
- Private AWS S3 bucket (or S3-compatible bucket with public access blocked)
- Razorpay account (Test Mode keys work out of the box)

---

## Installation & Database Setup

### 1. Backend Setup

```bash
cd campus-pdf/backend
npm install
cp .env.example .env
```

Edit `backend/.env` and configure:
- `MONGODB_URI` (e.g. `mongodb://127.0.0.1:27017/campuspdf` or Atlas SRV URI)
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` (strong 32+ char secrets)
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_BUCKET_NAME`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

Seed default categories, subjects, courses, and initial admin user:
```bash
npm run seed
```
*(Optional: set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env` before running `npm run seed`.)*

### 2. Frontend Setup

```bash
cd campus-pdf/frontend
npm install
cp .env.example .env
```

Edit `frontend/.env`:
- `VITE_API_URL=http://localhost:5000/api/v1`
- `VITE_RAZORPAY_KEY_ID=rzp_test_your_key_id`

---

## Running the Application

### Development

Terminal 1 (Backend):
```bash
cd campus-pdf/backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd campus-pdf/frontend
npm run dev
```

### Automated Tests

```bash
cd campus-pdf/backend
npm test
```

### Production Build

```bash
cd campus-pdf/frontend
npm run build
```

---

## AWS S3 Private Storage Configuration

1. Create an S3 bucket with **Block all public access** enabled.
2. Attach an IAM policy granting only the backend server access:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/*"
    }
  ]
}
```
3. Never expose bucket credentials or permanent S3 URLs to the frontend. The backend generates 90-second pre-signed URLs (`SIGNED_URL_EXPIRY_SECONDS=90`) only after verifying purchase ownership in MongoDB.

---

## Razorpay Webhook Configuration

In the Razorpay Dashboard → **Settings → Webhooks**:
- Webhook URL: `https://your-api-domain.com/api/v1/payments/webhook`
- Secret: Set the same value as `RAZORPAY_WEBHOOK_SECRET` in `backend/.env`
- Active Events: `payment.captured`, `payment.failed`, `refund.processed`

---

## REST API Reference (`/api/v1`)

### Auth (`/auth`)
- `GET /auth/csrf` — Issue CSRF double-submit cookie
- `POST /auth/register` — Register student account (rate-limited)
- `POST /auth/login` — Login and set HttpOnly cookies (rate-limited)
- `POST /auth/refresh` — Rotate refresh token & issue new access token
- `POST /auth/logout` — Revoke refresh token & clear cookies
- `GET /auth/me` — Current authenticated user

### Users (`/users`) — Authenticated
- `GET /users/profile` — Get profile
- `PUT /users/profile` — Update name, college, course, semester
- `PUT /users/password` — Change password & revoke active sessions

### PDFs (`/pdfs`)
- `GET /pdfs` — List published PDFs (`search`, `course`, `semester`, `subject`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`)
- `GET /pdfs/meta` — Available categories, subjects, courses
- `GET /pdfs/:id` — PDF details + purchase status if logged in
- `GET /pdfs/:id/preview` — Safe preview (watermarked 1-page preview URL & excerpt; never exposes private full PDF)
- `GET /pdfs/:id/thumbnail` — Streams cover thumbnail from private S3

### Orders & Payments (`/orders`, `/payments`)
- `POST /orders` — Create Razorpay order (authenticated)
- `GET /orders/my` — User's orders (authenticated)
- `POST /payments/verify` — Server-side HMAC signature verification & atomic Purchase creation
- `POST /payments/webhook` — Razorpay raw-body webhook handler

### Purchases & Private Downloads (`/purchases`, `/downloads`) — Authenticated
- `GET /purchases/my` — Student's unlocked PDFs
- `GET /purchases/history` — Student's order & payment history
- `GET /downloads/:pdfId` — Verifies ownership, logs `DownloadLog`, returns 90s signed S3 URL

### Admin (`/admin`) — Admin Role Required
- `GET /admin/dashboard` — Revenue, sales, students, PDFs, downloads, recent orders
- `GET /admin/analytics` — 30-day sales, download stats, top PDFs, order breakdown
- `GET /admin/users` — Paginated student list
- `PATCH /admin/users/:id/toggle-status` — Activate/suspend student
- `GET /admin/orders` — All orders with status filtering
- `GET /admin/categories` / `POST /admin/categories` / `DELETE /admin/categories/:id` — Manage subjects, categories, courses
- `GET /admin/pdfs` / `GET /admin/pdfs/:id` — Manage all PDFs (including drafts)
- `POST /admin/pdfs` — Upload PDF + thumbnail (validates extension, MIME, magic bytes, PDF structure, generates watermarked preview)
- `PUT /admin/pdfs/:id` — Update PDF metadata, pricing, or publish status
- `DELETE /admin/pdfs/:id` — Delete PDF record and private S3 objects
