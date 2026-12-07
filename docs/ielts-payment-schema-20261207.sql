-- Production merchant configuration; checkout remains closed. No existing rows are modified.
create table ielts_private.payment_config(
  slot text primary key check(slot='newebpay_production'),
  receiver_id uuid not null references ielts_private.key_exchange(exchange_id),
  encrypted_config text not null,
  checkout_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table ielts_private.payment_config enable row level security;
revoke all on ielts_private.payment_config from public,anon,authenticated,service_role;
grant select(slot,checkout_enabled) on ielts_private.payment_config to service_role;
create function ielts_private.read_payment_config() returns jsonb
language sql security definer set search_path='' as $$
select jsonb_build_object('encrypted_config',c.encrypted_config,'private_jwk',v.decrypted_secret,'checkout_enabled',c.checkout_enabled)
from ielts_private.payment_config c join ielts_private.key_exchange k on k.exchange_id=c.receiver_id
join vault.decrypted_secrets v on v.id=k.private_secret_id where c.slot='newebpay_production';
$$;
revoke all on function ielts_private.read_payment_config() from public,anon,authenticated;
grant execute on function ielts_private.read_payment_config() to service_role;
create function public.ielts_read_payment_config() returns jsonb language sql security invoker set search_path='' as $$select ielts_private.read_payment_config();$$;
revoke all on function public.ielts_read_payment_config() from public,anon,authenticated;
grant execute on function public.ielts_read_payment_config() to service_role;

create table public.ielts_payment_orders(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id),
 request_id uuid not null,
 merchant_order_no text not null unique,
 merchant_id text not null check(merchant_id='MS3851175934'),
 environment text not null default 'production' check(environment='production'),
 currency text not null default 'TWD' check(currency='TWD'),
 catalog_version text not null default '20261207-v1' check(catalog_version='20261207-v1'),
 plan_months integer not null,
 amount_twd integer not null,
 duration_days integer not null,
 status text not null default 'pending' check(status in ('pending','paid','failed','canceled','expired')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '30 minutes',
 paid_at timestamptz,
 provider_trade_no text,
 notice_hash text,
 unique(user_id,request_id),
 unique(merchant_id,provider_trade_no),
 check((plan_months=1 and amount_twd=3500 and duration_days=30) or (plan_months=2 and amount_twd=6000 and duration_days=60) or (plan_months=3 and amount_twd=8000 and duration_days=90))
);
create index ielts_payment_orders_owner_date on public.ielts_payment_orders(user_id,created_at desc);
create table public.ielts_memberships(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 payment_order_id uuid not null unique references public.ielts_payment_orders(id),
 environment text not null default 'production' check(environment='production'),
 plan_months integer not null check(plan_months in (1,2,3)),
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 status text not null default 'active' check(status in ('active','revoked')),
 check(ends_at>starts_at)
);
create index ielts_memberships_owner_date on public.ielts_memberships(user_id,ends_at desc);
alter table public.ielts_payment_orders enable row level security;
alter table public.ielts_memberships enable row level security;
revoke all on public.ielts_payment_orders,public.ielts_memberships from public,anon,authenticated;
grant select on public.ielts_payment_orders,public.ielts_memberships to authenticated;
grant select,insert,update on public.ielts_payment_orders,public.ielts_memberships to service_role;
create policy payment_orders_owner_read on public.ielts_payment_orders for select to authenticated using((select auth.uid())=user_id);
create policy memberships_owner_read on public.ielts_memberships for select to authenticated using((select auth.uid())=user_id);

create function public.ielts_create_payment_order(p_user_id uuid,p_request_id uuid,p_plan_months integer,p_merchant_id text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare row_data public.ielts_payment_orders; price integer; days integer;
begin
 perform pg_advisory_xact_lock(20261207,7440);
 if not coalesce((select checkout_enabled from ielts_private.payment_config where slot='newebpay_production'),false) then return jsonb_build_object('error','checkout_closed');end if;
 price:=case p_plan_months when 1 then 3500 when 2 then 6000 when 3 then 8000 else null end;
 days:=p_plan_months*30;
 if price is null or p_merchant_id<>'MS3851175934' then return jsonb_build_object('error','invalid_plan');end if;
 select * into row_data from public.ielts_payment_orders where user_id=p_user_id and request_id=p_request_id;
 if found then
  if row_data.plan_months<>p_plan_months or row_data.merchant_id<>p_merchant_id then return jsonb_build_object('error','request_conflict');end if;
  return to_jsonb(row_data);
 end if;
 if (select count(*) from public.ielts_payment_orders where user_id=p_user_id and created_at>=date_trunc('day',now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei')>=20 then return jsonb_build_object('error','order_limit');end if;
 insert into public.ielts_payment_orders(user_id,request_id,merchant_order_no,merchant_id,plan_months,amount_twd,duration_days)
 values(p_user_id,p_request_id,'LTUI'||substr(replace(gen_random_uuid()::text,'-',''),1,22),p_merchant_id,p_plan_months,price,days) returning * into row_data;
 return to_jsonb(row_data);
end $$;

-- Only this transaction, called after gateway signature verification, can grant membership.
create function public.ielts_apply_payment(p_merchant_id text,p_order_no text,p_amount integer,p_status text,p_trade_no text,p_notice_hash text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare ord public.ielts_payment_orders; start_time timestamptz; membership_id uuid;
begin
 select * into ord from public.ielts_payment_orders where merchant_order_no=p_order_no for update;
 if not found or ord.environment<>'production' or ord.merchant_id<>p_merchant_id or ord.amount_twd<>p_amount or ord.catalog_version<>'20261207-v1' then return jsonb_build_object('ok',false,'error','receipt_mismatch');end if;
 if ord.status='paid' then
  if p_status='SUCCESS' and ord.provider_trade_no=p_trade_no then return jsonb_build_object('ok',true,'duplicate',true);end if;
  return jsonb_build_object('ok',false,'error','payment_conflict');
 end if;
 -- A genuine successful payment can arrive after the checkout window. Never discard paid receipts solely because of transport delay.
 if ord.status not in ('pending','failed','expired') then return jsonb_build_object('ok',false,'error','order_closed');end if;
 if p_status<>'SUCCESS' and ord.status<>'pending' then return jsonb_build_object('ok',true,'status',ord.status);end if;
 if p_status<>'SUCCESS' then update public.ielts_payment_orders set status='failed',notice_hash=p_notice_hash where id=ord.id;return jsonb_build_object('ok',true,'status','failed');end if;
 if p_trade_no is null or p_trade_no !~ '^[A-Za-z0-9_]{1,64}$' then return jsonb_build_object('ok',false,'error','invalid_trade_no');end if;
 perform pg_advisory_xact_lock(hashtextextended(ord.user_id::text,7441));
 start_time:=greatest(now(),coalesce((select max(ends_at) from public.ielts_memberships where user_id=ord.user_id and status='active'),now()));
 insert into public.ielts_memberships(user_id,payment_order_id,plan_months,starts_at,ends_at)
 values(ord.user_id,ord.id,ord.plan_months,start_time,start_time+make_interval(days=>ord.duration_days)) returning id into membership_id;
 update public.ielts_payment_orders set status='paid',paid_at=start_time,provider_trade_no=p_trade_no,notice_hash=p_notice_hash where id=ord.id;
 return jsonb_build_object('ok',true,'duplicate',false,'membership_id',membership_id);
end $$;

create function public.ielts_membership_access(p_user_id uuid,p_order_id uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select coalesce((select jsonb_build_object('active',m.status='active' and m.starts_at<=now() and m.ends_at>now() and o.status='paid','environment','production','plan_months',m.plan_months,'starts_at',m.starts_at,'ends_at',m.ends_at,'order_id',o.id)
 from public.ielts_memberships m join public.ielts_payment_orders o on o.id=m.payment_order_id
 where m.user_id=p_user_id and o.user_id=p_user_id and o.id=p_order_id and m.environment='production' and o.environment='production'),jsonb_build_object('active',false,'environment','production'));
$$;
revoke all on function public.ielts_create_payment_order(uuid,uuid,integer,text),public.ielts_apply_payment(text,text,integer,text,text,text),public.ielts_membership_access(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ielts_create_payment_order(uuid,uuid,integer,text),public.ielts_apply_payment(text,text,integer,text,text,text),public.ielts_membership_access(uuid,uuid) to service_role;

create function public.ielts_current_membership(p_user_id uuid) returns jsonb language sql security invoker set search_path='' as $$
select coalesce((select jsonb_build_object('active',true,'environment','production','plan_months',m.plan_months,'starts_at',m.starts_at,'ends_at',m.ends_at) from public.ielts_memberships m join public.ielts_payment_orders o on o.id=m.payment_order_id where m.user_id=p_user_id and o.user_id=p_user_id and m.status='active' and o.status='paid' and m.starts_at<=now() and m.ends_at>now() and m.environment='production' and o.environment='production' order by m.plan_months desc,m.ends_at desc limit 1),jsonb_build_object('active',false,'environment','production'));
$$;
revoke all on function public.ielts_current_membership(uuid) from public,anon,authenticated;
grant execute on function public.ielts_current_membership(uuid) to service_role;
