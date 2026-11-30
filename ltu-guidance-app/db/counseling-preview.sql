-- Preview-only counseling. Existing production guidance_* tables are unchanged.
create schema ltu_preview_private;
revoke all on schema ltu_preview_private from public,anon;
grant usage on schema ltu_preview_private to authenticated;
create table public.ltu_preview_admins(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.ltu_preview_admins enable row level security;
revoke all on public.ltu_preview_admins from public,anon,authenticated;
grant select on public.ltu_preview_admins to authenticated;
create policy preview_admin_self on public.ltu_preview_admins for select to authenticated using(user_id=(select auth.uid()));
create function ltu_preview_private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (lower(coalesce(auth.jwt()->>'email',''))=any(array['blythacademy.taiwan@gmail.com','tfcpeter@gmail.com','editor.jsti.ltu@gmail.com']) or exists(select 1 from public.ltu_preview_admins where user_id=auth.uid()));
$$;
revoke all on function ltu_preview_private.is_admin() from public,anon;
grant execute on function ltu_preview_private.is_admin() to authenticated;
create table public.ltu_preview_teacher_profiles(
 user_id uuid primary key references auth.users(id) on delete cascade,
 name text not null check(length(name) between 1 and 100), email text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid references auth.users(id)
);
create table public.ltu_preview_bindings(
 student_id uuid references public.ltu_student_preview_accounts(user_id),teacher_id uuid references public.ltu_preview_teacher_profiles(user_id),
 active boolean not null default true,created_by uuid not null references auth.users(id),created_at timestamptz not null default now(),
 updated_by uuid references auth.users(id),updated_at timestamptz not null default now(),primary key(student_id,teacher_id),check(student_id<>teacher_id)
);
create index preview_bindings_teacher on public.ltu_preview_bindings(teacher_id,student_id) where active;
create function ltu_preview_private.is_teacher() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.ltu_preview_teacher_profiles where user_id=auth.uid() and status='approved');
$$;
create function ltu_preview_private.can_counsel(student uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (ltu_preview_private.is_admin() or (ltu_preview_private.is_teacher() and exists(select 1 from public.ltu_preview_bindings where student_id=student and teacher_id=auth.uid() and active)));
$$;
revoke all on function ltu_preview_private.is_teacher(),ltu_preview_private.can_counsel(uuid) from public,anon;
grant execute on function ltu_preview_private.is_teacher(),ltu_preview_private.can_counsel(uuid) to authenticated;
alter table public.ltu_preview_teacher_profiles enable row level security;
alter table public.ltu_preview_bindings enable row level security;
revoke all on public.ltu_preview_teacher_profiles,public.ltu_preview_bindings from public,anon,authenticated;
grant select on public.ltu_preview_teacher_profiles,public.ltu_preview_bindings to authenticated;
grant insert(user_id,name,email) on public.ltu_preview_teacher_profiles to authenticated;
grant update(status) on public.ltu_preview_teacher_profiles to authenticated;
grant insert(student_id,teacher_id,created_by),update(active) on public.ltu_preview_bindings to authenticated;
create policy teacher_profile_read on public.ltu_preview_teacher_profiles for select to authenticated using(user_id=(select auth.uid()) or ltu_preview_private.is_admin() or exists(select 1 from public.ltu_preview_bindings b where b.teacher_id=user_id and b.student_id=(select auth.uid()) and b.active));
create policy teacher_profile_request on public.ltu_preview_teacher_profiles for insert to authenticated with check(user_id=(select auth.uid()) and email=(select auth.jwt()->>'email') and status='pending' and reviewed_at is null and reviewed_by is null);
create policy teacher_profile_review on public.ltu_preview_teacher_profiles for update to authenticated using(ltu_preview_private.is_admin()) with check(ltu_preview_private.is_admin());
create policy bindings_read on public.ltu_preview_bindings for select to authenticated using(ltu_preview_private.is_admin() or student_id=(select auth.uid()) or teacher_id=(select auth.uid()));
create policy bindings_add on public.ltu_preview_bindings for insert to authenticated with check(ltu_preview_private.is_admin() and created_by=(select auth.uid()) and exists(select 1 from public.ltu_preview_teacher_profiles t where t.user_id=teacher_id and t.status='approved'));
create policy bindings_update on public.ltu_preview_bindings for update to authenticated using(ltu_preview_private.is_admin()) with check(ltu_preview_private.is_admin() and (not active or exists(select 1 from public.ltu_preview_teacher_profiles t where t.user_id=teacher_id and t.status='approved')));
create function ltu_preview_private.review_stamp() returns trigger language plpgsql security invoker set search_path='' as $$begin new.reviewed_at=now();new.reviewed_by=auth.uid();return new;end;$$;
create function ltu_preview_private.binding_stamp() returns trigger language plpgsql security invoker set search_path='' as $$begin new.updated_at=now();new.updated_by=auth.uid();return new;end;$$;
revoke all on function ltu_preview_private.review_stamp(),ltu_preview_private.binding_stamp() from public,anon,authenticated;
create trigger preview_review_stamp before update on public.ltu_preview_teacher_profiles for each row execute function ltu_preview_private.review_stamp();
create trigger preview_binding_stamp before update on public.ltu_preview_bindings for each row execute function ltu_preview_private.binding_stamp();
create policy assigned_counselor_read on public.ltu_student_preview_accounts for select to authenticated using(ltu_preview_private.can_counsel(user_id));
create table public.ltu_preview_feedback(
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.ltu_student_preview_accounts(user_id),
 teacher_id uuid not null references public.ltu_preview_teacher_profiles(user_id),teacher_name text not null,
 target_kind text not null check(target_kind in ('experience','writing')),target_id text not null check(length(target_id) between 1 and 100),
 target_title text not null,target_snapshot text not null,student_version integer not null,
 quote text not null default '' check(length(quote)<=1500),body text not null check(length(trim(body)) between 1 and 4000),created_at timestamptz not null default now()
);
create index preview_feedback_student on public.ltu_preview_feedback(student_id,created_at);
create table public.ltu_preview_feedback_replies(
 id uuid primary key default gen_random_uuid(),feedback_id uuid not null references public.ltu_preview_feedback(id),
 student_id uuid not null references public.ltu_student_preview_accounts(user_id),body text not null check(length(trim(body)) between 1 and 4000),created_at timestamptz not null default now()
);
create index preview_replies_feedback on public.ltu_preview_feedback_replies(feedback_id);
create index preview_replies_student on public.ltu_preview_feedback_replies(student_id,created_at);
alter table public.ltu_preview_feedback enable row level security;
alter table public.ltu_preview_feedback_replies enable row level security;
revoke all on public.ltu_preview_feedback,public.ltu_preview_feedback_replies from public,anon,authenticated;
grant select on public.ltu_preview_feedback,public.ltu_preview_feedback_replies to authenticated;
grant insert(student_id,target_kind,target_id,student_version,quote,body) on public.ltu_preview_feedback to authenticated;
grant insert(feedback_id,body) on public.ltu_preview_feedback_replies to authenticated;
create policy feedback_read on public.ltu_preview_feedback for select to authenticated using(student_id=(select auth.uid()) or ltu_preview_private.can_counsel(student_id));
create policy feedback_add on public.ltu_preview_feedback for insert to authenticated with check(teacher_id=(select auth.uid()) and ltu_preview_private.is_teacher() and ltu_preview_private.can_counsel(student_id));
create policy replies_read on public.ltu_preview_feedback_replies for select to authenticated using(student_id=(select auth.uid()) or ltu_preview_private.can_counsel(student_id));
create policy replies_add on public.ltu_preview_feedback_replies for insert to authenticated with check(student_id=(select auth.uid()));
create function ltu_preview_private.feedback_snapshot() returns trigger language plpgsql security invoker set search_path='' as $$
 declare work jsonb;ver integer;item jsonb;
 begin
 if not ltu_preview_private.is_teacher() or not ltu_preview_private.can_counsel(new.student_id) then raise insufficient_privilege;end if;
 select data,version into work,ver from public.ltu_student_preview_accounts where user_id=new.student_id;
 if ver is null or new.student_version<>ver then raise exception 'Student version changed' using errcode='40001';end if;
 if new.target_kind='experience' then
 select e into item from jsonb_array_elements(coalesce(work->'experiences','[]')) e where e->>'id'=new.target_id;
 new.target_snapshot=concat_ws(E'\n',item->>'context',item->>'actions',item->>'outcome',item->>'reflection');
 else select e into item from jsonb_array_elements(coalesce(work->'writingTasks','[]')) e where e->>'id'=new.target_id;new.target_snapshot=coalesce(item->>'draft','');end if;
 if item is null then raise exception 'Target missing' using errcode='23514';end if;
 if new.quote<>'' and position(new.quote in new.target_snapshot)=0 then raise exception 'Quote missing' using errcode='23514';end if;
 new.target_title=coalesce(item->>'title','未命名項目');new.teacher_id=auth.uid();select name into new.teacher_name from public.ltu_preview_teacher_profiles where user_id=auth.uid();
 return new;
 end;$$;
create function ltu_preview_private.reply_owner() returns trigger language plpgsql security invoker set search_path='' as $$
 begin select student_id into new.student_id from public.ltu_preview_feedback where id=new.feedback_id and student_id=auth.uid();
 if new.student_id is null then raise insufficient_privilege;end if;return new;end;$$;
revoke all on function ltu_preview_private.feedback_snapshot(),ltu_preview_private.reply_owner() from public,anon,authenticated;
create trigger preview_feedback_snapshot before insert on public.ltu_preview_feedback for each row execute function ltu_preview_private.feedback_snapshot();
create trigger preview_reply_owner before insert on public.ltu_preview_feedback_replies for each row execute function ltu_preview_private.reply_owner();
