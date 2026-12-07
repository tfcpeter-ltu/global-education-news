-- Existing Free Student Portal project only. No project or plan provisioning.
create table public.ielts_ai_reviews (
  request_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  input_hash text not null check(length(input_hash)=64),
  topic text not null check(topic in ('education','environment','technology','health','work','cities')),
  state text not null default 'reserved' check(state in ('reserved','completed','failed')),
  result jsonb check(result is null or pg_column_size(result)<=50000)
);
create index ielts_ai_reviews_owner_date on public.ielts_ai_reviews(user_id,created_at desc);
alter table public.ielts_ai_reviews enable row level security;
revoke all on public.ielts_ai_reviews from anon,authenticated;
grant select,delete on public.ielts_ai_reviews to authenticated;
grant all on public.ielts_ai_reviews to service_role;
create policy ielts_read_own_reviews on public.ielts_ai_reviews for select to authenticated using ((select auth.uid())=user_id);
create policy ielts_delete_own_reviews on public.ielts_ai_reviews for delete to authenticated using ((select auth.uid())=user_id and state<>'reserved');

-- Service-only reservation. Security invoker; no elevated public RPC.
create function public.ielts_reserve_ai_review(p_user_id uuid,p_request_id uuid,p_input_hash text,p_topic text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare existing public.ielts_ai_reviews; daily_count integer; total_count integer;
begin
  perform pg_advisory_xact_lock(20261207,7331);
  if now()>='2026-12-30 12:45:00+00'::timestamptz then return jsonb_build_object('allowed',false,'code','free_period_ended'); end if;
  select * into existing from public.ielts_ai_reviews where request_id=p_request_id;
  if found then
    if existing.user_id<>p_user_id or existing.input_hash<>p_input_hash then return jsonb_build_object('allowed',false,'code','request_conflict'); end if;
    if existing.state='completed' then return jsonb_build_object('allowed',false,'code','cached','result',existing.result); end if;
    return jsonb_build_object('allowed',false,'code',case when existing.state='reserved' then 'processing' else 'previous_attempt_failed' end);
  end if;
  -- Count every reservation, including failed attempts, before making a provider call.
  select count(*) into total_count from public.ielts_ai_review_usage;
  if total_count>=1000 then return jsonb_build_object('allowed',false,'code','trial_limit_reached'); end if;
  select count(*) into daily_count from public.ielts_ai_review_usage where user_id=p_user_id and (created_at at time zone 'Asia/Taipei')::date=(now() at time zone 'Asia/Taipei')::date;
  if daily_count>=30 then return jsonb_build_object('allowed',false,'code','daily_limit_reached'); end if;
  insert into public.ielts_ai_review_usage(request_id,user_id) values(p_request_id,p_user_id);
  insert into public.ielts_ai_reviews(request_id,user_id,input_hash,topic) values(p_request_id,p_user_id,p_input_hash,p_topic);
  return jsonb_build_object('allowed',true);
end $$;
revoke all on function public.ielts_reserve_ai_review(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.ielts_reserve_ai_review(uuid,uuid,text,text) to service_role;

-- Separate non-deletable ledger: deleting one's saved review never restores AI quota.
create table public.ielts_ai_review_usage (
  request_id uuid primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
create index ielts_ai_review_usage_owner_date on public.ielts_ai_review_usage(user_id,created_at desc);
alter table public.ielts_ai_review_usage enable row level security;
revoke all on public.ielts_ai_review_usage from public,anon,authenticated;
grant select,insert on public.ielts_ai_review_usage to service_role;
