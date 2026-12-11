-- Applied to the existing site database. Public callers can submit only.
create schema btp_notes_internal;
revoke all on schema btp_notes_internal from public;
grant usage on schema btp_notes_internal to anon, authenticated;

create table public.btp_fan_notes (
  id uuid primary key,
  received_at timestamptz not null default now(),
  topic text not null check (topic in (
    'Sikeston', 'Midnight Rider', 'Feelin’ Alive on I-55', 'Thunder Roll Over Me',
    'Rain Ain’t Runnin’ Us Off', 'Rodeo All Night Long', 'Skinny Dippin’ in Missouri',
    'Tick Tick Boom', 'Flesh and Bone', 'BTP Boot Scootin’', 'Mighty Muddy Mississippi',
    'Run Black Bird', 'Three-Quarters Green'
  )),
  visitor_name text not null check (char_length(visitor_name) between 1 and 80),
  comment_text text not null check (char_length(comment_text) between 1 and 1600)
);
create index btp_fan_notes_received_idx on public.btp_fan_notes (received_at desc);
alter table public.btp_fan_notes enable row level security;
revoke all on table public.btp_fan_notes from public, anon, authenticated, service_role;

create function btp_notes_internal.submit(note_id uuid, note_topic text, sender text, message text, company text)
returns text
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_name text;
  v_note text;
  v_now timestamptz := clock_timestamp();
  last_minute integer;
  last_day integer;
  same_name integer;
  v_topic text;
begin
  if note_id is null or sender is null or message is null or company is distinct from ''
     or octet_length(sender) > 320 or octet_length(message) > 6400 then
    return 'invalid';
  end if;

  v_name := btrim(regexp_replace(sender, '[[:space:]]+', ' ', 'g'));
  v_note := regexp_replace(message, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  v_topic := case note_topic
    when 'sikeston' then 'Sikeston'
    when 'midnight-rider' then 'Midnight Rider'
    when 'feelin-alive-on-i-55' then 'Feelin’ Alive on I-55'
    when 'thunder-roll-over-me' then 'Thunder Roll Over Me'
    when 'rain-aint-runnin-us-off' then 'Rain Ain’t Runnin’ Us Off'
    when 'rodeo-all-night-long' then 'Rodeo All Night Long'
    when 'skinny-dippin-in-missouri' then 'Skinny Dippin’ in Missouri'
    when 'tick-tick-boom' then 'Tick Tick Boom'
    when 'flesh-and-bone' then 'Flesh and Bone'
    when 'btp-boot-scootin' then 'BTP Boot Scootin’'
    when 'mighty-muddy-mississippi' then 'Mighty Muddy Mississippi'
    when 'run-black-bird' then 'Run Black Bird'
    when 'three-quarters-green' then 'Three-Quarters Green'
    else null end;
  if char_length(v_name) not between 1 and 80 or char_length(v_note) not between 1 and 1600 or v_topic is null then
    return 'invalid';
  end if;

  -- Serialize the bounded count and insert. Do not persist IPs or other device identifiers.
  perform pg_advisory_xact_lock(2088639310, 781432881);
  if exists (select 1 from public.btp_fan_notes n where n.id = note_id) then
    return 'received';
  end if;
  select count(*) filter (where n.received_at >= v_now - interval '1 minute'),
         count(*),
         count(*) filter (where n.received_at >= v_now - interval '10 minutes' and lower(n.visitor_name) = lower(v_name))
    into last_minute, last_day, same_name
    from public.btp_fan_notes n
    where n.received_at >= v_now - interval '24 hours';
  if last_minute >= 35 or last_day >= 300 or same_name >= 5 then
    return 'slow_down';
  end if;
  insert into public.btp_fan_notes (id, received_at, topic, visitor_name, comment_text)
    values (note_id, v_now, v_topic, v_name, v_note);
  return 'received';
end
$fn$;
revoke all on function btp_notes_internal.submit(uuid, text, text, text, text) from public, anon, authenticated, service_role;
grant execute on function btp_notes_internal.submit(uuid, text, text, text, text) to anon, authenticated;

create function public.btp_submit_fan_note(note_id uuid, note_topic text, sender text, message text, company text)
returns text
language sql
security invoker
set search_path = ''
as $fn$ select btp_notes_internal.submit(note_id, note_topic, sender, message, company) $fn$;
revoke all on function public.btp_submit_fan_note(uuid, text, text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.btp_submit_fan_note(uuid, text, text, text, text) to anon, authenticated;
