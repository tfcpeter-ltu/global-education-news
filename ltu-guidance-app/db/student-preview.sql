create table public.ltu_student_preview_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=250000 and data->>'id'=user_id::text),
 version integer not null default 1 check(version>0),
 updated_at timestamptz not null default now()
);
alter table public.ltu_student_preview_accounts enable row level security;
revoke all on public.ltu_student_preview_accounts from public,anon,authenticated;
grant select on public.ltu_student_preview_accounts to authenticated;
grant insert(user_id,data),update(data) on public.ltu_student_preview_accounts to authenticated;
create policy student_preview_read_own on public.ltu_student_preview_accounts for select to authenticated using(user_id=(select auth.uid()));
create policy student_preview_insert_own on public.ltu_student_preview_accounts for insert to authenticated with check(user_id=(select auth.uid()) and data->>'id'=(select auth.uid())::text);
create policy student_preview_update_own on public.ltu_student_preview_accounts for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and data->>'id'=(select auth.uid())::text);
create function public.ltu_student_preview_version() returns trigger language plpgsql security invoker set search_path='' as $$begin new.version=old.version+1; new.updated_at=now(); return new; end;$$;
revoke all on function public.ltu_student_preview_version() from public,anon,authenticated;
create trigger student_preview_version before update on public.ltu_student_preview_accounts for each row execute function public.ltu_student_preview_version();
comment on table public.ltu_student_preview_accounts is 'Student self-service preview only. No email-based claim or linkage to production guidance_students.';
