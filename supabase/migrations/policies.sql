-- 1. ROW LEVEL SECURITY (RLS) ENABLEMENTS
ALTER TABLE public.profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_events  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_policies   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams          ENABLE ROW LEVEL SECURITY;

-- 2. PROFILES POLICIES
DROP POLICY IF EXISTS "profiles_self_read" ON public.profiles;
CREATE POLICY "profiles_self_read"   ON public.profiles FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS "profiles_staff_read" ON public.profiles;
CREATE POLICY "profiles_staff_read"  ON public.profiles FOR SELECT USING (public.auth_role() IN ('l1_agent','l2_technician','manager','admin'));

DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE USING (id = auth.uid());

DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all"   ON public.profiles FOR ALL    USING (public.auth_role() = 'admin');

-- 3. TICKETS POLICIES
DROP POLICY IF EXISTS "tickets_requester_read" ON public.tickets;
CREATE POLICY "tickets_requester_read" ON public.tickets FOR SELECT USING (requester_id = auth.uid());

DROP POLICY IF EXISTS "tickets_staff_read" ON public.tickets;
CREATE POLICY "tickets_staff_read"     ON public.tickets FOR SELECT USING (public.auth_role() IN ('l1_agent','l2_technician','manager','admin'));

DROP POLICY IF EXISTS "tickets_requester_ins" ON public.tickets;
CREATE POLICY "tickets_requester_ins"  ON public.tickets FOR INSERT WITH CHECK (requester_id = auth.uid());

DROP POLICY IF EXISTS "tickets_staff_update" ON public.tickets;
CREATE POLICY "tickets_staff_update"   ON public.tickets FOR UPDATE USING (public.auth_role() IN ('l1_agent','l2_technician','manager','admin'));

DROP POLICY IF EXISTS "tickets_requester_update" ON public.tickets;
CREATE POLICY "tickets_requester_update" ON public.tickets FOR UPDATE USING (requester_id = auth.uid()) WITH CHECK (requester_id = auth.uid());

DROP POLICY IF EXISTS "tickets_admin_delete" ON public.tickets;
CREATE POLICY "tickets_admin_delete"   ON public.tickets FOR DELETE USING (public.auth_role() = 'admin');

-- 4. TICKET EVENTS POLICIES
DROP POLICY IF EXISTS "events_read" ON public.ticket_events;
CREATE POLICY "events_read" ON public.ticket_events FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.tickets t WHERE t.id = ticket_id
          AND (t.requester_id = auth.uid() OR public.auth_role() IN ('l1_agent','l2_technician','manager','admin'))));

DROP POLICY IF EXISTS "events_insert" ON public.ticket_events;
CREATE POLICY "events_insert" ON public.ticket_events FOR INSERT WITH CHECK (
  actor_id = auth.uid() AND EXISTS (SELECT 1 FROM public.tickets t WHERE t.id = ticket_id
          AND (t.requester_id = auth.uid() OR public.auth_role() IN ('l1_agent','l2_technician','manager','admin'))));

-- 5. ASSETS POLICIES
DROP POLICY IF EXISTS "assets_staff_read" ON public.assets;
CREATE POLICY "assets_staff_read"  ON public.assets FOR SELECT USING (public.auth_role() IN ('l1_agent','l2_technician','manager','admin'));

DROP POLICY IF EXISTS "assets_admin_manage" ON public.assets;
CREATE POLICY "assets_admin_manage" ON public.assets FOR ALL    USING (public.auth_role() IN ('manager','admin'));

-- 6. SLA POLICIES POLICIES
DROP POLICY IF EXISTS "sla_policies_read_all" ON public.sla_policies;
CREATE POLICY "sla_policies_read_all" ON public.sla_policies FOR SELECT USING (true);

DROP POLICY IF EXISTS "sla_policies_admin_all" ON public.sla_policies;
CREATE POLICY "sla_policies_admin_all" ON public.sla_policies FOR ALL    USING (public.auth_role() = 'admin');

-- 7. TEAMS POLICIES
DROP POLICY IF EXISTS "teams_read_all" ON public.teams;
CREATE POLICY "teams_read_all" ON public.teams FOR SELECT USING (true);

DROP POLICY IF EXISTS "teams_admin_all" ON public.teams;
CREATE POLICY "teams_admin_all" ON public.teams FOR ALL    USING (public.auth_role() = 'admin');

-- 8. GRANT PRIVILEGES TO SUPABASE ROLES
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres, anon, authenticated, service_role;
