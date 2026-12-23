# KrishiHaat — Frontend Client

**KrishiHaat** is a modern full-stack agricultural harvest marketplace and pre-order platform connecting verified farms/operators directly with buyers. This repository contains the **Next.js (App Router) + TypeScript** frontend for KrishiHaat.

## Live Demo

- **Live Client URL:** https://krishihaat-client-teal.vercel.app
- **Backend API URL:** https://krishihaatserver-theta.vercel.app

## Demo / Admin Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `krishihaat@admin.com` | `Abcdefghi` |
| **Operator (1)** | `krishihaat@operator.com` | `Abcdefghi` |
| **Operator (2)** | `krishihaat@operator1.com` | `Abcdefghi` |
| **Operator (3)** | `krishihaat@operator2.com` | `Abcdefghi` |
| **Operator (4)** | `krishihaat@operator3.com` | `Abcdefghi` |
| **Buyer / User** | `krishihaat@user.com` | `Abcdefghi` |

*(Additional operator demo accounts follow the same pattern—`krishihaat@operator4.com`, `krishihaat@operator5.com`, etc.—with password `Abcdefghi`.)*

## Key Features

- **Role-Based Dashboards:**
  - **Buyer / User (`/dashboard/user`):** Browse open harvest batches, place pre-orders, pay securely via Stripe Checkout, and track order/payment history.
  - **Operator (`/dashboard/operator`):** Create and manage harvest batches, monitor live batch analytics, and process incoming buyer orders.
  - **Admin (`/dashboard/admin`):** Manage users (including block/unblock controls), crop categories, all harvest batches, orders, and platform transactions.
- **Authentication & First-Party Cookie Proxy:**
  - Powered by **BetterAuth** with email/password and **Google OAuth** sign-in.
  - Uses `next.config.ts` rewrites (`/api/v1/:path*` → backend API) so all API requests remain same-origin, preventing cross-site/third-party cookie blocking in modern browsers (including Brave).
- **AI Harvest Assistant (Google Gemini):**
  - Dedicated `/ai-assistant` page accessible from the Navbar.
  - Connects to the backend Gemini endpoint (`/api/v1/ai/harvest-assistant`) to answer questions using live open harvest batch data from MongoDB.
  - Includes quick-suggestion buttons, loading indicators, and graceful error handling.
- **Online Payments (Stripe):**
  - Integrated Stripe Checkout flow with dedicated `/payment/success` and `/payment/cancel` pages.
- **Image Upload (ImgBB):**
  - Uploads crop and harvest batch images via ImgBB API.
- **Community Feedback & Notice Board:**
  - Displays user feedback and platform notices.

## Tech Stack & Main Packages

- **Framework:** Next.js (App Router) & TypeScript
- **Styling:** Tailwind CSS
- **Authentication:** BetterAuth (`better-auth`) + Google OAuth
- **Payments:** Stripe
- **Image Hosting:** ImgBB
- **Deployment:** Vercel

## Environment Variables

Create a `.env.local` file in the root of `krishihat_client` with the following variables:

```env
BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_DB_URL=your_mongodb_connection_string
NEXT_PUBLIC_IMGBB_API_KEY=your_imgbb_api_key
NEXT_PUBLIC_API_URL=http://localhost:5000
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
```

> **Security Note:**
> - `BETTER_AUTH_SECRET` must match the exact value configured in `krishihat_server`.
> - Never commit `.env` or `.env.local` files to GitHub.
> - Sensitive server keys (`GEMINI_API_KEY`, `STRIPE_SECRET_KEY`) are kept strictly on the backend and must **never** be added to the client.

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000** in your browser.

3. **Run typecheck & lint:**
   ```bash
   npx tsc --noEmit
   npm run lint
   ```

## Related Repository

- **Backend Repository:** `krishihat_server` (Node.js, Express, TypeScript, MongoDB, BetterAuth, Stripe, Google Gemini AI)