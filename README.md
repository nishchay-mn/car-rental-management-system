# ApexDrive — Full-Stack Car Rental Management System

ApexDrive is a complete, production-structured MERN-stack Car Rental Management System engineered for modern mobility operations. It includes a responsive customer storefront, real-time date-conflict-safe booking engine, server-verified pricing & mock payment checkout, customer self-service dashboard, and a protected role-based Admin Control Center.

---

## Key Features

### Customer Experience
- **Home & Discovery:** Hero showcase, pickup location & date/time search widget, popular categories, featured fleet, customer testimonials, and interactive FAQs.
- **Fleet Catalog & Advanced Filtering:** Filter vehicles by keyword, category (`Sedan`, `SUV`, `Luxury`, `Sports`, `Electric`, `Hatchback`, `MUV`), brand, transmission, fuel type, seating capacity, max daily price, and live date-window availability, plus sorting (`featured`, `popular`, `price_asc`, `price_desc`, `newest`).
- **Vehicle Detail & Live Quote:** Multi-image gallery, technical specifications, amenities, rental terms, upcoming reserved date notices, and live backend-calculated price breakdown.
- **Booking Checkout & Mock Payment Flow:** Server-authoritative pricing (base rate, optional damage waiver, service fee, taxes), mock payment options (`Demo Card`, `Demo UPI`, `Pay at Pickup`), simulated failure retry flow, and instant booking reference (`APX-YYYYMMDD-XXXX`).
- **Authentication & Customer Dashboard:** JWT-based sign up, login, logout, forgot-password workflow, upcoming/active/past booking filters, eligible booking cancellation with automatic mock refund, profile updates, and password management.
- **About & Contact:** Company mission/vision, interactive pickup hub map, and functional contact inquiry form persisted in MongoDB.

### Admin Control Center (`/admin`)
- **Analytics Overview:** KPI cards (Revenue, Bookings, Fleet Status, Customers), interactive monthly revenue bar chart, booking status distribution, fleet category breakdown, recent bookings, and top vehicles.
- **Fleet Management:** Add, edit, and delete vehicles, upload multiple car images via `multer`, toggle featured status, and manage maintenance/availability status.
- **Booking Lifecycle Management:** Approve, reject, mark rented, mark returned, or cancel reservations—automatically synchronizing vehicle `availabilityStatus` and payment status.
- **User Management:** View registered customers, inspect individual booking histories, and block/activate user accounts.
- **Inquiries & Settings:** Track and resolve customer contact inquiries; configure global tax rate, service fee, insurance daily rate, cancellation window, pickup hubs, and homepage hero content.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v7, Axios, Lucide React
- **Backend:** Node.js, Express.js, REST APIs, Multer (image uploads), Helmet, CORS, Express Rate Limit, Morgan
- **Database:** MongoDB & Mongoose (`User`, `Car`, `Booking`, `ContactInquiry`, `Setting`)
- **Security & Auth:** JWT (`jsonwebtoken`), password hashing (`bcryptjs`), role-based access control (`customer` / `admin`), server-side pricing & input validation, atomic per-car booking locks

---

## Project Folder Structure

```text
CAR RENTAL MANAGEMENT SYSTEM/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   ├── carController.js
│   │   ├── contactController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   ├── rateLimiter.js
│   │   └── upload.js
│   ├── models/
│   │   ├── Booking.js
│   │   ├── Car.js
│   │   ├── ContactInquiry.js
│   │   ├── Setting.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── carRoutes.js
│   │   ├── contactRoutes.js
│   │   └── userRoutes.js
│   ├── services/
│   │   └── bookingService.js
│   ├── tests/
│   │   └── api.test.js
│   ├── uploads/
│   ├── utils/
│   │   ├── seed.js
│   │   └── validators.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   └── admin/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Installation & Setup

### 1. Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas URI), OR run with `USE_MEMORY_DB=true` for zero-setup local demonstration.

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/apexdrive_car_rental
USE_MEMORY_DB=false
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
TAX_RATE=0.18
SERVICE_FEE=15
INSURANCE_DAILY_RATE=18
ADMIN_EMAIL=admin@apexdrive.com
ADMIN_PASSWORD=Admin@12345
```
> **Quick Local Demo Mode:** If you do not have MongoDB installed locally yet, set `USE_MEMORY_DB=true` in `backend/.env` and the server will spin up an in-memory MongoDB instance and seed sample data automatically.

Seed the database (for persistent MongoDB):
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```
Backend API runs at `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## Default Demo & Admin Accounts

After seeding (or starting in demo mode):
- **Admin Account:** `admin@apexdrive.com` / `Admin@12345`
- **Driver Account:** `driver@apexdrive.com` / `Driver@123`
- **Customer Account:** `alex.morgan@example.com` / `Customer@123`

> Change default credentials in `backend/.env` before deploying to production.

---

## API Overview

