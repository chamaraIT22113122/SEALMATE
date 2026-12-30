# BuildLink v2 — Construction Services, Conversations & Smart Product Suggestions

A 100% free-stack, responsive (Desktop, Tablet & Mobile PWA) construction marketplace connecting homeowners with verified construction companies and tailored product suggestions.

## Features Included
- **Construction Services & Verified Companies Marketplace:** Filter across 8 construction categories, verified licenses, response-time badges, before/after portfolios, 4-metric verified reviews, and free Click-to-WhatsApp (`wa.me`) links.
- **3-Tier Product Suggestions Database:** Economy, Standard, and Premium materials linked to each service with coverage rates, warranties, specs, and sponsored placements.
- **Smart Material & Cost Calculator:** Enter total area, dimensions (`L × W`), or electrical/plumbing points with adjustable wastage buffer to calculate exact quantities and compare all 3 tiers side-by-side.
- **Built-In Smart Project Assistant:** Natural-language project estimator that matches services, calculates material budgets, and recommends top verified contractors at zero API cost.
- **Interactive Conversations Hub:** Structured 30-second project briefs, company-curated product kits, itemized quote cards, site-visit scheduling, photo/PDF attachments, voice notes, and OpenStreetMap location pins.
- **Quotes Comparison & Free PDF Export:** Compare quotes side-by-side, accept/decline quotes, and export branded PDF quotes directly in the browser (`jsPDF`).
- **Contractor Lead CRM & Admin Console:** 5-stage lead pipeline (`New` → `Site Visit` → `Quoted` → `Won` → `Completed`), company license verification, featured listings, and sponsored product controls.

## Run Locally (100% Free Demo Mode)
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

## Connect Your Real Database Later (Supabase Free Tier)
1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Import your products/services/companies CSV or SQL data into the tables.
4. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
