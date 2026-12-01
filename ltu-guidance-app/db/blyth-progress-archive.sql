create schema ltu_progress_private;
revoke all on schema ltu_progress_private from public,anon,authenticated;
create table ltu_progress_private.bridge_keys(id text primary key,secret text not null);
revoke all on ltu_progress_private.bridge_keys from public,anon,authenticated;

create table public.guidance_blyth_roster(
 source_id text primary key check(length(source_id) between 1 and 150),
 profile jsonb not null, source_time timestamptz not null,
 snapshot text not null, zone text not null default 'candidate' check(zone in ('candidate','preparing')),
 guidance_id text unique references public.guidance_students(id) on delete restrict,
 updated_at timestamptz not null default now()
);
create table public.guidance_blyth_observations(
 id text primary key,source_id text not null references public.guidance_blyth_roster(source_id),
 course_key text not null,snapshot text not null,source_time timestamptz not null,
 data jsonb not null,recorded_at timestamptz not null default now()
);
create index blyth_course_history on public.guidance_blyth_observations(source_id,course_key,snapshot desc,source_time desc);
create table public.guidance_blyth_receipts(
 event_id text primary key,digest text not null,snapshot text not null,
 student_count integer not null,observation_count integer not null,received_at timestamptz not null default now()
);
create function ltu_progress_private.is_staff() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (ltu_preview_private.is_admin() or exists(select 1 from public.guidance_teachers where user_id=auth.uid() and status='approved'));
$$;
create function ltu_progress_private.can_read(gid text) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (ltu_progress_private.is_staff() or exists(select 1 from public.guidance_student_account_links l where l.guidance_id=gid and (l.student_id=auth.uid() or ltu_preview_private.can_counsel(l.student_id))));
$$;
revoke all on function ltu_progress_private.is_staff(),ltu_progress_private.can_read(text) from public,anon;
grant usage on schema ltu_progress_private to authenticated;
grant execute on function ltu_progress_private.is_staff(),ltu_progress_private.can_read(text) to authenticated;
alter table public.guidance_blyth_roster enable row level security;
alter table public.guidance_blyth_observations enable row level security;
alter table public.guidance_blyth_receipts enable row level security;
revoke all on public.guidance_blyth_roster,public.guidance_blyth_observations,public.guidance_blyth_receipts from public,anon,authenticated;
grant select on public.guidance_blyth_roster,public.guidance_blyth_observations,public.guidance_blyth_receipts to authenticated;
create policy blyth_roster_read on public.guidance_blyth_roster for select to authenticated using(ltu_progress_private.can_read(guidance_id));
create policy blyth_history_read on public.guidance_blyth_observations for select to authenticated using(exists(select 1 from public.guidance_blyth_roster r where r.source_id=guidance_blyth_observations.source_id and ltu_progress_private.can_read(r.guidance_id)));
create policy blyth_receipts_read on public.guidance_blyth_receipts for select to authenticated using(ltu_progress_private.is_staff());

