# Ashok's Men's Parlour - Premium Grooming Since 1996

A responsive web application and management portal for **Mr. Ashok Men's Parlour**, a premier men's salon located in Dhule, Maharashtra.

## Features

- **Premium UI/UX**: "Charcoal & Gold" theme with Framer Motion animations and Tailwind CSS.
- **WhatsApp-Integrated Booking**: A 4-step booking flow that saves appointments to Supabase and opens a pre-filled WhatsApp message.
- **Authentication & Role-Based Access**: Customer registration/login, user profile with appointment history, and an admin management dashboard powered by Supabase.
- **Live Status**: Real-time "Open Now / Closed" indicator based on shop hours (8:00 AM - 10:00 PM).
- **Responsive Design**: Mobile-first layout with dedicated mobile navigation and card views.
- **SEO Optimized**: Meta tags and Open Graph metadata in `index.html`.

## Tech Stack

- **Frontend**: React 19, Vite, React Router DOM
- **Styling & Icons**: Tailwind CSS, Lucide React, Framer Motion
- **Backend & Auth**: Supabase (`@supabase/supabase-js`)

## Project Structure

- `src/components/`: UI components (`Hero`, `Navbar`, `Services`, `Products`, `About`, `Testimonials`, `Careers`, `BookingModal`, `Footer`, etc.)
- `src/constants/data.js`: Business info, services, products, staff, testimonials, and career openings
- `src/context/`: Authentication provider and hooks
- `src/lib/supabaseClient.js`: Supabase client configuration
- `src/pages/`: `Home`, `Login`, `UserProfile`, `AdminDashboard`
- `public/`: Static media assets

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Create a `.env` file with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. **Run the development server**:
   ```bash
   npm run dev
   ```
4. **Build for production**:
   ```bash
   npm run build
   ```

## License

&copy; 2026 Ashok's Men's Parlour. All rights reserved.
