export type UserRole = 'employee' | 'l1_agent' | 'l2_technician' | 'manager' | 'admin';
export type TicketType = 'incident' | 'warranty_claim' | 'vendor_rma' | 'access_request' | 'security_incident';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketStatus = 'new' | 'in_progress' | 'escalated' | 'on_hold' | 'resolved' | 'closed' | 'reopened' | 'cancelled';

export const COLOR_TOKENS = {
  bg: '#F4F4F3',
  surface: '#FFFFFF',
  border: '#E6E7E4',
  ink: '#0C1927',
  inkStrong: '#08121B',
  muted: '#6B7280',
  subtle: '#9CA3AF',
  accent: '#3B82F6',
  accentHover: '#2563EB',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  inProgress: '#6366F1',
};

export const PRIORITY_CONFIG: Record<TicketPriority, { label: string; color: string; bg: string }> = {
  low: { label: 'Low', color: '#9CA3AF', bg: 'rgba(156, 163, 175, 0.12)' },
  medium: { label: 'Medium', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)' },
  high: { label: 'High', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' },
  critical: { label: 'Critical', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.12)' },
};

export const STATUS_CONFIG: Record<TicketStatus, { label: string; color: string; bg: string }> = {
  new: { label: 'New', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)' },
  in_progress: { label: 'In Progress', color: '#6366F1', bg: 'rgba(99, 102, 241, 0.12)' },
  escalated: { label: 'Escalated', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' },
  on_hold: { label: 'On Hold', color: '#9CA3AF', bg: 'rgba(156, 163, 175, 0.12)' },
  resolved: { label: 'Resolved', color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)' },
  closed: { label: 'Closed', color: '#6B7280', bg: 'rgba(107, 114, 128, 0.12)' },
  reopened: { label: 'Reopened', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.12)' },
  cancelled: { label: 'Cancelled', color: '#6B7280', bg: 'rgba(107, 114, 128, 0.18)' },
};

export const TYPE_CONFIG: Record<TicketType, { label: string; defaultCategory: string; defaultTeam: string }> = {
  incident: { label: 'Incident', defaultCategory: 'Software', defaultTeam: 'IT Support (L1)' },
  warranty_claim: { label: 'Warranty Claim', defaultCategory: 'Hardware', defaultTeam: 'Asset & Warranty (L2)' },
  vendor_rma: { label: 'Vendor RMA', defaultCategory: 'Hardware', defaultTeam: 'Asset & Warranty (L2)' },
  access_request: { label: 'Access Request', defaultCategory: 'Access', defaultTeam: 'Identity & Access (L2)' },
  security_incident: { label: 'Security Incident', defaultCategory: 'Security', defaultTeam: 'Security (L2)' },
};

export const DEFAULT_SLA_POLICIES: Record<TicketPriority, { responseMinutes: number; resolveMinutes: number }> = {
  low: { responseMinutes: 480, resolveMinutes: 2880 },       // 8h / 2 days
  medium: { responseMinutes: 240, resolveMinutes: 1440 },     // 4h / 1 day
  high: { responseMinutes: 60, resolveMinutes: 240 },         // 1h / 4h
  critical: { responseMinutes: 15, resolveMinutes: 60 },      // 15m / 1h
};

export const DEMO_ACCOUNTS = [
  { role: 'employee', label: 'Employee', email: 'employee@flowdesk.demo', name: 'Alex Employee', desc: 'Can file tickets & view own items' },
  { role: 'l1_agent', label: 'L1 Agent', email: 'l1@flowdesk.demo', name: 'Taylor L1 Agent', desc: 'Can triage, assign & escalate L1->L2' },
  { role: 'l2_technician', label: 'L2 Tech', email: 'l2@flowdesk.demo', name: 'Jordan L2 Tech', desc: 'Handles escalated hardware/security issues' },
  { role: 'manager', label: 'Manager', email: 'manager@flowdesk.demo', name: 'Morgan Manager', desc: 'Views SLA dashboard, MTTR & analytics' },
  { role: 'admin', label: 'Admin', email: 'admin@flowdesk.demo', name: 'Sam Admin', desc: 'Full access, user management & demo reset' },
] as const;
