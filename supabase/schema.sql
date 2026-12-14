-- TF ENERGY SRL Cold Caller — Supabase Cloud Database & Storage Schema
-- Run this in your Supabase SQL Editor to enable 24/7 Cloud DB sync, CSV auto-sync,
-- Retell AI webhook persistence, WhatsApp follow-up logs, and encrypted profile uploads.

create extension if not exists "pgcrypto";

-- 1. Leads table (populated from CSV auto-sync, mobile app, or inbound +39 351 060 9144 calls)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  phone text not null unique,
  email text not null default '',
  city text not null default '',
  address text not null default '',
  project_interest text not null default 'Fotovoltaico + Accumulo',
  source text not null default 'CSV',
  preferred_language text not null default 'it' check (preferred_language in ('it', 'en')),
  status text not null default 'new' check (
    status in (
      'new', 'calling', 'no_answer', 'interested',
      'visit_booked', 'visit_confirmed', 'callback',
      'not_interested', 'dnc'
    )
  ),
  attempts integer not null default 0,
  last_attempt_at timestamptz,
  callback_at timestamptz,
  visit_datetime text,
  interest_score integer,
  whatsapp_sent boolean not null default false,
  email_sent boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Calls table (both outbound auto-calls and inbound calls to +39 351 060 9144)
create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  retell_call_id text unique not null,
  lead_id uuid references public.leads(id) on delete set null,
  lead_name text not null default '',
  phone text not null,
  direction text not null default 'outbound' check (direction in ('outbound', 'inbound')),
  from_number text not null default '+393510609144',
  to_number text not null,
  language_used text not null default 'it' check (language_used in ('it', 'en')),
  voice_id text not null default '11labs-Giulia',
  voice_gender text not null default 'female',
  status text not null default 'pending',
  outcome text not null default 'unknown',
  said_yes boolean not null default false,
  duration_seconds integer not null default 0,
  summary text not null default '',
  transcript text not null default '',
  recording_url text,
  answers jsonb not null default '{}'::jsonb,
  whatsapp_dispatched boolean not null default false,
  email_dispatched boolean not null default false,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

-- 3. WhatsApp & Email follow-up audit log
create table if not exists public.followup_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  call_id uuid references public.calls(id) on delete set null,
  phone text not null,
  language text not null default 'it',
  channel text not null default 'whatsapp_cloud_api',
  message_body text not null,
  status text not null default 'queued',
  external_message_id text,
  created_at timestamptz not null default now()
);

-- 4. Secure User Data Profile (company/advisor details + uploaded document metadata)
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role text not null default 'Energy Consultant',
  company_name text not null default 'TF ENERGY SRL',
  vat_number text not null default '05219770285',
  phone_number text not null default '+393510609144',
  email text not null default 'info@tfenergy.it',
  office_address text not null default 'P.zza Aldo Moro 44-45, 35040 Casale di Scodosia (PD)',
  avatar_storage_path text,
  document_storage_path text,
  document_name text,
  updated_at timestamptz not null default now()
);

-- 5. Automation & CSV Sync configuration (used by 24/7 background auto-caller)
create table if not exists public.automation_settings (
  id text primary key default 'default',
  auto_calling_enabled boolean not null default true,
  calling_window_start_hour integer not null default 9,
  calling_window_end_hour integer not null default 20,
  max_attempts_per_lead integer not null default 3,
  retry_delay_minutes integer not null default 30,
  csv_auto_sync_url text not null default '',
  retell_agent_id text not null default 'agent_c01ddb782f170985d9d366f8d2',
  retell_llm_id text not null default 'llm_8b856bb66d60818ec14f3c91be4c',
  retell_voice_id text not null default '11labs-Giulia',
  retell_phone_number text not null default '+393510609144',
  autonomous_zero_human_mode boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 6. Omnichannel AI Chatbot Messages (WhatsApp, Email & Call auto-handled inbox)
create table if not exists public.omnichannel_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  lead_name text not null default '',
  channel text not null default 'whatsapp' check (channel in ('whatsapp', 'email', 'call')),
  direction text not null default 'inbound' check (direction in ('inbound', 'outbound')),
  sender text not null default '',
  recipient text not null default '',
  subject text not null default '',
  body text not null default '',
  language text not null default 'it' check (language in ('it', 'en')),
  ai_handled boolean not null default true,
  ai_intent text not null default 'general',
  actions_taken jsonb not null default '[]'::jsonb,
  status text not null default 'delivered',
  created_at timestamptz not null default now()
);

-- Create private storage bucket for secure user profile photos and KYC/company documents
insert into storage.buckets (id, name, public)
values ('secure-profiles', 'secure-profiles', false)
on conflict (id) do nothing;

-- Enable Row Level Security (configure auth policies as needed for your Supabase Auth users)
alter table public.leads enable row level security;
alter table public.calls enable row level security;
alter table public.followup_logs enable row level security;
alter table public.user_profiles enable row level security;
alter table public.automation_settings enable row level security;
alter table public.omnichannel_messages enable row level security;

-- Authenticated app users & service role access policies
create policy "Authenticated read/write leads"
  on public.leads for all to authenticated using (true) with check (true);
create policy "Authenticated read/write calls"
  on public.calls for all to authenticated using (true) with check (true);
create policy "Authenticated read/write followup_logs"
  on public.followup_logs for all to authenticated using (true) with check (true);
create policy "Authenticated read/write user_profiles"
  on public.user_profiles for all to authenticated using (true) with check (true);
create policy "Authenticated read/write automation_settings"
  on public.automation_settings for all to authenticated using (true) with check (true);
create policy "Authenticated read/write omnichannel_messages"
  on public.omnichannel_messages for all to authenticated using (true) with check (true);
