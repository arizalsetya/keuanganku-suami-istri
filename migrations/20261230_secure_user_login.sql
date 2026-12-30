create or replace function public.login_company(p_email text, p_pin text)
returns table(id uuid, name text, active boolean, role text)
language plpgsql
security definer
set search_path = public
as $$
declare
  account_count integer;
begin
  select count(*) into account_count
  from public.companies;

  if account_count > 2 then
    raise exception 'Hanya maksimal dua akun pengguna';
  end if;

  return query
  select c.id, c.name, c.active, c.role
  from public.companies c
  where lower(c.email) = lower(p_email)
    and c.pin = p_pin
    and c.active = true
  limit 1;
end;
$$;

revoke all on function public.login_company(text, text) from public;
grant execute on function public.login_company(text, text) to anon, authenticated;
