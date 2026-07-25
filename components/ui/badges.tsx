import React from 'react';
import { TicketPriority, TicketStatus, UserRole, PRIORITY_CONFIG, STATUS_CONFIG } from '@/lib/constants';

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface border border-border text-ink">
      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: config.color }} />
      <span className="capitalize">{config.label}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.new;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-surface border border-border text-ink">
      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: config.color }} />
      <span>{config.label}</span>
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const roleLabels: Record<UserRole, { label: string; color: string }> = {
    employee: { label: 'Employee', color: '#6B7280' },
    l1_agent: { label: 'L1 Agent', color: '#3B82F6' },
    l2_technician: { label: 'L2 Tech', color: '#6366F1' },
    manager: { label: 'Manager', color: '#F59E0B' },
    admin: { label: 'Admin', color: '#EF4444' },
  };

  const config = roleLabels[role] || roleLabels.employee;
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono uppercase tracking-wider bg-bg border border-border text-ink">
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: config.color }} />
      {config.label}
    </span>
  );
}
