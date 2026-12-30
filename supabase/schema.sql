-- BuildLink v2 — 100% Free-Tier Supabase PostgreSQL Schema
-- Run this in Supabase SQL Editor when you are ready to connect your live database.

create extension if not exists "uuid-ossp";

-- 1. User Profiles (Homeowners, Companies, Admins)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('homeowner', 'company', 'admin')) default 'homeowner',
  full_name text not null,
  phone text,
  city text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- 2. Construction Services Catalog
create table if not exists public.services (
  id text primary key,
  slug text unique not null,
  name text not null,
  short_description text not null,
  icon text not null,
  unit_label text not null default 'sq. ft.',
  avg_labor_rate numeric(10, 2) not null default 0,
  popular boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Construction Companies
create table if not exists public.companies (
  id text primary key,
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  tagline text not null,
  description text not null,
  city text not null,
  service_ids text[] not null default '{}',
  verified boolean not null default false,
  featured boolean not null default false,
  license_number text,
  insured boolean not null default true,
  years_experience int not null default 1,
  response_time_mins int not null default 30,
  rating numeric(3, 2) not null default 4.8,
  review_count int not null default 0,
  completed_projects int not null default 0,
  whatsapp_phone text,
  cover_color text not null default '#ea580c',
  portfolio jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Construction Products Database (Economy / Standard / Premium)
create table if not exists public.products (
  id text primary key,
  service_id text not null references public.services(id) on delete cascade,
  name text not null,
  brand text not null,
  tier text not null check (tier in ('economy', 'standard', 'premium')),
  unit text not null,
  unit_price numeric(10, 2) not null,
  coverage_per_unit numeric(10, 2) not null default 10,
  coverage_unit text not null default 'sq. ft.',
  warranty_years int not null default 1,
  supplier_name text not null,
  in_stock boolean not null default true,
  sponsored boolean not null default false,
  specs text[] not null default '{}',
  recommended_for text not null,
  created_at timestamptz not null default now()
);

-- 5. Structured Project Briefs / Inquiries
create table if not exists public.project_briefs (
  id uuid primary key default uuid_generate_v4(),
  homeowner_id uuid references public.profiles(id) on delete set null,
  company_id text references public.companies(id) on delete cascade,
  service_id text references public.services(id) on delete set null,
  title text not null,
  area_sqft numeric(10, 2),
  budget_tier text check (budget_tier in ('economy', 'standard', 'premium')) default 'standard',
  budget_max numeric(12, 2),
  timeline text,
  location_label text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  notes text,
  stage text not null check (stage in ('new', 'site_visit', 'quoted', 'won', 'completed')) default 'new',
  created_at timestamptz not null default now()
);

-- 6. Conversations & Real-Time Messages
create table if not exists public.conversations (
  id uuid primary key default uuid_generate_v4(),
  brief_id uuid references public.project_briefs(id) on delete set null,
  homeowner_name text not null,
  company_id text not null references public.companies(id) on delete cascade,
  service_id text references public.services(id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_role text not null check (sender_role in ('homeowner', 'company', 'system')),
  sender_name text not null,
  message_type text not null check (
    message_type in ('text', 'brief', 'product_kit', 'quote', 'site_visit', 'attachment', 'voice_note', 'location')
  ) default 'text',
  body text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);

-- 7. Itemized Quotes
create table if not exists public.quotes (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references public.conversations(id) on delete cascade,
  company_id text not null references public.companies(id) on delete cascade,
  service_id text references public.services(id) on delete set null,
  title text not null,
  labor_cost numeric(12, 2) not null default 0,
  material_items jsonb not null default '[]'::jsonb,
  total_cost numeric(12, 2) not null default 0,
  estimated_days int not null default 5,
  valid_until date,
  status text not null check (status in ('pending', 'accepted', 'declined')) default 'pending',
  created_at timestamptz not null default now()
);

-- 8. Site Visits
create table if not exists public.site_visits (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references public.conversations(id) on delete cascade,
  company_id text not null references public.companies(id) on delete cascade,
  scheduled_date date not null,
  time_slot text not null,
  address text not null,
  status text not null check (status in ('requested', 'confirmed', 'completed', 'cancelled')) default 'requested',
  created_at timestamptz not null default now()
);

-- 9. Verified Reviews
create table if not exists public.reviews (
  id uuid primary key default uuid_generate_v4(),
  company_id text not null references public.companies(id) on delete cascade,
  author_name text not null,
  service_name text not null,
  quality_rating int not null check (quality_rating between 1 and 5),
  timeliness_rating int not null check (timeliness_rating between 1 and 5),
  communication_rating int not null check (communication_rating between 1 and 5),
  pricing_rating int not null check (pricing_rating between 1 and 5),
  comment text not null,
  verified_project boolean not null default true,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (customize policies as you onboard live users)
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.companies enable row level security;
alter table public.products enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.quotes enable row level security;
alter table public.site_visits enable row level security;
alter table public.reviews enable row level security;

-- Public read policies for marketplace browsing
create policy "Public read services" on public.services for select using (true);
create policy "Public read companies" on public.companies for select using (true);
create policy "Public read products" on public.products for select using (true);
create policy "Public read reviews" on public.reviews for select using (true);

-- Enable Supabase Realtime on messages and quotes
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.quotes;
