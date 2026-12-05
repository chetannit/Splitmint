# Splitmint.ai

**Splitmint.ai** is a full-stack MERN (MongoDB, Express, React, Node.js) expense-splitting and debt-settlement platform featuring Gemini AI receipt scanning, itemized bill splitting, integer-cent debt simplification, visual spending analytics, and read-only shareable group ledgers.

---

## Features

- **AI Receipt Scanner & Itemized Splitting**: Upload a receipt photo to extract merchant, date, category, subtotal, tax, tip, and line items via Google Gemini (`@google/genai`), then assign each item to specific participants with proportional tax/tip allocation and cent-exact rounding.
- **Smart Shorthand Parser**: Quick-parse natural text (e.g., *"Dinner at Olive 2450 paid by Rahul split equally"*) to auto-fill expense forms.
- **Flexible Split Modes**: Split expenses **equally**, by **custom exact amounts**, or by **percentage (%)**.
- **Integer-Cent Balance & Debt Simplification Engine**: Operates in integer cents to eliminate floating-point drift and uses greedy `MaxHeap` cash-flow matching to minimize the number of settlement transfers.
- **Interactive Visualizations**:
  - Directed SVG debt graph toggling between **Simplified Settlements** and **Raw Debts**
  - Category breakdown donut chart & member paid-vs-fair-share comparison bars
  - Activity timeline feed
- **1-Click Settlements & UPI QR**: Record payments directly from suggested settlements, including generated UPI QR codes and deep links.
- **Filters, Exports & Public Sharing**:
  - Filter expenses by search text, participant, date range, amount range, or category
  - Export group expenses to **CSV** or print/save as **PDF**
  - Share live **read-only group ledgers** via `/share/:shareToken` (no login required)
- **Authentication & Instant Demo Mode**: JWT-based email/password auth plus a one-click demo account seeded with sample groups (`Goa Trip 2026` and `Apartment 4B`).

---

## Tech Stack

- **Frontend**: React 18, React Router v6, Vite
- **Backend**: Node.js (ES Modules), Express, Mongoose, MongoDB
- **Auth & Security**: JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`
- **AI**: Google GenAI SDK (`@google/genai`, `gemini-2.5-flash`)
- **Testing**: Node.js built-in test runner (`node --test`)

---

## Project Structure

```text
splitmint/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── api/             # Fetch API client & localStorage auth store
│   │   ├── components/      # ExpenseForm, DebtGraph, SpendingCharts, BalanceTable, etc.
│   │   ├── pages/           # Login, Register, Dashboard, GroupDetail, PublicGroupView
│   │   └── utils/           # Smart text parser, image compression, itemized splitter
│   └── tests/               # Client unit tests
└── server/                  # Express + MongoDB backend
    ├── src/
    │   ├── config/          # MongoDB connection
    │   ├── controllers/     # Auth, groups, expenses, and AI receipt scanning
    │   ├── middleware/      # JWT auth & payload validation
    │   ├── models/          # User, Group, Participant, Expense schemas
    │   ├── routes/          # /api/auth, /api/groups, /api/expenses, /api/ai
    │   └── utils/           # Integer-cent balance & MaxHeap debt solver
    └── tests/               # Server unit tests
```

---

## Environment Variables

Create a `.env` file inside `server/`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/Splitmint?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

Optional:
- `GEMINI_MODEL` in `server/.env` (defaults to `gemini-2.5-flash`)
- `VITE_API_URL` in `client/.env` if the backend runs on a different host/port (defaults to `http://localhost:5000`)

---

## Run Locally

### 1. Clone and install dependencies
```bash
git clone git@github.com:chetannit/Splitmint.git
cd Splitmint

cd server && npm install
cd ../client && npm install
```

### 2. Start the backend (`server/`)
```bash
cd server
npm run dev
```
Runs the Express API on `http://localhost:5000` (use `npm start` for production).

### 3. Start the frontend (`client/`)
Open a second terminal:
```bash
cd client
npm run dev
```
Opens Vite at `http://localhost:5173`.

---

## Running Tests & Build

```bash
# Backend unit tests (balance engine & receipt normalization)
cd server
npm test

# Frontend unit tests (smart parser & itemized splitter)
cd client
npm test

# Production build
cd client
npm run build
```

---

## API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | No | Health check |
| `POST` | `/api/auth/register` | No | Register a new user |
| `POST` | `/api/auth/login` | No | Login with email & password |
| `POST` | `/api/auth/demo` | No | Login/seed the demo account |
| `GET` | `/api/groups/share/:shareToken` | No | Public read-only group ledger |
| `GET` / `POST` | `/api/groups` | Yes | List or create groups |
| `GET` / `PUT` / `DELETE` | `/api/groups/:groupId` | Yes | Read, rename, or delete a group |
| `POST` / `PATCH` / `DELETE` | `/api/groups/:groupId/participants` | Yes | Manage group participants |
| `GET` / `POST` | `/api/expenses` | Yes | List (with filters) or create expenses |
| `PUT` / `DELETE` | `/api/expenses/:expenseId` | Yes | Update or delete an expense |
| `POST` | `/api/expenses/settle` | Yes | Record a settlement payment |
| `GET` | `/api/expenses/balances` | Yes | Get net balances, raw debts & suggested settlements |
| `POST` | `/api/ai/scan-receipt` | Yes | Scan receipt image via Gemini & return structured JSON |
