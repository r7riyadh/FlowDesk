import { UserRole, TicketType, TicketPriority, TicketStatus } from './constants';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  team: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Team {
  id: number;
  name: string;
  tier: 'L1' | 'L2';
}

export interface Asset {
  id: string;
  asset_tag: string;
  type: string;
  model: string | null;
  serial_number: string | null;
  purchase_date: string | null;
  warranty_expiry: string | null;
  assigned_to: string | null;
  status: string;
  created_at: string;
  assigned_user?: Profile | null;
}

export interface SlaPolicy {
  priority: TicketPriority;
  response_minutes: number;
  resolve_minutes: number;
}

export interface TicketDetails {
  asset_id?: string;
  serial_number?: string;
  purchase_date?: string;
  fault_description?: string;
  rma_number?: string;
  vendor?: string;
  return_reason?: string;
  system_name?: string;
  access_level?: string;
  manager_approval?: boolean;
  severity?: string;
  affected_systems?: string;
  data_impacted?: boolean;
  [key: string]: any;
}

export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string | null;
  type: TicketType;
  category: string | null;
  priority: TicketPriority;
  status: TicketStatus;
  requester_id: string;
  assigned_to: string | null;
  team: string | null;
  asset_id: string | null;
  details: TicketDetails;
  sla_due_at: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  reopened_count: number;
  cancellation_reason?: string | null;
  cancelled_by?: string | null;
  cancelled_at?: string | null;
  cancellation_requested?: boolean;
  archived_at?: string | null;
  created_at: string;
  updated_at: string;

  // Joined fields
  requester?: Profile | null;
  assignee?: Profile | null;
  asset?: Asset | null;
}

export interface TicketEvent {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type: 'created' | 'status_change' | 'assignment' | 'escalation' | 'comment' | 'priority_change' | 'resolved' | 'closed' | 'reopened';
  from_value: string | null;
  to_value: string | null;
  note: string | null;
  created_at: string;

  // Joined actor
  actor?: Profile | null;
}

export interface DashboardMetrics {
  openTicketsCount: number;
  openByPriority: Record<TicketPriority, number>;
  slaCompliancePercent: number;
  mttrHours: number;
  mttrTrend: Array<{ date: string; hours: number }>;
  backlogTrend: Array<{ date: string; created: number; resolved: number; open: number }>;
  ticketsByCategory: Array<{ category: string; count: number }>;
  ticketsByType: Array<{ type: string; label: string; count: number }>;
  workloadHeatmap: Array<{ agentId: string; agentName: string; low: number; medium: number; high: number; critical: number; total: number }>;
  breachedOrAtRisk: Array<Ticket & { slaStatus: 'breached' | 'at_risk'; percentRemaining: number }>;
}
