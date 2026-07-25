import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/app-shell';
import { PriorityBadge, StatusBadge } from '@/components/ui/badges';
import { SlaBadge } from '@/components/sla-badge';
import Link from 'next/link';
import { Ticket as TicketIcon, PlusCircle, ArrowRight, Clock } from 'lucide-react';
import { redirect } from 'next/navigation';

export default async function MyTicketsPage() {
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

  // Fetch requester's own tickets (excluding archived)
  const { data: tickets } = await supabase
    .from('tickets')
    .select(`
      *,
      assignee:profiles!tickets_assigned_to_fkey(full_name)
    `)
    .eq('requester_id', user.id)
    .is('archived_at', null)
    .order('created_at', { ascending: false });

  return (
    <AppShell profile={profile}>
      <div className="space-y-6">
        {/* Header / Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface border border-border rounded-xl p-5 shadow-sm">
          <div>
            <span className="eyebrow">Personal Service Requests</span>
            <h3 className="text-base font-extrabold text-ink tracking-tight">Your Logged Tickets ({tickets?.length || 0})</h3>
          </div>

          <Link
            href="/tickets/new"
            className="flex items-center gap-2 bg-ink hover:bg-ink-strong text-white font-medium text-xs py-2.5 px-4 rounded-lg transition-all shadow-sm shrink-0"
          >
            <PlusCircle className="w-4 h-4 text-accent" />
            <span>Create New Request</span>
          </Link>
        </div>

        {/* Tickets List / Table */}
        {!tickets || tickets.length === 0 ? (
          <div className="bg-surface border border-border rounded-xl p-12 text-center space-y-3 shadow-sm">
            <TicketIcon className="w-10 h-10 text-subtle mx-auto" />
            <h4 className="font-sans text-base font-bold text-ink">No Tickets Found</h4>
            <p className="text-xs text-muted max-w-sm mx-auto">
              You currently have no active or historical IT support requests logged in the system.
            </p>
            <Link
              href="/tickets/new"
              className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white text-xs font-semibold px-4 py-2 rounded-lg transition-all"
            >
              Log your first issue
            </Link>
          </div>
        ) : (
          <div className="bg-surface border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted font-mono uppercase text-[11px] bg-bg/50">
                    <th className="py-3 px-4">Ticket #</th>
                    <th className="py-3 px-4">Summary</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Assigned Tech</th>
                    <th className="py-3 px-4">SLA State</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-bg/40 transition-colors group">
                      <td className="py-3.5 px-4 font-mono font-bold text-accent">
                        <Link href={`/tickets/${t.id}`} className="hover:underline">
                          {t.ticket_number}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-ink max-w-xs truncate">
                        <Link href={`/tickets/${t.id}`} className="group-hover:text-accent transition-colors">
                          {t.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 capitalize font-mono text-muted">{t.type.replace('_', ' ')}</td>
                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="py-3.5 px-4 text-muted">
                        {t.assignee?.full_name || 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4">
                        <SlaBadge
                          slaDueAt={t.sla_due_at}
                          resolvedAt={t.resolved_at}
                          createdAt={t.created_at}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/tickets/${t.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover"
                        >
                          View <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
