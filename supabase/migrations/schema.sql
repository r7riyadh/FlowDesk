-- 1. ENUMS & CUSTOM TYPES
CREATE TYPE user_role      AS ENUM ('employee','l1_agent','l2_technician','manager','admin');
CREATE TYPE ticket_type     AS ENUM ('incident','warranty_claim','vendor_rma','access_request','security_incident');
CREATE TYPE ticket_priority AS ENUM ('low','medium','high','critical');
CREATE TYPE ticket_status   AS ENUM ('new','in_progress','escalated','on_hold','resolved','closed','reopened','cancelled');

-- 2. PROFILES (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'employee',
  team text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. TEAMS (lookup)
CREATE TABLE IF NOT EXISTS public.teams (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  tier text CHECK (tier IN ('L1','L2'))
);

-- 4. ASSETS (links tickets to company hardware)
CREATE TABLE IF NOT EXISTS public.assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_tag text NOT NULL UNIQUE,
  type text NOT NULL,
  model text,
  serial_number text,
  purchase_date date,
  warranty_expiry date,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. SLA POLICIES (per priority)
CREATE TABLE IF NOT EXISTS public.sla_policies (
  priority ticket_priority PRIMARY KEY,
  response_minutes int NOT NULL,
  resolve_minutes int NOT NULL
);

-- 6. TICKET NUMBER SEQUENCE
CREATE SEQUENCE IF NOT EXISTS ticket_seq START 1000;

-- 7. TICKETS
CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text UNIQUE,
  title text NOT NULL,
  description text,
  type ticket_type NOT NULL DEFAULT 'incident',
  category text,
  priority ticket_priority NOT NULL DEFAULT 'medium',
  status ticket_status NOT NULL DEFAULT 'new',
  requester_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  team text,
  asset_id uuid REFERENCES public.assets(id) ON DELETE SET NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  sla_due_at timestamptz,
  first_response_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  reopened_count int NOT NULL DEFAULT 0,
  cancellation_reason text,
  cancelled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  cancelled_at timestamptz,
  cancellation_requested boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tickets_status_idx ON public.tickets (status);
CREATE INDEX IF NOT EXISTS tickets_assigned_to_idx ON public.tickets (assigned_to);
CREATE INDEX IF NOT EXISTS tickets_requester_id_idx ON public.tickets (requester_id);
CREATE INDEX IF NOT EXISTS tickets_created_at_idx ON public.tickets (created_at);

-- 8. TICKET EVENTS (audit trail + comments)
CREATE TABLE IF NOT EXISTS public.ticket_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  from_value text,
  to_value text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ticket_events_ticket_id_idx ON public.ticket_events (ticket_id);
