# Trip Math

[Español](README.md)

**Trip Math** is a full-stack web application for group trip management, budget tracking, and shared expense splitting with a clean, straightforward, and privacy-focused experience.

---

## Key Features

* **Trip & Budget Management:** Create and edit trips with dates, currency, and tracking of fixed budgets against both personal and shared expenses.
* **Personal & Shared Expenses:** Log expenses with participant splits, inline editing, and deletion with confirmation.
* **Smart & Private Balances:** Users only see debts they are directly involved in (*I owe* / *Owed to me*), featuring per-item breakdowns and automatic adjustment rows for partial payments or revoked settlements.
* **Settlements:**
  * Record payments between members (Bizum, cash, transfer, etc.) with the payer locked to the authenticated user.
  * One-click prefilled and locked settlement forms launched directly from *Balances* (*Pay* / *Pay all*).
  * Expandable multi-item settlement notes and the ability to revoke payments.
* **Privacy-Conscious Invitations & Members:**
  * Phone-number-based invitations (pending/rejected invitations display only the phone number to preserve privacy).
  * Cancel pending invitations.
  * Remove members (owner only) and voluntarily leave trips, enforcing a zero-balance check (`<= 0.01`) on both frontend and backend.

---

## Tech Stack

* **Frontend:** React, React Router, Tailwind CSS, DaisyUI, Lucide React.
* **Backend:** Node.js, Express, MongoDB, Mongoose.
* **Shared Package:** `@trip-math/com` (validations, payment methods, and error messages).

---

## Project Structure

```text
trip-math/
├── app/                # Frontend (React + Vite)
│   └── src/
│       ├── components/ # Modular components (trips/balances, settlements, members, etc.)
│       ├── context/    # Authentication context
│       ├── hooks/      # Custom hooks (useTripDetail, etc.)
│       ├── pages/      # Main pages (TripDetailPage, etc.)
│       └── services/   # API client (apiRequest)
├── api/                # Backend (Express + Mongoose)
│   ├── controllers/    # Controllers for trips, expenses, settlements, invitations
│   ├── models/         # Mongoose models (Trip, Expense, Settlement, Invitation)
│   ├── routes/         # RESTful routes
│   └── utils/          # Balance calculation (calculateBalances.js)
└── com/                # Shared package (@trip-math/com)
```

---

## Main API Endpoints

* **Trips & Members:**
  * `DELETE /api/trips/:id/members/:userId` — Remove a trip member (owner only, zero balance required).
  * `DELETE /api/trips/:id/leave` — Voluntarily leave a trip (zero balance required).
* **Invitations:**
  * `POST /api/invitations` — Send a trip invitation by phone number.
  * `DELETE /api/invitations/:id` — Cancel a pending invitation (owner only).
* **Expenses & Settlements:**
  * `DELETE /api/expenses/:id` — Delete an expense.
  * `POST /api/settlements` — Record a settlement/payment.
  * `DELETE /api/settlements/:id` — Revoke a settlement (restores the balance).

---

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd trip-math
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create the required `.env` files for the API and frontend with your MongoDB connection string, JWT secret, and API base URL.

4. **Run in development and lint:**
   ```bash
   npm run dev
   npm run lint
   ```

---

## Roadmap / Planned Improvements

* **Handling member removal with pending debt:** Guided flow to fix mistakes when adding someone or removing a member without recalculating historical expenses (e.g., creating an automatic settlement under the trip owner).
* **Exact settlement linking:** Link each settlement directly to the IDs of the settled expenses to avoid unmatched adjustment rows when revoking manual or partial payments.
* **Settlement editing:** Allow updating the payment method, notes, or amount without having to revoke and recreate the record.
* **Summary exports:** Generate PDF or CSV reports with the trip's expenses, balances, and settlements breakdown.
* **Notifications & reminders:** Alerts for pending invitations and friendly reminders for outstanding balances.
* **Multi-currency support:** Automatic conversion for expenses logged in a different currency using the daily exchange rate.

## Author

Developed by **Daniel Guillen**.