# DonorCircle — Setup Guide

A real-time blood donation platform with geospatial matching, Socket.io notifications, and interactive OpenStreetMap.

---

## Prerequisites

Install these on your friend's laptop first:

| Tool | Version | Download |
|------|---------|----------|
| **Node.js** | v18+ | [nodejs.org](https://nodejs.org) |
| **Git** | any | [git-scm.com](https://git-scm.com) |

> MongoDB is **cloud-hosted** (Atlas) — no local install needed.

---

## Step-by-Step Setup

### 1. Copy the project folder

**Option A — USB / File transfer:**
Copy the entire `donorcircle/` folder to the friend's laptop.

**Option B — If you push to GitHub:**
```bash
git clone https://github.com/YOUR_USERNAME/donorcircle.git
cd donorcircle
```

### 2. Install dependencies

Open a terminal inside the project and run:

```bash
cd server
npm install
```

That's it. All dependencies will install automatically.

### 3. Create the `.env` file

Inside the `server/` folder, create a file called `.env` and paste this:

```env
# ==============================================
# DonorCircle — Environment Variables
# ==============================================

# MongoDB Atlas
MONGODB_URI=mongodb+srv://aditya:aditya@cluster0.6vxzsrs.mongodb.net/donorcircle?appName=Cluster0&retryWrites=true&w=majority

# JWT
JWT_SECRET=dc_jwt_s3cr3t_2024_k3y_x9p2q7r1m5n8v4w6y0z

# Server
PORT=5000
CLIENT_URL=http://localhost:3000

# Cloudinary
CLOUDINARY_CLOUD_NAME=dosmaebhe
CLOUDINARY_API_KEY=329642967487196
CLOUDINARY_API_SECRET=VNbYEgsCKt2LxkExtGovRe33Fm0

# Gmail SMTP
GMAIL_USER=support.findit@gmail.com
GMAIL_APP_PASSWORD=mbdrttttxbgvykum
```

> ⚠️ **Important:** The `.env` file is NOT included in the project by default for security. Your friend MUST create it manually.

### 4. Start the server

```bash
cd server
node server.js
```

You should see:
```
[MongoDB] Connected successfully
[Server] DonorCircle API running on http://localhost:5000
```

### 5. Open in browser

Go to: **http://localhost:5000**

That's it! The app is running.

---

## Admin Login

| Field | Value |
|-------|-------|
| URL | http://localhost:5000/admin.html |
| Email | `admin@donorcircle.com` |
| Password | `admin123` |

> If admin account doesn't exist (fresh database), register a new one by sending this in the terminal:
> ```bash
> curl -X POST http://localhost:5000/api/auth/register \
>   -H "Content-Type: application/json" \
>   -d '{"firstName":"Admin","lastName":"User","email":"admin@donorcircle.com","password":"admin123","role":"admin","city":"Mumbai","latitude":19.076,"longitude":72.877}'
> ```

---

## Project Structure

```
donorcircle/
├── server/
│   ├── server.js          ← Main entry point
│   ├── .env               ← Credentials (create manually)
│   ├── package.json
│   ├── models/            ← User, Request, Donation
│   ├── controllers/       ← auth, donor, request, patient, admin
│   ├── routes/            ← API endpoints
│   ├── middleware/         ← JWT auth, admin guard
│   └── utils/             ← Socket.io, Mailer, Cloudinary
└── client/
    ├── index.html          ← Home
    ├── login.html          ← Login
    ├── register.html       ← 3-step registration
    ├── find-donors.html    ← Search donors
    ├── request-blood.html  ← Post blood request
    ├── dashboard.html      ← Donor dashboard
    ├── patient-dashboard.html ← Patient dashboard
    └── admin.html          ← Admin panel
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `npm install` fails | Make sure Node.js v18+ is installed: `node --version` |
| MongoDB connection error | Check internet connection — it uses cloud Atlas |
| Port 5000 already in use | Kill it: `npx kill-port 5000` then restart |
| `.env` not found error | Make sure `.env` is inside the `server/` folder, not the root |
| Maps not loading | Allow location access in browser when prompted |
