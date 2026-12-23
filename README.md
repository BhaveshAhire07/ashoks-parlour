# Ashok's Men's Parlour - Premium Grooming Since 1996

A responsive web application and management portal for **Mr. Ashok Men's Parlour**, a premier men's salon located in Dhule, Maharashtra.

## Features

- **Premium UI/UX**: "Charcoal & Gold" theme with Framer Motion animations and Tailwind CSS.
- **Stable Services Catalog**: Category-filtered and searchable services grid with a Service Details modal.
- **WhatsApp-Integrated Guest & Member Booking**: Customers can browse prices and book directly as guests without logging in, or sign in to track appointment history.
- **Authentication & Role-Based Access**: One-tap **Continue with Google** OAuth for customers, email/password authentication for Admin/staff, user profile with appointment history, and an Admin Dashboard powered by Supabase.
- **Encrypted Admin Excel Reports**: Real-time `.xlsx` export with proper column widths, INR currency formatting, formula-injection sanitization, and password-based workbook encryption (accessible only by verified admins).
- **Security & Intrusion Monitor**: Rate limiting / brute-force lockout, HMAC-signed local dev sessions, 15-minute admin idle auto-logout, CSP & security headers in `vercel.json`, and an admin audit log.
- **Live Status**: Real-time "Open Now / Closed" indicator based on shop hours (8:00 AM - 10:00 PM).

## Tech Stack

- **Frontend**: React 19, Vite, React Router DOM
- **Styling & Icons**: Tailwind CSS, Lucide React, Framer Motion
- **Backend & Auth**: Supabase (`@supabase/supabase-js`)
- **Excel Export**: `xlsx-populate` (lazy-loaded on export)

## Project Structure

- `src/components/`: UI components (`Hero`, `Navbar`, `Services`, `About`, `Testimonials`, `Careers`, `BookingModal`, `Footer`, etc.)
- `src/constants/data.js`: Business info, services, staff, testimonials, and career openings
- `src/context/`: Authentication provider (`AuthContext.jsx`) and hook (`useAuth.js`)
- `src/lib/`: Supabase client (`supabaseClient.js`) and development-only fallback store (`localStore.js`)
- `src/utils/`: Security utilities (`security.js`), Excel export (`exportReport.js`), time helpers (`time.js`), and WhatsApp helper (`whatsapp.js`)
- `src/pages/`: `Home`, `Login`, `UserProfile`, `AdminDashboard`
- `supabase/schema.sql`: Database tables, triggers, and Row Level Security (RLS) policies
- `vercel.json`: SPA routing rewrites and HTTP security headers

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your active Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
3. **Set up Supabase database**:
   Run [`supabase/schema.sql`](./supabase/schema.sql) in your Supabase **SQL Editor**, create your admin account, and promote it by setting `role = 'admin'` in `public.profiles`.
   - *(Optional for Google Login)*: In Supabase **Authentication → Providers → Google**, enable Google and paste your Google Cloud OAuth Client ID & Secret, and add `https://your-domain.vercel.app/home` to **Authentication → URL Configuration → Redirect URLs**.
4. **Run the development server**:
   ```bash
   npm run dev
   ```
5. **Build for production**:
   ```bash
   npm run build
   ```

## Deploying on Vercel

In **Vercel Project Settings → Environment Variables**, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then trigger a **Redeploy** so Vite bundles the updated values.

## License

&copy; 2026 Ashok's Men's Parlour. All rights reserved.
