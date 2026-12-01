-- All synthetic progress, permissions and candidate changes are rolled back.
begin;
insert into ltu_progress_private.bridge_keys(id,secret) values('blyth-v1','synthetic-test-key') on conflict(id) do update set secret=excluded.secret;
do $$declare p jsonb;b text;t bigint=floor(extract(epoch from now()));sig text;r jsonb;begin
 p=jsonb_build_object('schema',1,'source','blyth-ossd','eventId','qa-bridge-event-1','createdAt','2026-12-01T01:00:00Z','snapshot','202612010900','students',jsonb_build_array(jsonb_build_object('id','qa-bridge-student','profile',jsonb_build_object('name','Synthetic student','grade','高一'),'records',jsonb_build_array(jsonb_build_object('key','DEMO1','title','DEMO1','code','DEMO1','snapshot','202611010900','score',87,'progress',50,'status','unconfirmed','present',true,'assessments',jsonb_build_array(jsonb_build_object('title','Task','score',87)))))));
 b=p::text;sig=encode(extensions.hmac(convert_to(t::text||E'\n'||b,'UTF8'),convert_to('synthetic-test-key','UTF8'),'sha256'),'hex');
 begin perform public.ingest_blyth_progress(b,null,repeat('0',64));raise exception 'null time accepted';exception when insufficient_privilege then null;end;
 begin perform public.ingest_blyth_progress(b,t,repeat('0',64));raise exception 'bad signature accepted';exception when insufficient_privilege then null;end;
 r=public.ingest_blyth_progress(b,t,sig);if not(r->>'ok')::boolean then raise exception 'valid signature rejected';end if;
 r=public.ingest_blyth_progress(b,t,sig);if not(r->>'duplicate')::boolean then raise exception 'replay is not idempotent';end if;
 if(select count(*) from public.guidance_blyth_observations where source_id='qa-bridge-student')<>1 then raise exception 'duplicate observations';end if;
 p=jsonb_set(jsonb_set(jsonb_set(p,'{eventId}','"qa-bridge-event-2"'),'{createdAt}','"2026-12-01T02:00:00Z"'),'{students,0,records}','[]');b=p::text;
 sig=encode(extensions.hmac(convert_to(t::text||E'\n'||b,'UTF8'),convert_to('synthetic-test-key','UTF8'),'sha256'),'hex');perform public.ingest_blyth_progress(b,t,sig);
 if(select count(*) from public.guidance_blyth_observations where source_id='qa-bridge-student')<>1 then raise exception 'missing course deleted history';end if;
 if(select zone from public.guidance_blyth_roster where source_id='qa-bridge-student')<>'candidate' then raise exception 'new student not candidate';end if;
end$$;
select set_config('request.jwt.claims',jsonb_build_object('sub',(select id::text from auth.users where lower(email)='tfcpeter@gmail.com'),'email','tfcpeter@gmail.com','role','authenticated')::text,true);
set local role authenticated;
select public.manage_blyth_guidance('prepare',array['qa-bridge-student'],'{}',null,true);
do $$declare gid text;begin
 select guidance_id into gid from public.guidance_blyth_roster where source_id='qa-bridge-student';
 if gid is null or not exists(select 1 from public.guidance_students where id=gid and data->>'admissionsZone'='preparing') then raise exception 'promotion did not create student record';end if;
 perform public.manage_blyth_guidance('candidate',array['qa-bridge-student'],'{}',null,true);
 if not exists(select 1 from public.guidance_students where id=gid) then raise exception 'moving zones deleted record';end if;
end$$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000111","email":"student@example.invalid","role":"authenticated"}',true);
do $$begin
 if exists(select 1 from public.guidance_blyth_roster where source_id='qa-bridge-student') then raise exception 'unrelated student sees roster';end if;
 if exists(select 1 from public.guidance_blyth_observations where source_id='qa-bridge-student') then raise exception 'unrelated student sees grades';end if;
 begin perform public.manage_blyth_guidance('prepare',array['qa-bridge-student'],'{}',null,true);raise exception 'student can promote';exception when insufficient_privilege then null;end;
 begin perform public.blyth_progress_for_account('00000000-0000-4000-8000-000000000222');raise exception 'student can read other account grades';exception when insufficient_privilege then null;end;
end$$;
rollback;
select 'PASS signed ingest, null/invalid signature rejected, retry idempotency, missing-course retention, candidate promotion/demotion, RLS isolation, student cannot promote; fixtures rolled back' as result;
