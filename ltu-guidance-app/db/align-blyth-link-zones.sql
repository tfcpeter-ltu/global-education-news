create or replace function public.manage_blyth_guidance(action text,source_ids text[] default '{}',guidance_ids text[] default '{}',target_guidance text default null,identity_confirmed boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.guidance_blyth_roster;gid text;target_zone text;sid text;changed integer=0;legacy jsonb;
begin
 if auth.uid() is null or not ltu_preview_private.is_admin() or not identity_confirmed then raise insufficient_privilege;end if;
 if cardinality(source_ids)>250 or cardinality(guidance_ids)>250 or action not in('link','prepare','candidate') then raise exception 'Invalid management request';end if;
 if action='link' then
  if cardinality(source_ids)<>1 or target_guidance is null then raise exception 'Choose exactly one student';end if;
  select * into strict r from public.guidance_blyth_roster where source_id=source_ids[1] for update;
  if r.guidance_id is not null then raise exception 'Student already linked';end if;
  select data into strict legacy from public.guidance_students where id=target_guidance for update;
  target_zone=case when legacy->>'admissionsZone'='candidate' then 'candidate' when legacy->>'admissionsZone' in ('preparing','graduated') then 'preparing' when coalesce(legacy->>'cohort','') ~ '^(高三([（(]諮詢表自填[）)])?|已畢業|高中畢業|畢業)$' then 'preparing' else 'candidate' end;
  update public.guidance_blyth_roster set guidance_id=target_guidance,zone=target_zone,updated_at=now() where source_id=r.source_id;
  return jsonb_build_object('ok',true,'linked',true);
 end if;
 target_zone=case when action='prepare' then 'preparing' else 'candidate' end;
 foreach sid in array source_ids loop
  select * into strict r from public.guidance_blyth_roster where source_id=sid for update;
  gid=r.guidance_id;
  if gid is null and target_zone='preparing' then
   gid='blyth-'||encode(extensions.digest(sid,'sha256'),'hex');
   insert into public.guidance_students(id,data) values(gid,jsonb_build_object('id',gid,'name',coalesce(nullif(r.profile->>'name',''),r.profile->>'nameEn',sid),'nickname',coalesce(r.profile->>'nameEn',''),'school',coalesce(r.profile->>'school',''),'cohort',coalesce(r.profile->>'grade',''),'countries','[]'::jsonb,'major','','qualification','OSSD','applications','[]'::jsonb,'notes','[]'::jsonb,'raw','[]'::jsonb,'review','入學年度與申請意向請核對','entryYear','','admissionsZone','preparing'));
  end if;
  update public.guidance_blyth_roster set guidance_id=gid,zone=target_zone,updated_at=now() where source_id=sid;
  if gid is not null then update public.guidance_students set data=jsonb_set(data,'{admissionsZone}',to_jsonb(target_zone)),version=version+1,updated_at=now() where id=gid;end if;
  changed=changed+1;
 end loop;
 foreach gid in array guidance_ids loop
  update public.guidance_students set data=jsonb_set(data,'{admissionsZone}',to_jsonb(target_zone)),version=version+1,updated_at=now() where id=gid;
  if not found then raise exception 'Student not found';end if;
  update public.guidance_blyth_roster set zone=target_zone,updated_at=now() where guidance_id=gid;
  changed=changed+1;
 end loop;
 return jsonb_build_object('ok',true,'changed',changed);
end$$;
revoke all on function public.manage_blyth_guidance(text,text[],text[],text,boolean) from public,anon;
grant execute on function public.manage_blyth_guidance(text,text[],text[],text,boolean) to authenticated;

