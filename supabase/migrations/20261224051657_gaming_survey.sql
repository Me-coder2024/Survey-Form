create table public.gaming_survey (
 id bigint generated always as identity primary key,
 created_at timestamptz not null default now(),
 answers jsonb not null,
 full_name text,
 whatsapp text,
 synced boolean not null default false
);
alter table public.gaming_survey enable row level security;
revoke all on public.gaming_survey from public, anon, authenticated, service_role;
grant insert, select, update(synced) on public.gaming_survey to service_role;
