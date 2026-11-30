-- Avoid RLS recursion between profile visibility and binding eligibility.
create function ltu_preview_private.student_has_teacher(teacher uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.ltu_preview_bindings where student_id=auth.uid() and teacher_id=teacher and active);
$$;
revoke all on function ltu_preview_private.student_has_teacher(uuid) from public,anon;
grant execute on function ltu_preview_private.student_has_teacher(uuid) to authenticated;
drop policy teacher_profile_read on public.ltu_preview_teacher_profiles;
create policy teacher_profile_read on public.ltu_preview_teacher_profiles for select to authenticated using(user_id=(select auth.uid()) or ltu_preview_private.is_admin() or ltu_preview_private.student_has_teacher(user_id));
