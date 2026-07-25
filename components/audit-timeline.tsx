import React from 'react';
import { TicketEvent } from '@/lib/types';
import { formatDistanceToNow, format } from 'date-fns';
import {
  MessageSquare,
  UserCheck,
  ArrowUpRight,
  CheckCircle,
  XCircle,
  RefreshCw,
  Clock,
  PlusCircle,
} from 'lucide-react';

interface AuditTimelineProps {
  events: TicketEvent[];
}

export function AuditTimeline({ events }: AuditTimelineProps) {
  const getEventIcon = (type: string) => {
    switch (type) {
      case 'created':
        return <PlusCircle className="w-4 h-4 text-accent" />;
      case 'assignment':
        return <UserCheck className="w-4 h-4 text-indigo-500" />;
      case 'escalation':
        return <ArrowUpRight className="w-4 h-4 text-warning" />;
      case 'comment':
        return <MessageSquare className="w-4 h-4 text-muted" />;
      case 'resolved':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'closed':
        return <XCircle className="w-4 h-4 text-muted" />;
      case 'reopened':
        return <RefreshCw className="w-4 h-4 text-danger" />;
      default:
        return <Clock className="w-4 h-4 text-subtle" />;
    }
  };

  return (
    <div className="bg-surface border border-border rounded-xl shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">
          Audit Log & Discussion Timeline ({events.length})
        </h3>
        <span className="text-xs font-mono text-subtle">Chronological Order</span>
      </div>

      {events.length === 0 ? (
        <p className="text-xs text-muted py-4">No audit events recorded yet.</p>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
          {events.map((ev) => {
            const eventDate = new Date(ev.created_at);
            return (
              <div key={ev.id} className="relative group">
                {/* Event Marker */}
                <div className="absolute -left-[31px] top-0.5 w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center shadow-sm">
                  {getEventIcon(ev.event_type)}
                </div>

                <div className="bg-bg border border-border rounded-lg p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {ev.actor?.full_name || 'System / User'}
                      </span>
                      <span className="text-[11px] font-mono text-subtle uppercase">
                        [{ev.event_type.replace('_', ' ')}]
                      </span>
                    </div>

                    <span
                      className="text-[11px] font-mono text-muted cursor-help"
                      title={format(eventDate, 'PPpp')}
                    >
                      {formatDistanceToNow(eventDate, { addSuffix: true })}
                    </span>
                  </div>

                  {/* Transition values */}
                  {(ev.from_value || ev.to_value) && (
                    <div className="text-xs font-mono text-muted bg-surface px-2.5 py-1 rounded border border-border inline-block">
                      {ev.from_value ? `${ev.from_value} → ` : ''}
                      <span className="text-ink font-semibold">{ev.to_value}</span>
                    </div>
                  )}

                  {/* Event Note / Comment */}
                  {ev.note && (
                    <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">
                      {ev.note}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
