# ChronosFlow - MERN Appointment Booking System

ChronosFlow is a full-stack Appointment Booking application designed to connect service providers with clients. It supports timezone conversions (storing in UTC, rendering in local time), double-booking prevention, pagination, and appointment rescheduling.

---

## Architecture & Features

### Roles

#### 1. Provider (Host)
* **Register/Login** with name, email, password, and default timezone.
* **Create Slots**: Create availability windows with start and end times (validated to ensure no overlaps).
* **View Slots**: List all created slots.
* **Delete Slots**: Delete slots, but *only* if they have not been booked by any client yet.

#### 2. User (Client)
* **Register/Login** with default timezone auto-detected from the browser.
* **View Available Slots**: Search all available slots, filtered by date range and specific provider.
* **Pagination**: Browse slots with smooth next/prev controls.
* **Book Slots**: Reservable windows. Concurrency-safe atomic check-and-update prevents double-booking.
* **View "My Bookings"**: List all booked appointments.
* **Cancel Booking**: Free up the slot instantly for other users to book.
* **Reschedule Booking**: Free the old slot and book a new slot atomically in a single process.

---

## Tech Stack

* **Frontend**: React (Vite), React Router (routing), Axios (API calls), Vanilla CSS (Premium Glassmorphic Dark UI Theme)
* **Backend**: Node.js, Express.js (MVC architecture), JWT (Authentication), bcryptjs (Password hashing)
* **Database**: MongoDB (Mongoose schemas, unique indexes, atomic updates)

---

## Database Schemas

### 1. User (`User.js`)
* `name`: string (Required)
* `email`: string (Unique, Required)
* `password`: string (Hashed, Required)
* `role`: string (`'user'` or `'provider'`, Default: `'user'`)
* `timezone`: string (Olson timezone format, e.g. `'Asia/Kolkata'`, Default: `'UTC'`)

### 2. Slot (`Slot.js`)
* `provider`: Ref to `User` (Required)
* `startTime`: Date (UTC, Required)
* `endTime`: Date (UTC, Required)
* `isBooked`: Boolean (Default: `false`)
* *Indexes*: Compound unique index on `{ provider: 1, startTime: 1, endTime: 1 }` to prevent duplicate time windows.

### 3. Booking (`Booking.js`)
* `user`: Ref to `User` (Client, Required)
* `provider`: Ref to `User` (Host, Required)
* `slot`: Ref to `Slot` (Required)
* `status`: string (`'booked'`, `'cancelled'`, Default: `'booked'`)

---

## API Documentation

All API requests prefix: `/api`

### 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description | Request Body |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/register` | Public | Register new user or provider | `{ name, email, password, role, timezone }` |
| **POST** | `/login` | Public | Authenticate user & get JWT token | `{ email, password }` |
| **GET** | `/me` | Private | Get currently authenticated profile | *Header: Bearer token* |

### 2. Slots (`/api/slots`)

| Method | Endpoint | Access | Description | Parameters / Request Body |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/` | Provider | Create an availability slot | `{ startTime, endTime }` |
| **GET** | `/provider` | Provider | Get slots created by authenticated provider | *Header: Bearer token* |
| **DELETE**| `/:id` | Provider | Delete an unbooked slot | *ID in URL* |
| **GET** | `/` | User | Get available slots | `?page=1&limit=10&date=2026-07-16&provider=id` |

### 3. Bookings (`/api/bookings`)

| Method | Endpoint | Access | Description | Request Body |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/` | User | Book an open slot | `{ slotId }` |
| **GET** | `/me` | User | View logged-in user's bookings | *Header: Bearer token* |
| **DELETE**| `/:id` | User | Cancel booking (frees slot again) | *ID in URL* |
| **PUT** | `/:id/reschedule` | User | Swap appointment with new open slot | `{ newSlotId }` |

---

## How to Set Up and Run

### Prerequisites
* [Node.js](https://nodejs.org/) installed.
* [MongoDB](https://www.mongodb.com/) running locally, or a MongoDB Atlas URI connection string.

### Configuration & Database Connection

To connect the application to your database (either MongoDB Atlas or a local instance):

1. **Where to change in the code**:
   * The backend reads the database connection string from the `MONGO_URI` environment variable inside [backend/.env](file:///c:/Users/Vikas/Desktop/Appointment_task/backend/.env).
   * The connection is initialized in [backend/config/db.js](file:///c:/Users/Vikas/Desktop/Appointment_task/backend/config/db.js) via Mongoose. If `MONGO_URI` is not set, it defaults to a local MongoDB instance.

2. **Connecting to MongoDB Atlas (Cloud)**:
   * Sign up or log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
   * Create a new database deployment (Shared/Free tier is sufficient).
   * Under **Security -> Database Access**, create a user with read/write privileges and remember the password.
   * Under **Security -> Network Access**, click **Add IP Address** and select **Allow Access from Anywhere** (or add your current IP address).
   * Go to **Database**, click **Connect** on your cluster, select **Drivers**, and copy the connection string. It should look like this:
     ```text
     mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
     ```
   * Replace `<username>` and `<password>` with your database user credentials. *(Note: If your password has special characters like `@` or `#`, you must URL-encode them, e.g., `@` becomes `%40`)*.

3. **Setting Up the Environment Variable**:
   * Open the `/backend` folder.
   * Create or edit the [.env](file:///c:/Users/Vikas/Desktop/Appointment_task/backend/.env) file:
     ```env
     PORT=5000
     MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/appointment-booking
     JWT_SECRET=supersecretjwtkey12345!
     JWT_EXPIRE=30d
     NODE_ENV=development
     ```


### Installation
Install dependencies in both directories:
```bash
# Backend installation
cd backend
npm install

# Frontend installation
cd ../frontend
npm install
```

### Running the App
Start both servers in separate terminal sessions:

* **Backend Dev Server**: Runs on port `5000` (auto-falls back to an in-memory DB if database connection fails).
  ```bash
  cd backend
  npm run dev
  ```
* **Frontend Dev Server**: Runs on port `5173`.
  ```bash
  cd frontend
  npm run dev
  ```
  Open **[http://localhost:5173/](http://localhost:5173/)** to access the web application.
