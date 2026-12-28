
create or replace function public.assign_eventhub_role(
  p_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old_role text;
  v_actor_email text := auth.jwt() ->> 'email';
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if not exists (
    select 1
    from public.eventhub_staff
    where user_id = v_actor
      and role = 'admin'
  ) then
    raise exception 'NOT_AUTHORIZED';
  end if;

  if p_user_id is null
     or p_role is null
     or p_role not in ('student', 'organizer', 'volunteer', 'admin') then
    raise exception 'INVALID_ROLE';
  end if;

  if p_user_id = v_actor then
    raise exception 'CANNOT_CHANGE_OWN_ROLE';
  end if;

  if not exists (
    select 1
    from auth.users
    where id = p_user_id
  ) then
    raise exception 'USER_NOT_FOUND';
  end if;

  perform pg_advisory_xact_lock(72819462);

  select role
  into v_old_role
  from public.eventhub_staff
  where user_id = p_user_id;

  if v_old_role is not distinct from p_role
     or (v_old_role is null and p_role = 'student') then
    return;
  end if;

  if v_old_role = 'admin' and p_role <> 'admin' then
    if (
      select count(*)
      from public.eventhub_staff
      where role = 'admin'
    ) <= 1 then
      raise exception 'LAST_ADMIN';
    end if;
  end if;

  if p_role = 'student' then
    delete from public.eventhub_staff
    where user_id = p_user_id;
  else
    insert into public.eventhub_staff (user_id, role)
    values (p_user_id, p_role)
    on conflict (user_id)
    do update set role = excluded.role;
  end if;

  insert into public.audit_logs (
    actor_id,
    actor_email,
    action,
    target_type,
    target_id,
    details
  )
  values (
    v_actor,
    v_actor_email,
    'user_role_updated',
    'user_role',
    p_user_id,
    jsonb_build_object(
      'old_role', coalesce(v_old_role, 'student'),
      'new_role', p_role
    )
  );
end;
$$;

revoke all on function public.assign_eventhub_role(uuid, text)
from public;

revoke all on function public.assign_eventhub_role(uuid, text)
from anon;

grant execute on function public.assign_eventhub_role(uuid, text)
to authenticated;