| Group | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public | Register new customer account |
| | `POST /api/auth/login` | Public | Authenticate & receive JWT |
| | `GET /api/auth/me` | Protected | Fetch logged-in user profile |
| | `PUT /api/auth/profile` | Protected | Update user profile details |
| | `PUT /api/auth/change-password` | Protected | Update account password |
| | `POST /api/auth/forgot-password` | Public | Request password recovery |
| **Cars** | `GET /api/cars` | Public | List, search, filter & sort vehicles |
| | `GET /api/cars/available` | Public | List available vehicles |
| | `GET /api/cars/:id` | Public | Vehicle details + reserved date windows |
| | `POST /api/cars` | Admin | Create vehicle + upload images |
| | `PUT /api/cars/:id` | Admin | Update vehicle details/images |
| | `DELETE /api/cars/:id` | Admin | Delete vehicle (if no active bookings) |
| **Bookings** | `POST /api/bookings/quote` | Public | Server-computed pricing & availability check |
| | `POST /api/bookings` | Customer | Concurrency-safe atomic booking creation |
| | `GET /api/bookings/my` | Customer | Fetch customer's bookings |
| | `GET /api/bookings` | Admin | Fetch all platform bookings |
| | `GET /api/bookings/:id` | Owner/Admin | Fetch single booking details |
| | `PATCH /api/bookings/:id/cancel` | Owner/Admin | Cancel booking & refund mock payment |
| | `PATCH /api/bookings/:id/pay` | Owner/Admin | Retry/complete mock payment |
| | `PATCH /api/bookings/:id/status` | Admin | Update booking lifecycle status |
| **Users** | `GET /api/users` | Admin | List users with spend & booking stats |
| | `GET /api/users/:id/bookings` | Admin | View customer booking history |
| | `PATCH /api/users/:id/status` | Admin | Block or activate a user account |
| **Contact** | `POST /api/contact` | Public | Submit contact inquiry |
| | `GET /api/contact` | Admin | List all inquiries |
| | `PATCH /api/contact/:id` | Admin | Update inquiry status & notes |
| **Admin** | `GET /api/admin/dashboard` | Admin | KPI stats, revenue & booking analytics |
| | `GET /api/admin/settings` | Public | Fetch pricing & site configuration |
| | `PUT /api/admin/settings` | Admin | Update pricing & homepage content |

---

## Running Automated Tests

```bash
cd backend
npm test
```
The integration suite (`backend/tests/api.test.js`) validates registration, role-escalation prevention, admin authentication, car CRUD, invalid date rejection, server-side price calculation (tamper protection), overlapping & concurrent double-booking prevention, booking lifecycle & car availability sync, cancellation refunds, and contact inquiry workflows.

---

## Screenshots

- *Add screenshots of the Home Page, Fleet Filter Page, Car Details, Booking Checkout, Customer Dashboard, and Admin Analytics Portal in `docs/screenshots/` for your final college project report.*

---

## Production Deployment (Render + MongoDB Atlas)

This repository includes a root [`render.yaml`](render.yaml) Blueprint that deploys both the React frontend and Express REST API from a single Render Web Service:

1. **MongoDB Atlas:** Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, allow network access (`0.0.0.0/0` for Render dynamic IPs), and copy the `mongodb+srv://...` connection string.
2. **Render Blueprint Deploy:**
   - Sign in to [Render](https://render.com) → **New +** → **Blueprint** → connect this GitHub repository (`nishchay-mn/car-rental-management-system`).
   - Render reads `render.yaml` automatically (`buildCommand`, `startCommand`, `healthCheckPath: /api/health`).
   - Provide `MONGO_URI` and `ADMIN_PASSWORD` when prompted (`JWT_SECRET` is auto-generated).
3. On first startup against an empty Atlas database, `backend/server.js` automatically seeds the initial fleet, settings, and demo accounts.

---

## Deploying on Vercel (Full-Stack Serverless)

This repository also includes [`vercel.json`](vercel.json) and [`backend/vercel.js`](backend/vercel.js) configured with Vercel's multi-service `services` schema (`frontend` + `backend`) so you can deploy both the Vite frontend and Express API in a single Vercel project:

1. Import `nishchay-mn/car-rental-management-system` at [vercel.com/new](https://vercel.com/new).
2. Add Environment Variables in Vercel Project Settings:
   - `NODE_ENV=production`
   - `USE_MEMORY_DB=false`
   - `MONGO_URI=<your-mongodb-atlas-uri>` (make sure `0.0.0.0/0` is added in Atlas Network Access)
   - `JWT_SECRET=<random-64-char-secret>`
   - `ADMIN_EMAIL=admin@apexdrive.com`
   - `ADMIN_PASSWORD=<your-admin-password>`
3. Click **Deploy**—Vercel automatically builds `frontend/` and `backend/`, routes `/api/*` and `/uploads/*` to `backend/vercel.js`, and routes all React Router pages cleanly.

---

## Future Enhancements

- Live Stripe / Razorpay payment gateway webhooks & security deposit pre-authorization
- Automated PDF invoice & rental agreement generation
- Real-time GPS fleet telemetry & odometer inspection photo logs
- Email/SMS booking confirmation & return reminders via Nodemailer / Twilio
