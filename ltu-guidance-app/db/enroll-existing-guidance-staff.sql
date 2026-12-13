-- Reuse current verified, approved guidance employees. No Auth credentials are changed.
-- Do not override a counseling profile that was explicitly reviewed or suspended.
insert into public.ltu_preview_teacher_profiles(user_id,name,email,status,reviewed_at,reviewed_by)
select t.user_id,t.name,t.email,'approved',now(),
 (select id from auth.users where lower(email)='tfcpeter@gmail.com' and email_confirmed_at is not null limit 1)
from public.guidance_teachers t join auth.users u on u.id=t.user_id
where t.status='approved' and u.email_confirmed_at is not null
 and lower(t.email)=lower(u.email) and length(trim(t.name)) between 1 and 100
on conflict(user_id) do nothing;