create function ltu_progress_private.ingest(body text,issued_at bigint,signature text) returns jsonb language plpgsql security definer set search_path='' as $$
declare secret text;expected text;payload jsonb;stu jsonb;rec jsonb;hash text;eid text;old_digest text;added integer=0;seen integer=0;
begin
 if body is null or issued_at is null or signature is null or length(body)>8000000 or abs(extract(epoch from now())-issued_at)>300 or signature!~'^[0-9a-f]{64}$' then raise insufficient_privilege;end if;
 select k.secret into secret from ltu_progress_private.bridge_keys k where id='blyth-v1';
 if secret is null then raise insufficient_privilege;end if;
 expected=encode(extensions.hmac(convert_to(issued_at::text||E'\n'||body,'UTF8'),convert_to(secret,'UTF8'),'sha256'),'hex');
 if expected is null or extensions.digest(signature,'sha256')<>extensions.digest(expected,'sha256') then raise insufficient_privilege;end if;
 payload=body::jsonb;eid=payload->>'eventId';hash=encode(extensions.digest(body,'sha256'),'hex');
 if payload->>'source' is distinct from 'blyth-ossd' or payload->>'schema' is distinct from '1' or length(eid) not between 1 and 150 or jsonb_typeof(payload->'students')<>'array' or jsonb_array_length(payload->'students')>250 then raise exception 'Invalid progress envelope';end if;
 select digest into old_digest from public.guidance_blyth_receipts where event_id=eid;
 if found then if old_digest<>hash then raise exception 'Event identifier conflict';end if;return jsonb_build_object('ok',true,'duplicate',true);end if;
 for stu in select value from jsonb_array_elements(payload->'students') loop
  if length(stu->>'id') not between 1 and 150 or jsonb_typeof(stu->'profile')<>'object' or jsonb_typeof(stu->'records')<>'array' or jsonb_array_length(stu->'records')>2000 then raise exception 'Invalid student record';end if;
  insert into public.guidance_blyth_roster(source_id,profile,source_time,snapshot) values(stu->>'id',stu->'profile',(payload->>'createdAt')::timestamptz,payload->>'snapshot')
  on conflict(source_id) do update set profile=excluded.profile,source_time=excluded.source_time,snapshot=excluded.snapshot,updated_at=now() where excluded.source_time>=guidance_blyth_roster.source_time;
  seen=seen+1;
  for rec in select value from jsonb_array_elements(stu->'records') loop
   if length(rec->>'key') not between 1 and 300 or (rec->>'snapshot')!~'^\d{12}$' or (rec->>'score')::numeric not between 0 and 100 or (rec->>'progress')::numeric not between 0 and 100 then raise exception 'Invalid course observation';end if;
   insert into public.guidance_blyth_observations(id,source_id,course_key,snapshot,source_time,data)
   values(encode(extensions.digest((stu->>'id')||E'\n'||rec::text,'sha256'),'hex'),stu->>'id',rec->>'key',rec->>'snapshot',(payload->>'createdAt')::timestamptz,rec) on conflict(id) do nothing;
   if found then added=added+1;end if;
  end loop;
 end loop;
 insert into public.guidance_blyth_receipts(event_id,digest,snapshot,student_count,observation_count) values(eid,hash,payload->>'snapshot',seen,added) on conflict(event_id) do nothing;
 select digest into old_digest from public.guidance_blyth_receipts where event_id=eid;
 if old_digest<>hash then raise exception 'Event identifier conflict';end if;
 return jsonb_build_object('ok',true,'students',seen,'observations',added);
end$$;
revoke all on function ltu_progress_private.ingest(text,bigint,text) from public,anon,authenticated;
-- The public entry point can only ingest a signed envelope; it cannot read data.
create function public.ingest_blyth_progress(body text,issued_at bigint,signature text) returns jsonb language sql security definer set search_path='' as $$select ltu_progress_private.ingest(body,issued_at,signature);$$;
revoke all on function public.ingest_blyth_progress(text,bigint,text) from public;
grant execute on function public.ingest_blyth_progress(text,bigint,text) to anon,authenticated;

create function public.blyth_progress_for_account(account_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare gid text;sid text;
begin
 if auth.uid() is null or not(account_id=auth.uid() or ltu_preview_private.can_counsel(account_id)) then raise insufficient_privilege;end if;
 select l.guidance_id into gid from public.guidance_student_account_links l where l.student_id=account_id;
 select r.source_id into sid from public.guidance_blyth_roster r where r.guidance_id=gid;
 if sid is null then return jsonb_build_object('roster',null,'observations','[]'::jsonb);end if;
 return jsonb_build_object('roster',(select to_jsonb(r) from public.guidance_blyth_roster r where r.source_id=sid),'observations',(select coalesce(jsonb_agg(to_jsonb(o) order by snapshot,source_time),'[]') from public.guidance_blyth_observations o where o.source_id=sid));
end$$;
revoke all on function public.blyth_progress_for_account(uuid) from public,anon;
grant execute on function public.blyth_progress_for_account(uuid) to authenticated;

create function public.manage_blyth_guidance(action text,source_ids text[] default '{}',guidance_ids text[] default '{}',target_guidance text default null,identity_confirmed boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.guidance_blyth_roster;gid text;target_zone text;sid text;changed integer=0;legacy jsonb;
begin
 if auth.uid() is null or not ltu_preview_private.is_admin() or not identity_confirmed then raise insufficient_privilege;end if;
 if cardinality(source_ids)>250 or cardinality(guidance_ids)>250 or action not in('link','prepare','candidate') then raise exception 'Invalid management request';end if;
 if action='link' then
  if cardinality(source_ids)<>1 or target_guidance is null then raise exception 'Choose exactly one student';end if;
  select * into strict r from public.guidance_blyth_roster where source_id=source_ids[1] for update;
  if r.guidance_id is not null then raise exception 'Student already linked';end if;
  select data into strict legacy from public.guidance_students where id=target_guidance for update;
  target_zone=coalesce(legacy->>'admissionsZone','preparing');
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
