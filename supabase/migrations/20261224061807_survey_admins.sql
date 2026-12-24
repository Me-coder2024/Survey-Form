create table public.survey_admins (
 email text primary key check (email = lower(trim(email)) and length(email) between 3 and 254),
 is_owner boolean not null default false,
 created_at timestamptz not null default now()
);
create unique index survey_one_owner on public.survey_admins(is_owner) where is_owner;
alter table public.survey_admins enable row level security;
revoke all on public.survey_admins from public,anon,authenticated,service_role;
grant select, insert(email), delete on public.survey_admins to service_role;

create function public.guard_survey_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
 if old.is_owner then raise exception 'Cannot remove the survey owner'; end if;
 return old;
end;
$$;
revoke execute on function public.guard_survey_owner() from public,anon,authenticated;
create trigger protect_survey_owner before delete on public.survey_admins
for each row execute function public.guard_survey_owner();
