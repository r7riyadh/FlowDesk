-- 1. SEED CONFIG TEAMS
INSERT INTO public.teams (name, tier) VALUES
  ('IT Support (L1)', 'L1'),
  ('Asset & Warranty (L2)', 'L2'),
  ('Identity & Access (L2)', 'L2'),
  ('Security (L2)', 'L2'),
  ('IT Leadership', 'L2'),
  ('Engineering', null),
  ('Product', null),
  ('Marketing', null),
  ('Sales', null),
  ('Finance', null),
  ('Human Resources', null)
ON CONFLICT (name) DO NOTHING;

-- 2. SEED CONFIG SLA POLICIES
INSERT INTO public.sla_policies (priority, response_minutes, resolve_minutes) VALUES
  ('low', 480, 2880),
  ('medium', 240, 1440),
  ('high', 60, 240),
  ('critical', 15, 60)
ON CONFLICT (priority) DO UPDATE
  SET response_minutes = EXCLUDED.response_minutes, 
      resolve_minutes = EXCLUDED.resolve_minutes;
