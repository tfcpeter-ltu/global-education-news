-- A dedicated, non-exposed schema. No client role can read or call into it.
create schema ielts_private;
revoke all on schema ielts_private from public,anon,authenticated;
grant usage on schema ielts_private to service_role;
create table ielts_private.key_exchange (
  purpose text primary key check(purpose='review'),
  exchange_id uuid not null default gen_random_uuid() unique,
  public_jwk jsonb not null,
  private_secret_id uuid not null,
  encrypted_api_key text,
  created_at timestamptz not null default now()
);
alter table ielts_private.key_exchange enable row level security;
revoke all on ielts_private.key_exchange from public,anon,authenticated,service_role;

-- Elevated access is confined to this private schema and to one fixed Vault entry.
create function ielts_private.init_key_exchange(p_private_jwk text,p_public_jwk jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare row_data ielts_private.key_exchange; secret_id uuid;
begin
  perform pg_advisory_xact_lock(20261207,7332);
  select * into row_data from ielts_private.key_exchange where purpose='review';
  if not found then
    if length(p_private_jwk)>12000 or p_public_jwk->>'kty'<>'RSA' or length(p_public_jwk->>'n')<680 then raise exception 'invalid receiver'; end if;
    secret_id:=vault.create_secret(p_private_jwk,'ielts_review_receiver_20261207','Private receiver for the authorised IELTS API credential; never returned to clients.');
    insert into ielts_private.key_exchange(purpose,public_jwk,private_secret_id) values('review',p_public_jwk,secret_id) returning * into row_data;
  end if;
  return jsonb_build_object('exchange_id',row_data.exchange_id,'public_jwk',row_data.public_jwk);
end $$;
create function ielts_private.read_key_context()
returns jsonb language sql security definer set search_path='' as $$
  select jsonb_build_object('exchange_id',k.exchange_id,'public_jwk',k.public_jwk,'private_jwk',v.decrypted_secret,'encrypted_api_key',k.encrypted_api_key)
  from ielts_private.key_exchange k join vault.decrypted_secrets v on v.id=k.private_secret_id where k.purpose='review';
$$;
revoke all on function ielts_private.init_key_exchange(text,jsonb),ielts_private.read_key_context() from public,anon,authenticated;
grant execute on function ielts_private.init_key_exchange(text,jsonb),ielts_private.read_key_context() to service_role;

-- PostgREST exposes only these invoker wrappers; only the server role can execute.
create function public.ielts_init_key_exchange(p_private_jwk text,p_public_jwk jsonb)
returns jsonb language sql security invoker set search_path='' as $$ select ielts_private.init_key_exchange(p_private_jwk,p_public_jwk); $$;
create function public.ielts_read_key_context()
returns jsonb language sql security invoker set search_path='' as $$ select ielts_private.read_key_context(); $$;
revoke all on function public.ielts_init_key_exchange(text,jsonb),public.ielts_read_key_context() from public,anon,authenticated;
grant execute on function public.ielts_init_key_exchange(text,jsonb),public.ielts_read_key_context() to service_role;
