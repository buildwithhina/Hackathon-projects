
-- Add admin role
alter table public.eventhub_staff
drop constraint if exists eventhub_staff_role_check;

alter table public.eventhub_staff
add constraint eventhub_staff_role_check
check (role in ('admin', 'organizer', 'volunteer'));

-- Helper function: allow admins and organizers
create or replace function public.is_admin_or_organizer()
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (
    select 1
    from public.eventhub_staff
    where user_id = (select auth.uid())
      and role in ('admin', 'organizer')
  );
$function$;

-- Remove existing policies before recreating them
drop policy if exists admin_events_read on public.events;
drop policy if exists admin_events_insert on public.events;
drop policy if exists admin_events_update on public.events;
drop policy if exists admin_events_delete on public.events;
drop policy if exists admin_registrations_read on public.registrations;
drop policy if exists admin_members_read on public.team_members;

-- Admins and organizers can read all events
create policy admin_events_read
on public.events
for select
to authenticated
using (
  public.is_admin_or_organizer()
);

-- Admins and organizers can create events
create policy admin_events_insert
on public.events
for insert
to authenticated
with check (
  public.is_admin_or_organizer()
);

-- Admins and organizers can update events
create policy admin_events_update
on public.events
for update
to authenticated
using (
  public.is_admin_or_organizer()
)
with check (
  public.is_admin_or_organizer()
);

-- Admins and organizers can delete events
-- only when no registrations exist
grant delete on public.events to authenticated;

create policy admin_events_delete
on public.events
for delete
to authenticated
using (
  public.is_admin_or_organizer()
  and not exists (
    select 1
    from public.registrations r
    where r.event_id = events.id
  )
);

-- Admins can view all registrations
create policy admin_registrations_read
on public.registrations
for select
to authenticated
using (
  exists (
    select 1
    from public.eventhub_staff
    where user_id = (select auth.uid())
      and role = 'admin'
  )
);

-- Admins can view all team members and attendance
create policy admin_members_read
on public.team_members
for select
to authenticated
using (
  exists (
    select 1
    from public.eventhub_staff
    where user_id = (select auth.uid())
      and role = 'admin'
  )
);
