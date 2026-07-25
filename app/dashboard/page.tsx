import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/app-shell';
import { DashboardKpis } from '@/components/dashboard-kpis';
import { DashboardMetrics, Ticket } from '@/lib/types';
import { redirect } from 'next/navigation';
import { format, subDays, startOfDay } from 'date-fns';
import { TYPE_CONFIG, TicketPriority } from '@/lib/constants';

export default async function DashboardPage() {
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

  // Check RBAC permission for Dashboard (Manager & Admin)
  if (!['manager', 'admin'].includes(profile.role)) {
    redirect('/my');
  }

  // Fetch all tickets with joins
  const { data: allTickets } = await supabase
    .from('tickets')
    .select(`
      *,
      requester:profiles!tickets_requester_id_fkey(full_name, email, team),
      assignee:profiles!tickets_assigned_to_fkey(id, full_name, email, role)
    `)
    .order('created_at', { ascending: false });

  // Filter out cancelled and archived tickets from metrics
  const tickets: Ticket[] = (allTickets || []).filter(
    (t) => t.status !== 'cancelled' && !t.archived_at
  );

  // Fetch staff members for heatmap
  const { data: staffProfiles } = await supabase
    .from('profiles')
    .select('*')
    .in('role', ['l1_agent', 'l2_technician']);

  // 1. Open Tickets & Priority Breakdown
  const openTickets = tickets.filter((t) => !['resolved', 'closed'].includes(t.status));
  const openTicketsCount = openTickets.length;

  const openByPriority: Record<TicketPriority, number> = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };
  openTickets.forEach((t) => {
    if (openByPriority[t.priority] !== undefined) {
      openByPriority[t.priority]++;
    }
  });

  // 2. SLA Compliance %
  const resolvedTickets = tickets.filter((t) => t.resolved_at !== null);
  let compliantCount = 0;
  let totalResolvedTimeMs = 0;

  resolvedTickets.forEach((t) => {
    const resolvedDate = new Date(t.resolved_at!);
    const dueDate = t.sla_due_at ? new Date(t.sla_due_at) : null;
    const createdDate = new Date(t.created_at);

    if (dueDate && resolvedDate <= dueDate) {
      compliantCount++;
    }
    totalResolvedTimeMs += resolvedDate.getTime() - createdDate.getTime();
  });

  const slaCompliancePercent =
    resolvedTickets.length > 0 ? (compliantCount / resolvedTickets.length) * 100 : 100;

  // 3. MTTR (Hours)
  const mttrHours =
    resolvedTickets.length > 0
      ? totalResolvedTimeMs / resolvedTickets.length / (1000 * 60 * 60)
      : 0;

  // 4. Backlog Trend over last 30 days
  const backlogTrend: Array<{ date: string; created: number; resolved: number; open: number }> = [];
  const now = new Date();

  for (let i = 29; i >= 0; i--) {
    const day = subDays(now, i);
    const dateStr = format(day, 'MMM dd');
    const dayStart = startOfDay(day);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const createdOnDay = tickets.filter((t) => {
      const c = new Date(t.created_at);
      return c >= dayStart && c < dayEnd;
    }).length;

    const resolvedOnDay = tickets.filter((t) => {
      if (!t.resolved_at) return false;
      const r = new Date(t.resolved_at);
      return r >= dayStart && r < dayEnd;
    }).length;

    backlogTrend.push({
      date: dateStr,
      created: createdOnDay,
      resolved: resolvedOnDay,
      open: Math.max(0, openTicketsCount + (createdOnDay - resolvedOnDay)),
    });
  }

  // 5. Tickets by Category / Type
  const typeCounts: Record<string, number> = {};
  tickets.forEach((t) => {
    typeCounts[t.type] = (typeCounts[t.type] || 0) + 1;
  });

  const ticketsByType = Object.keys(TYPE_CONFIG).map((typeKey) => ({
    type: typeKey,
    label: TYPE_CONFIG[typeKey as keyof typeof TYPE_CONFIG].label,
    count: typeCounts[typeKey] || 0,
  }));

  // 6. Workload Heatmap Matrix
  const staff = staffProfiles || [];
  const workloadHeatmap = staff.map((agent) => {
    const agentOpenTickets = openTickets.filter((t) => t.assigned_to === agent.id);
    const low = agentOpenTickets.filter((t) => t.priority === 'low').length;
    const medium = agentOpenTickets.filter((t) => t.priority === 'medium').length;
    const high = agentOpenTickets.filter((t) => t.priority === 'high').length;
    const critical = agentOpenTickets.filter((t) => t.priority === 'critical').length;

    return {
      agentId: agent.id,
      agentName: agent.full_name,
      low,
      medium,
      high,
      critical,
      total: agentOpenTickets.length,
    };
  });

  // 7. Breached & At-Risk List
  const breachedOrAtRisk: Array<Ticket & { slaStatus: 'breached' | 'at_risk'; percentRemaining: number }> = [];

  openTickets.forEach((ticket) => {
    if (!ticket.sla_due_at) return;
    const due = new Date(ticket.sla_due_at);
    const created = new Date(ticket.created_at);
    const totalMs = due.getTime() - created.getTime();
    const remainingMs = due.getTime() - now.getTime();
    const percentRemaining = totalMs > 0 ? (remainingMs / totalMs) * 100 : 0;

    if (now > due) {
      breachedOrAtRisk.push({
        ...ticket,
        slaStatus: 'breached',
        percentRemaining: 0,
      });
    } else if (percentRemaining < 25) {
      breachedOrAtRisk.push({
        ...ticket,
        slaStatus: 'at_risk',
        percentRemaining,
      });
    }
  });

  // Sort breached/at-risk by soonest due
  breachedOrAtRisk.sort((a, b) => new Date(a.sla_due_at!).getTime() - new Date(b.sla_due_at!).getTime());

  const metrics: DashboardMetrics = {
    openTicketsCount,
    openByPriority,
    slaCompliancePercent,
    mttrHours,
    mttrTrend: [],
    backlogTrend,
    ticketsByCategory: [],
    ticketsByType,
    workloadHeatmap,
    breachedOrAtRisk,
  };

  return (
    <AppShell profile={profile}>
      <DashboardKpis metrics={metrics} />
    </AppShell>
  );
}
