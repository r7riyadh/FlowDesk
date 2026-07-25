'use client';

import React, { useState } from 'react';
import { Ticket } from '@/lib/types';
import { PriorityBadge, StatusBadge } from '@/components/ui/badges';
import { SlaBadge } from '@/components/sla-badge';
import Link from 'next/link';
import { Search, Filter, ArrowRight, ArrowUpDown } from 'lucide-react';

interface QueueTableProps {
  tickets: Ticket[];
  userRole: string;
}

export function QueueTable({ tickets, userRole }: QueueTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'created_desc' | 'created_asc' | 'sla_due'>('created_desc');
  const [showCancelledAndArchived, setShowCancelledAndArchived] = useState(false);

  const filteredTickets = tickets.filter((t) => {
    // Cancelled / Archived filter
    const isCancelled = t.status === 'cancelled';
    const isArchived = !!t.archived_at;
    if (!showCancelledAndArchived && (isCancelled || isArchived)) {
      return false;
    }

    // Search check
    const searchLower = search.toLowerCase();
    const matchesSearch =
      !search ||
      t.ticket_number.toLowerCase().includes(searchLower) ||
      t.title.toLowerCase().includes(searchLower) ||
      (t.requester?.full_name && t.requester.full_name.toLowerCase().includes(searchLower));

    // Status filter
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;

    // Priority filter
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;

    // Type filter
    const matchesType = typeFilter === 'all' || t.type === typeFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesType;
  });

  // Sorting
  const sortedTickets = [...filteredTickets].sort((a, b) => {
    if (sortBy === 'created_desc') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (sortBy === 'created_asc') {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    if (sortBy === 'sla_due') {
      const aDue = a.sla_due_at ? new Date(a.sla_due_at).getTime() : Infinity;
      const bDue = b.sla_due_at ? new Date(b.sla_due_at).getTime() : Infinity;
      return aDue - bDue;
    }
    return 0;
  });

  return (
    <div className="space-y-4">
      {/* Filter & Search Bar */}
      <div className="bg-surface border border-border rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-subtle absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by TCK#, title, or requester..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-bg text-ink text-xs focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-bg text-ink text-xs focus:ring-accent"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="in_progress">In Progress</option>
            <option value="escalated">Escalated</option>
            <option value="on_hold">On Hold</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
            <option value="reopened">Reopened</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-bg text-ink text-xs focus:ring-accent"
          >
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-bg text-ink text-xs focus:ring-accent"
          >
            <option value="all">All Types</option>
            <option value="incident">Incident</option>
            <option value="warranty_claim">Warranty Claim</option>
            <option value="vendor_rma">Vendor RMA</option>
            <option value="access_request">Access Request</option>
            <option value="security_incident">Security Incident</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-lg border border-border bg-bg text-ink text-xs font-mono focus:ring-accent"
          >
            <option value="created_desc">Newest First</option>
            <option value="created_asc">Oldest First</option>
            <option value="sla_due">Urgent SLA First</option>
          </select>

          <label className="flex items-center gap-1.5 text-xs text-muted hover:text-ink font-semibold select-none cursor-pointer border border-border bg-bg px-2.5 py-1.5 rounded-lg transition-colors">
            <input
              type="checkbox"
              checked={showCancelledAndArchived}
              onChange={(e) => setShowCancelledAndArchived(e.target.checked)}
              className="rounded border-border text-accent focus:ring-accent w-3.5 h-3.5"
            />
            <span>Show Cancelled/Archived</span>
          </label>
        </div>
      </div>

      {/* Queue Table */}
      <div className="bg-surface border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted font-mono uppercase text-[11px] bg-bg/50">
                <th className="py-3 px-4">Ticket #</th>
                <th className="py-3 px-4">Title & Requester</th>
                <th className="py-3 px-4">Type / Team</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">SLA State</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted">
                    No tickets match the current queue filters.
                  </td>
                </tr>
              ) : (
                sortedTickets.map((t) => {
                  const isEscalated = t.status === 'escalated';
                  return (
                    <tr
                      key={t.id}
                      className={`transition-colors group ${
                        isEscalated ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-bg/40'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-accent">
                        <Link href={`/tickets/${t.id}`} className="hover:underline">
                          {t.ticket_number}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/tickets/${t.id}`}
                            className="font-medium text-ink group-hover:text-accent transition-colors block max-w-xs truncate"
                          >
                            {t.title}
                          </Link>
                          {t.cancellation_requested && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-warning border border-amber-200 uppercase tracking-wide">
                              ⚠️ Cancellation Requested
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-muted block">
                          by {t.requester ? `${t.requester.full_name} (${t.requester.team || 'Employee'})` : 'Removed user'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="capitalize font-mono text-ink block">{t.type.replace('_', ' ')}</span>
                        <span className="text-[11px] text-subtle block">{t.team || 'IT Support (L1)'}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="py-3.5 px-4 text-muted font-medium">
                        {t.assignee?.full_name || (
                          <span className="text-subtle font-mono italic">Unassigned</span>
                        )}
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
                          Triage <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
