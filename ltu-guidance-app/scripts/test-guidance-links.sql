-- All fixtures are rolled back. Uses existing verified identities without credentials.
begin;
select set_config('qa.owner',(select u.id::text from auth.users u where u.email_confirmed_at is not null and lower(u.email) not in ('tfcpeter@gmail.com','blythacademy.taiwan@gmail.com','editor.jsti.ltu@gmail.com') and not exists(select 1 from public.ltu_preview_teacher_profiles p where p.user_id=u.id) and not exists(select 1 from public.guidance_teachers t where t.user_id=u.id) order by u.created_at limit 1),true);
select set_config('qa.admin',(select id::text from auth.users where email='tfcpeter@gmail.com' and email_confirmed_at is not null),true);
select set_config('qa.teacher',(select user_id::text from public.ltu_preview_teacher_profiles where status='approved' order by user_id limit 1),true);
select set_config('qa.other',(select user_id::text from public.ltu_preview_teacher_profiles where status='approved' order by user_id desc limit 1),true);
insert into public.guidance_students(id,data) values('qa-link-rollback-20261201','{"id":"qa-link-rollback-20261201","name":"Rollback fixture"}');
insert into public.ltu_student_preview_accounts(user_id,data) values(current_setting('qa.owner')::uuid,jsonb_build_object('id',current_setting('qa.owner'),'name','Rollback fixture')) on conflict(user_id) do nothing;
set local role authenticated;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('qa.admin'),'email','tfcpeter@gmail.com','role','authenticated')::text,true);
insert into public.guidance_student_account_links(guidance_id,student_id) values('qa-link-rollback-20261201',current_setting('qa.owner')::uuid);
insert into public.ltu_preview_bindings(student_id,teacher_id,created_by) values(current_setting('qa.owner')::uuid,current_setting('qa.teacher')::uuid,current_setting('qa.admin')::uuid);
do $$begin
 if (select count(*) from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201')<>1 then raise exception 'admin cannot read link';end if;
 begin insert into public.guidance_student_account_links(guidance_id,student_id) values('qa-link-rollback-20261201',current_setting('qa.owner')::uuid);raise exception 'duplicate link accepted';exception when unique_violation then null;end;
end$$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('qa.owner'),'email','student-fixture@example.invalid','role','authenticated')::text,true);
do $$begin
 if exists(select 1 from public.guidance_student_account_links) then raise exception 'student can see teacher record link';end if;
 if exists(select 1 from public.guidance_students where id='qa-link-rollback-20261201') then raise exception 'student can read legacy teacher record';end if;
 begin insert into public.guidance_student_account_links(guidance_id,student_id) values('qa-link-rollback-20261201',current_setting('qa.owner')::uuid);raise exception 'student can link own record';exception when insufficient_privilege then null;end;
 delete from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201';
end$$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('qa.teacher'),'email','assigned-teacher@example.invalid','role','authenticated')::text,true);
do $$begin
 if (select count(*) from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201')<>1 then raise exception 'assigned teacher cannot read link';end if;
 if (select count(*) from public.ltu_student_preview_accounts where user_id=current_setting('qa.owner')::uuid)<>1 then raise exception 'assigned teacher cannot read shared workspace';end if;
 delete from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201';
 if not exists(select 1 from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201') then raise exception 'teacher can unlink';end if;
end$$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('qa.other'),'email','unassigned-teacher@example.invalid','role','authenticated')::text,true);
do $$begin
 if exists(select 1 from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201') then raise exception 'unassigned teacher can read link';end if;
 if exists(select 1 from public.ltu_student_preview_accounts where user_id=current_setting('qa.owner')::uuid) then raise exception 'unassigned teacher can read workspace';end if;
end$$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('qa.admin'),'email','tfcpeter@gmail.com','role','authenticated')::text,true);
delete from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201';
do $$begin
 if exists(select 1 from public.guidance_student_account_links where guidance_id='qa-link-rollback-20261201') then raise exception 'admin unlink failed';end if;
 if not exists(select 1 from public.ltu_student_preview_accounts where user_id=current_setting('qa.owner')::uuid) then raise exception 'unlink deleted student data';end if;
end$$;
rollback;
select 'PASS: admin linking/unlinking, uniqueness, student denied, assigned teacher allowed, unassigned teacher denied; fixtures rolled back' as result;
