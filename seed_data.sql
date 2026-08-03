-- Demo Data Seed Script for EventPulse

-- 1. Create a dummy admin profile (if it doesn't exist)
-- NOTE: In a real Supabase instance, this should match an auth.users ID. 
-- Since we don't have a strict FK to auth.users in our public schema, we can insert one for demo.
INSERT INTO profiles (id, full_name, usn, email, phone, dept, role)
VALUES 
('11111111-1111-1111-1111-111111111111', 'Admin User', 'ADMIN01', 'admin@eventpulse.com', '9999999999', 'CSE', 'admin'),
('22222222-2222-2222-2222-222222222222', 'Alice Smith', '1DS20CS001', 'alice@student.com', '9876543210', 'ISE', 'user'),
('33333333-3333-3333-3333-333333333333', 'Bob Jones', '1DS20CS002', 'bob@student.com', '9876543211', 'ECE', 'user'),
('44444444-4444-4444-4444-444444444444', 'Charlie Brown', '1DS20CS003', 'charlie@student.com', '9876543212', 'MECH', 'user')
ON CONFLICT (id) DO NOTHING;

-- 2. Create Events
INSERT INTO events (id, title, description, venue, event_type, start_time, end_time, is_team_event, max_team_size, points_map, created_by)
VALUES 
('aaaa1111-aaaa-1111-aaaa-111111111111', 'Tech Symposium 2026', 'Annual CSE Technical Symposium featuring keynote speakers and paper presentations.', 'Main Auditorium', 'scheduled', now() + interval '2 days', now() + interval '2 days' + interval '4 hours', false, 1, '{"participation": 10}', '11111111-1111-1111-1111-111111111111'),
('bbbb2222-bbbb-2222-bbbb-222222222222', 'Hackathon: Code Red', '24-hour hackathon focused on building solutions for social impact.', 'Lab Block 3', 'competition', now() + interval '5 days', now() + interval '6 days', true, 4, '{"1": 100, "2": 70, "3": 50, "participation": 20}', '11111111-1111-1111-1111-111111111111'),
('cccc3333-cccc-3333-cccc-333333333333', 'Cultural Fest: Rangoli', 'Inter-departmental Rangoli competition.', 'Quadrangle', 'competition', now() - interval '1 day', now() - interval '1 day' + interval '3 hours', false, 1, '{"1": 50, "2": 30, "3": 15, "participation": 5}', '11111111-1111-1111-1111-111111111111')
ON CONFLICT (id) DO NOTHING;

-- 3. Create Registrations
INSERT INTO registrations (id, event_id, user_id, team_name, checked_in, checked_in_at)
VALUES 
('dddd4444-dddd-4444-dddd-444444444444', 'aaaa1111-aaaa-1111-aaaa-111111111111', '22222222-2222-2222-2222-222222222222', null, true, now() - interval '2 hours'),
('eeee5555-eeee-5555-eeee-555555555555', 'aaaa1111-aaaa-1111-aaaa-111111111111', '33333333-3333-3333-3333-333333333333', null, false, null),
('ffff6666-ffff-6666-ffff-666666666666', 'bbbb2222-bbbb-2222-bbbb-222222222222', '22222222-2222-2222-2222-222222222222', 'Code Wizards', false, null),
('addd7777-addd-7777-addd-777777777777', 'cccc3333-cccc-3333-cccc-333333333333', '44444444-4444-4444-4444-444444444444', null, true, now() - interval '1 day')
ON CONFLICT (id) DO NOTHING;

-- 4. Enter Results for the completed Cultural Fest event
INSERT INTO results (id, event_id, registration_id, position, points_awarded, is_winner)
VALUES
('bddd8888-bddd-8888-bddd-888888888888', 'cccc3333-cccc-3333-cccc-333333333333', 'addd7777-addd-7777-addd-777777777777', 1, 50, true)
ON CONFLICT (id) DO NOTHING;
