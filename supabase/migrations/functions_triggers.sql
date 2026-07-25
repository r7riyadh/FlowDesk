-- 1. ROLE HELPER (security definer avoids RLS recursion on profiles)
CREATE OR REPLACE FUNCTION public.auth_role()
RETURNS user_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

-- 2. TICKET DEFAULTS TRIGGER
CREATE OR REPLACE FUNCTION public.set_ticket_defaults()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE rmin int;
BEGIN
  IF new.ticket_number IS NULL THEN
    new.ticket_number := 'TCK-' || lpad(nextval('ticket_seq')::text, 5, '0');
  END IF;
  SELECT resolve_minutes INTO rmin FROM public.sla_policies WHERE priority = new.priority;
  IF new.sla_due_at IS NULL AND rmin IS NOT NULL THEN
    new.sla_due_at := coalesce(new.created_at, now()) + make_interval(mins => rmin);
  END IF;
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS trg_ticket_defaults ON public.tickets;
CREATE TRIGGER trg_ticket_defaults BEFORE INSERT ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_ticket_defaults();

-- 3. TOUCH UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN new.updated_at := now(); RETURN new; END $$;

DROP TRIGGER IF EXISTS trg_touch ON public.tickets;
CREATE TRIGGER trg_touch BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 4. AUTO PROFILE TRIGGER ON AUTH SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  default_role user_role := 'employee'::user_role;
  parsed_role user_role;
BEGIN
  BEGIN
    parsed_role := (new.raw_user_meta_data->>'role')::user_role;
  EXCEPTION WHEN others THEN
    parsed_role := default_role;
  END;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(parsed_role, default_role)
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN new;
EXCEPTION WHEN others THEN
  -- Ignore all errors to ensure GoTrue auth user creation never fails
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
