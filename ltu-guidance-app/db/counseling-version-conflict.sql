create or replace function ltu_preview_private.feedback_snapshot() returns trigger language plpgsql security invoker set search_path='' as $$
 declare work jsonb;ver integer;item jsonb;
 begin
 if not ltu_preview_private.is_teacher() or not ltu_preview_private.can_counsel(new.student_id) then raise insufficient_privilege;end if;
 select data,version into work,ver from public.ltu_student_preview_accounts where user_id=new.student_id;
 if ver is null or new.student_version<>ver then raise exception 'Student version changed' using errcode='PT409';end if;
 if new.target_kind='experience' then
 select e into item from jsonb_array_elements(coalesce(work->'experiences','[]')) e where e->>'id'=new.target_id;
 new.target_snapshot=concat_ws(E'\n',item->>'context',item->>'actions',item->>'outcome',item->>'reflection');
 else select e into item from jsonb_array_elements(coalesce(work->'writingTasks','[]')) e where e->>'id'=new.target_id;new.target_snapshot=coalesce(item->>'draft','');end if;
 if item is null then raise exception 'Target missing' using errcode='23514';end if;
 if new.quote<>'' and position(new.quote in new.target_snapshot)=0 then raise exception 'Quote missing' using errcode='23514';end if;
 new.target_title=coalesce(item->>'title','未命名項目');new.teacher_id=auth.uid();select name into new.teacher_name from public.ltu_preview_teacher_profiles where user_id=auth.uid();
 return new;
 end;$$;
