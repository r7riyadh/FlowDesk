import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/app-shell';
import { PriorityBadge, StatusBadge } from '@/components/ui/badges';
import { SlaBadge } from '@/components/sla-badge';
import { TicketActions } from '@/components/ticket-actions';
import { AuditTimeline } from '@/components/audit-timeline';
import { notFound, redirect } from 'next/navigation';
import { format } from 'date-fns';
import {
  User,
  Headphones,
  HardDrive,
  ShieldAlert,
  KeyRound,
  Wrench,
  Clock,
  Calendar,
  Building,
  XCircle,
} from 'lucide-react';

export default async function TicketDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  let { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    const { data: newProfile } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        email: user.email!,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        role: (user.user_metadata?.role as any) || 'employee',
      })
      .select('*')
      .single();
    profile = newProfile;
  }

  if (!profile) redirect('/login');

  // Fetch ticket details with joins
  const { data: ticket, error } = await supabase
    .from('tickets')
    .select(`
      *,
      requester:profiles!tickets_requester_id_fkey(id, full_name, email, team),
      assignee:profiles!tickets_assigned_to_fkey(id, full_name, email, role),
      asset:assets!tickets_asset_id_fkey(*)
    `)
    .eq('id', params.id)
    .single();

  if (error || !ticket) {
    notFound();
  }

  // RLS Check: Employees can only view their own tickets
  if (profile.role === 'employee' && ticket.requester_id !== user.id) {
    return (
      <AppShell profile={profile}>
        <div className="bg-surface border border-border rounded-xl p-12 text-center space-y-3 shadow-sm max-w-md mx-auto mt-12">
          <ShieldAlert className="w-10 h-10 text-danger mx-auto" />
          <h3 className="text-lg font-bold text-ink">Access Restricted</h3>
          <p className="text-xs text-muted">
            You do not have permission to view this ticket. Database Row Level Security (RLS) policies prevent access to tickets owned by other employees.
          </p>
        </div>
      </AppShell>
    );
  }

  // Fetch ticket events audit trail
  const { data: events } = await supabase
    .from('ticket_events')
    .select(`
      *,
      actor:profiles!ticket_events_actor_id_fkey(full_name, role)
    `)
    .eq('ticket_id', ticket.id)
    .order('created_at', { ascending: true });

  // Fetch staff list for assignment picker
  const { data: staffMembers } = await supabase
    .from('profiles')
    .select('*')
    .in('role', ['l1_agent', 'l2_technician', 'manager', 'admin'])
    .order('full_name', { ascending: true });

  const l2Teams = [
    'Asset & Warranty (L2)',
    'Identity & Access (L2)',
    'Security (L2)',
    'Infrastructure (L2)',
  ];

  return (
    <AppShell profile={profile}>
      <div className="space-y-6">
        {/* Ticket Header Banner */}
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1.5">
              <span className="font-mono text-sm font-bold text-accent px-2.5 py-0.5 rounded bg-blue-50 border border-blue-200">
                {ticket.ticket_number}
              </span>
              <span className="eyebrow uppercase font-mono text-[11px]">
                Type: {ticket.type.replace('_', ' ')}
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-ink tracking-tight">{ticket.title}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
            <SlaBadge
              slaDueAt={ticket.sla_due_at}
              resolvedAt={ticket.resolved_at}
              createdAt={ticket.created_at}
            />
          </div>
        </div>

        {/* 2-Column Main Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Left Column (Description, Details, Actions, Timeline) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description & Metadata Card */}
            <div className="bg-surface border border-border rounded-xl p-6 shadow-sm space-y-4">
              <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">
                Ticket Description & Requirements
              </h3>

              {ticket.status === 'cancelled' && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-danger font-bold text-sm">
                    <XCircle className="w-4 h-4" />
                    <span>This ticket has been cancelled.</span>
                  </div>
                  <div>
                    <span className="text-muted font-medium block">Reason for Cancellation:</span>
                    <span className="text-ink font-semibold">{ticket.cancellation_reason || 'No cancellation reason provided.'}</span>
                  </div>
                  {ticket.cancelled_at && (
                    <div className="text-[11px] text-muted">
                      Cancelled at {new Date(ticket.cancelled_at).toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              <div className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
                {ticket.description || 'No additional description provided.'}
              </div>

              {/* Type-Specific Metadata Render */}
              {ticket.details && Object.keys(ticket.details).length > 0 && (
                <div className="mt-4 pt-4 border-t border-border bg-bg/60 p-4 rounded-lg space-y-3">
                  <h4 className="font-mono text-xs uppercase tracking-wider text-muted font-bold flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-accent" />
                    Structured Payload ({ticket.type.replace('_', ' ')})
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {Object.entries(ticket.details).map(([key, val]) => (
                      <div key={key} className="bg-surface p-2.5 rounded border border-border">
                        <span className="eyebrow block text-[10px] capitalize">{key.replace('_', ' ')}</span>
                        <span className="font-mono font-semibold text-ink break-all">
                          {typeof val === 'boolean' ? (val ? 'Yes (True)' : 'No (False)') : String(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Role-Gated Actions & Comment Composer */}
            <TicketActions
              ticket={ticket}
              userProfile={profile}
              staffMembers={staffMembers || []}
              l2Teams={l2Teams}
            />

            {/* Chronological Audit Timeline */}
            <AuditTimeline events={events || []} />
          </div>

          {/* Sidebar Right Column (Metadata, Requester, Asset Info) */}
          <div className="space-y-6">
            {/* Requester Info Card */}
            <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-4">
              <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold flex items-center gap-2">
                <User className="w-4 h-4 text-accent" />
                Requester Profile
              </h3>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-muted block text-[11px]">Full Name</span>
                  <span className="font-semibold text-ink">{ticket.requester?.full_name || 'Removed user'}</span>
                </div>
                <div>
                  <span className="text-muted block text-[11px]">Work Email</span>
                  <span className="font-mono text-ink">{ticket.requester?.email || '—'}</span>
                </div>
                <div>
                  <span className="text-muted block text-[11px]">Department / Team</span>
                  <span className="text-ink">{ticket.requester ? (ticket.requester.team || 'General Staff') : '—'}</span>
                </div>
              </div>
            </div>

            {/* Assignment & Routing Card */}
            <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-4">
              <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold flex items-center gap-2">
                <Headphones className="w-4 h-4 text-accent" />
                Assignment & Routing
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-muted block text-[11px]">Assigned Technician</span>
                  <span className="font-semibold text-ink">
                    {ticket.assignee?.full_name ? (
                      `${ticket.assignee.full_name} (${ticket.assignee.role.replace('_', ' ')})`
                    ) : (
                      <span className="text-subtle italic font-mono">Unassigned</span>
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-muted block text-[11px]">Assigned Team Pool</span>
                  <span className="font-mono text-ink">{ticket.team || 'IT Support (L1)'}</span>
                </div>
                <div>
                  <span className="text-muted block text-[11px]">Category</span>
                  <span className="text-ink">{ticket.category || 'General'}</span>
                </div>
              </div>
            </div>

            {/* Linked Hardware Asset Card */}
            {ticket.asset && (
              <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-4">
                <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-accent" />
                  Linked Company Asset
                </h3>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-muted block text-[11px]">Asset Tag</span>
                    <span className="font-mono font-bold text-accent">{ticket.asset.asset_tag}</span>
                  </div>
                  <div>
                    <span className="text-muted block text-[11px]">Model & Type</span>
                    <span className="text-ink">{ticket.asset.model} ({ticket.asset.type})</span>
                  </div>
                  {ticket.asset.serial_number && (
                    <div>
                      <span className="text-muted block text-[11px]">Serial Number</span>
                      <span className="font-mono text-ink">{ticket.asset.serial_number}</span>
                    </div>
                  )}
                  {ticket.asset.warranty_expiry && (
                    <div>
                      <span className="text-muted block text-[11px]">Warranty Expiration</span>
                      <span className="font-mono text-ink">{ticket.asset.warranty_expiry}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Timestamps Card */}
            <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-3 text-xs font-mono">
              <h3 className="eyebrow block">Audit Timestamps</h3>
              <div className="space-y-2 text-muted">
                <div className="flex justify-between">
                  <span>Created:</span>
                  <span className="text-ink">{format(new Date(ticket.created_at), 'MMM dd, HH:mm')}</span>
                </div>
                {ticket.first_response_at && (
                  <div className="flex justify-between">
                    <span>First Staff Response:</span>
                    <span className="text-ink">{format(new Date(ticket.first_response_at), 'MMM dd, HH:mm')}</span>
                  </div>
                )}
                {ticket.resolved_at && (
                  <div className="flex justify-between">
                    <span>Resolved:</span>
                    <span className="text-success font-semibold">{format(new Date(ticket.resolved_at), 'MMM dd, HH:mm')}</span>
                  </div>
                )}
                {ticket.closed_at && (
                  <div className="flex justify-between">
                    <span>Closed:</span>
                    <span className="text-ink">{format(new Date(ticket.closed_at), 'MMM dd, HH:mm')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
