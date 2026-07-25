'use client';

import React, { useState } from 'react';
import { DashboardMetrics } from '@/lib/types';
import { SlaBadge } from '@/components/sla-badge';
import { PriorityBadge, StatusBadge } from '@/components/ui/badges';
import Link from 'next/link';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  Users,
  Flame,
} from 'lucide-react';

interface DashboardKpisProps {
  metrics: DashboardMetrics;
}

export function DashboardKpis({ metrics }: DashboardKpisProps) {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');

  // Gauge color based on threshold
  const slaColor =
    metrics.slaCompliancePercent >= 95
      ? '#10B981'
      : metrics.slaCompliancePercent >= 85
      ? '#F59E0B'
      : '#EF4444';

  const slaGaugeData = [
    { name: 'Compliant', value: metrics.slaCompliancePercent, color: slaColor },
    { name: 'Breached', value: Math.max(0, 100 - metrics.slaCompliancePercent), color: '#E6E7E4' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface border border-border rounded-xl p-4 shadow-sm">
        <div>
          <span className="eyebrow">ITSM Service Performance Metrics</span>
          <h3 className="text-base font-extrabold text-ink tracking-tight">Real-Time SLA & Operational Dashboard</h3>
        </div>

        <div className="flex items-center gap-1.5 bg-bg p-1 rounded-lg border border-border">
          {(['7d', '30d', '90d'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 text-xs font-mono font-semibold rounded-md transition-all ${
                timeRange === range
                  ? 'bg-surface text-ink shadow-sm border border-border'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Last {range}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Open Tickets */}
        <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Open Backlog</span>
            <Clock className="w-4 h-4 text-accent" />
          </div>
          <div className="font-mono text-3xl font-bold text-ink">{metrics.openTicketsCount}</div>
          <div className="flex items-center gap-2 text-xs font-mono text-muted pt-1 border-t border-border">
            <span className="text-danger font-bold">{metrics.openByPriority.critical} Crit</span> ·
            <span className="text-warning font-bold">{metrics.openByPriority.high} High</span> ·
            <span>{metrics.openByPriority.medium} Med</span>
          </div>
        </div>

        {/* 2. SLA Compliance % */}
        <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="eyebrow">SLA Compliance Rate</span>
            <CheckCircle2 className="w-4 h-4" style={{ color: slaColor }} />
          </div>
          <div className="flex items-baseline gap-2">
            <div className="font-mono text-3xl font-bold text-ink">
              {metrics.slaCompliancePercent.toFixed(1)}%
            </div>
            <span
              className="text-xs font-mono font-semibold"
              style={{ color: slaColor }}
            >
              {metrics.slaCompliancePercent >= 95 ? 'Excellent' : 'Action Required'}
            </span>
          </div>
          <div className="w-full bg-bg h-2 rounded-full overflow-hidden border border-border">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${metrics.slaCompliancePercent}%`, backgroundColor: slaColor }}
            />
          </div>
        </div>

        {/* 3. MTTR */}
        <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Mean Time to Resolve</span>
            <TrendingUp className="w-4 h-4 text-accent" />
          </div>
          <div className="font-mono text-3xl font-bold text-ink">{metrics.mttrHours.toFixed(1)} <span className="text-sm font-sans font-normal text-muted">hrs</span></div>
          <p className="text-xs text-muted pt-1 border-t border-border">Average resolution window</p>
        </div>

        {/* 4. Total Breaches */}
        <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Breached & At-Risk</span>
            <AlertTriangle className="w-4 h-4 text-danger animate-pulse" />
          </div>
          <div className="font-mono text-3xl font-bold text-danger">
            {metrics.breachedOrAtRisk.length}
          </div>
          <p className="text-xs text-muted pt-1 border-t border-border">Open items requiring triage</p>
        </div>
      </div>

      {/* Hero Widget: Breach & At-Risk Live Alerts */}
      <div className="bg-surface border border-border rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-danger" />
            <h3 className="font-mono text-xs uppercase tracking-wider text-ink font-bold">
              Hero Watchlist — SLA Breach & At-Risk Queue ({metrics.breachedOrAtRisk.length})
            </h3>
          </div>
          <span className="eyebrow">Sorted by Urgent SLA Due</span>
        </div>

        {metrics.breachedOrAtRisk.length === 0 ? (
          <div className="p-8 text-center bg-bg rounded-lg border border-border space-y-1">
            <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
            <p className="text-sm font-bold text-ink">Zero SLA Breaches!</p>
            <p className="text-xs text-muted">All active tickets are currently well within SLA targets.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted font-mono uppercase text-[11px]">
                  <th className="py-2.5 px-3">Ticket #</th>
                  <th className="py-2.5 px-3">Title</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Assignee / Team</th>
                  <th className="py-2.5 px-3 text-right">SLA State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {metrics.breachedOrAtRisk.slice(0, 8).map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-bg/50 transition-colors group">
                    <td className="py-3 px-3 font-mono font-bold text-accent">
                      <Link href={`/tickets/${ticket.id}`} className="hover:underline">
                        {ticket.ticket_number}
                      </Link>
                    </td>
                    <td className="py-3 px-3 font-medium text-ink max-w-xs truncate">
                      <Link href={`/tickets/${ticket.id}`} className="group-hover:text-accent transition-colors">
                        {ticket.title}
                      </Link>
                    </td>
                    <td className="py-3 px-3">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="py-3 px-3 text-muted">
                      {ticket.assignee?.full_name || ticket.team || 'Unassigned'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <SlaBadge
                        slaDueAt={ticket.sla_due_at}
                        resolvedAt={ticket.resolved_at}
                        createdAt={ticket.created_at}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Backlog Dual Line/Area Chart */}
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">
              Backlog Trend (Created vs Resolved)
            </h3>
            <span className="eyebrow">Daily Count</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.backlogTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E7E4" />
                <XAxis dataKey="date" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6B7280" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E7E4', borderRadius: '8px', fontSize: '12px' }} />
                <Line type="monotone" dataKey="created" stroke="#3B82F6" strokeWidth={2} dot={false} name="Created" />
                <Line type="monotone" dataKey="resolved" stroke="#10B981" strokeWidth={2} dot={false} name="Resolved" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tickets by Type / Category Horizontal Bar */}
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">
              Tickets Volume by Type
            </h3>
            <span className="eyebrow">Distribution</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.ticketsByType} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E7E4" />
                <XAxis type="number" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis dataKey="label" type="category" stroke="#6B7280" fontSize={11} tickLine={false} width={120} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E6E7E4', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#0C1927" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Workload Heatmap Matrix */}
      <div className="bg-surface border border-border rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" />
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">
              Agent Workload Heatmap (Open Ticket Distribution)
            </h3>
          </div>
          <span className="eyebrow">Capacity Monitor</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted font-mono uppercase text-[11px]">
                <th className="py-2.5 px-4">Support Agent</th>
                <th className="py-2.5 px-4 text-center">Low</th>
                <th className="py-2.5 px-4 text-center">Medium</th>
                <th className="py-2.5 px-4 text-center">High</th>
                <th className="py-2.5 px-4 text-center">Critical</th>
                <th className="py-2.5 px-4 text-right">Total Active</th>
                <th className="py-2.5 px-4 text-right">Workload Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {metrics.workloadHeatmap.map((agent) => {
                const isOverloaded = agent.total > 8;
                return (
                  <tr key={agent.agentId} className="hover:bg-bg/50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-ink flex items-center gap-2">
                      {agent.agentName}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-muted">{agent.low}</td>
                    <td className="py-3 px-4 text-center font-mono text-accent">{agent.medium}</td>
                    <td className="py-3 px-4 text-center font-mono text-warning">{agent.high}</td>
                    <td className="py-3 px-4 text-center font-mono text-danger font-bold">{agent.critical}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-ink">{agent.total}</td>
                    <td className="py-3 px-4 text-right">
                      {isOverloaded ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-red-50 text-danger border border-red-200">
                          <Flame className="w-3 h-3" /> Overloaded
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-50 text-success border border-emerald-200">
                          Balanced
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
