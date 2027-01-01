create or replace function public.list_pending_users()
returns table(id uuid, name text, email text, created_at timestamptz)
language sql stable security definer set search_path to 'public' as $$
  select p.id, p.name, p.email, p.created_at from profiles p
  where p.company_id is null and public.is_admin() and public.my_company_id() is not null
  order by p.created_at desc
$$;
revoke all on function public.list_pending_users() from public, anon;
grant execute on function public.list_pending_users() to authenticated;
