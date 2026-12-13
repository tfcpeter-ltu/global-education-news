-- Connect an existing teacher-maintained record to one student-owned workspace.
-- No student content is copied, overwritten, or granted to additional teachers.
create table public.guidance_student_account_links (
  guidance_id text primary key references public.guidance_students(id) on delete restrict,
  student_id uuid not null unique references public.ltu_student_preview_accounts(user_id) on delete restrict,
  linked_by uuid not null default auth.uid() references auth.users(id),
  linked_at timestamptz not null default now()
);
alter table public.guidance_student_account_links enable row level security;
revoke all on public.guidance_student_account_links from public, anon, authenticated;
grant select, delete on public.guidance_student_account_links to authenticated;
grant insert(guidance_id,student_id) on public.guidance_student_account_links to authenticated;
create policy guidance_account_link_read on public.guidance_student_account_links
for select to authenticated using(ltu_preview_private.can_counsel(student_id));
create policy guidance_account_link_add on public.guidance_student_account_links
for insert to authenticated with check(ltu_preview_private.is_admin() and linked_by=(select auth.uid()));
create policy guidance_account_link_remove on public.guidance_student_account_links
for delete to authenticated using(ltu_preview_private.is_admin());
