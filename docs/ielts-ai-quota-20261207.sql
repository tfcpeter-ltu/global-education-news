-- User authorised an increased free learning allowance, 2026-12-07.
-- Keep prior attempts, owner checks, advisory lock, expiry, and service-only access.
create or replace function public.ielts_reserve_ai_review(p_user_id uuid,p_request_id uuid,p_input_hash text,p_topic text)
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

