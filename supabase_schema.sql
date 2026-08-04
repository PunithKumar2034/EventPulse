-- PS-3 : Event Participation Tracking Application Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- PROFILES TABLE
CREATE TABLE IF NOT EXISTS profiles (
  id            uuid PRIMARY KEY, -- (= auth.users.id)
  full_name     text,
  usn           text unique,
  email         text,
  phone         text,
  dept          text default 'CSE',
  role          text check (role in ('admin','user')) default 'user',
  created_at    timestamptz default now()
);

-- EVENTS TABLE
CREATE TABLE IF NOT EXISTS events (
  id              uuid PRIMARY KEY default uuid_generate_v4(),
  title           text,
  description     text,
  venue           text,
  event_type      text check (event_type in ('scheduled','competition')),
  start_time      timestamptz,
  end_time        timestamptz,
  is_team_event   boolean default false,
  max_team_size   int default 1,
  is_paid         boolean default false,
  registration_fee numeric default 0,
  points_map      jsonb,
  created_by      uuid REFERENCES profiles(id),
  created_at      timestamptz default now()
);

-- REGISTRATIONS TABLE
CREATE TABLE IF NOT EXISTS registrations (
  id              uuid PRIMARY KEY default uuid_generate_v4(),
  event_id        uuid REFERENCES events(id),
  user_id         uuid REFERENCES profiles(id),
  team_name       text,
  amount_paid     numeric default 0,
  payment_status  text default 'free',
  payment_method  text default 'Free',
  checkin_token   uuid default uuid_generate_v4() unique,
  checked_in      boolean default false,
  checked_in_at   timestamptz,
  created_at      timestamptz default now(),
  unique(event_id, user_id)
);

-- TEAM MEMBERS TABLE
CREATE TABLE IF NOT EXISTS team_members (
  id                uuid PRIMARY KEY default uuid_generate_v4(),
  registration_id   uuid REFERENCES registrations(id),
  name              text,
  usn               text,
  phone             text
);

-- RESULTS TABLE
CREATE TABLE IF NOT EXISTS results (
  id                uuid PRIMARY KEY default uuid_generate_v4(),
  event_id          uuid REFERENCES events(id),
  registration_id   uuid REFERENCES registrations(id),
  position          int,
  points_awarded    int default 0,
  is_winner         boolean default false,
  announced_at      timestamptz default now(),
  unique(event_id, registration_id)
);

-- NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS notifications (
  id                uuid PRIMARY KEY default uuid_generate_v4(),
  registration_id   uuid REFERENCES registrations(id),
  user_id           uuid REFERENCES profiles(id),
  type              text check (type in ('reminder','result','general','registration','event_created')),
  message           text,
  scheduled_at      timestamptz,
  sent              boolean default true,
  read              boolean default false,
  sent_at           timestamptz default now(),
  created_at        timestamptz default now()
);

-- VIEWS
CREATE OR REPLACE VIEW leaderboard_overall AS
SELECT COALESCE(r.team_name, p.full_name) AS participant, SUM(res.points_awarded) AS total_points
FROM results res
JOIN registrations r ON res.registration_id = r.id
JOIN profiles p ON r.user_id = p.id
GROUP BY participant
ORDER BY total_points DESC;

-- AUTOMATIC PROFILE CREATION TRIGGER FOR AUTH USERS
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, usn, role, dept)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'usn', concat('USN_', substring(new.id::text from 1 for 8))),
    'user',
    'CSE'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Note: Seed 1-2 admin rows directly in Supabase SQL editor:
-- update profiles set role='admin' where email = 'admin@example.com';

