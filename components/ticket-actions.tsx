'use client';

import React, { useState } from 'react';
import { Ticket, Profile } from '@/lib/types';
import {
  addTicketComment,
  assignTicket,
  escalateTicket,
  updateTicketStatus,
  cancelTicket,
  requestTicketCancellation,
  archiveTicketAdmin,
} from '@/lib/actions/tickets';
import {
  UserCheck,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  PauseCircle,
  RotateCcw,
  MessageSquare,
  Loader2,
  AlertCircle,
  Trash2,
  Archive,
} from 'lucide-react';

interface TicketActionsProps {
  ticket: Ticket;
  userProfile: Profile;
  staffMembers: Profile[];
  l2Teams: string[];
}

export function TicketActions({ ticket, userProfile, staffMembers, l2Teams }: TicketActionsProps) {
  const [comment, setComment] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [escalateNote, setEscalateNote] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState(ticket.assigned_to || '');
  const [selectedL2Team, setSelectedL2Team] = useState(l2Teams[0] || 'Asset & Warranty (L2)');

  const [activeModal, setActiveModal] = useState<'assign' | 'escalate' | 'resolve' | 'cancel' | null>(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const role = userProfile.role;
  const isStaff = ['l1_agent', 'l2_technician', 'manager', 'admin'].includes(role);
  const isRequester = ticket.requester_id === userProfile.id;

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setLoading(true);
    setError(null);

    const res = await addTicketComment(ticket.id, comment);
    if (res.error) {
      setError(res.error);
    } else {
      setComment('');
    }
    setLoading(false);
  };

  const handleAssign = async () => {
    setLoading(true);
    setError(null);
    const res = await assignTicket(ticket.id, selectedAssignee || null);
    if (res.error) setError(res.error);
    else setActiveModal(null);
    setLoading(false);
  };

  const handleEscalate = async () => {
    setLoading(true);
    setError(null);
    const res = await escalateTicket(ticket.id, selectedL2Team, escalateNote);
    if (res.error) setError(res.error);
    else setActiveModal(null);
    setLoading(false);
  };

  const handleResolve = async () => {
    if (!resolutionNote.trim()) {
      setError('Resolution note is required when resolving a ticket');
      return;
    }
    setLoading(true);
    setError(null);
    const res = await updateTicketStatus(ticket.id, 'resolved', resolutionNote);
    if (res.error) setError(res.error);
    else setActiveModal(null);
    setLoading(false);
  };

  const handleStatusClick = async (status: 'on_hold' | 'closed' | 'reopened') => {
    setLoading(true);
    setError(null);
    const res = await updateTicketStatus(ticket.id, status);
    if (res.error) setError(res.error);
    setLoading(false);
  };

  const handleCancelTicket = async () => {
    setLoading(true);
    setError(null);
    const res = await cancelTicket(ticket.id, cancellationReason);
    if (res.error) {
      setError(res.error);
    } else {
      setCancellationReason('');
      setActiveModal(null);
    }
    setLoading(false);
  };

  const handleRequestCancellation = async () => {
    if (!confirm('Are you sure you want to request cancellation for this ticket?')) return;
    setLoading(true);
    setError(null);
    const res = await requestTicketCancellation(ticket.id);
    if (res.error) setError(res.error);
    setLoading(false);
  };

  const handleArchiveTicket = async () => {
    if (!confirm('Are you sure you want to delete (archive) this ticket? This action is logged.')) {
      return;
    }
    setLoading(true);
    setError(null);
    const res = await archiveTicketAdmin(ticket.id);
    if (res.error) setError(res.error);
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-danger text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Role-Gated Action Toolbar */}
      <div className="bg-surface border border-border rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow">Available Lifecycle Actions</span>

        <div className="flex flex-wrap items-center gap-2">
          {/* Assign/Reassign */}
          {isStaff && (
            <button
              onClick={() => setActiveModal('assign')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-bg hover:bg-surface text-xs font-semibold text-ink transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5 text-accent" />
              <span>{ticket.assigned_to ? 'Reassign' : 'Assign Ticket'}</span>
            </button>
          )}

          {/* Escalate L1 -> L2 */}
          {(role === 'l1_agent' || role === 'manager' || role === 'admin') && ticket.status !== 'resolved' && (
            <button
              onClick={() => setActiveModal('escalate')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-bg hover:bg-surface text-xs font-semibold text-warning transition-colors"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Escalate L1→L2</span>
            </button>
          )}

          {/* On Hold */}
          {isStaff && ['new', 'in_progress', 'escalated'].includes(ticket.status) && (
            <button
              onClick={() => handleStatusClick('on_hold')}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-bg hover:bg-surface text-xs font-semibold text-muted transition-colors"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span>Put On Hold</span>
            </button>
          )}

          {/* Resolve */}
          {isStaff && ticket.status !== 'resolved' && ticket.status !== 'closed' && (
            <button
              onClick={() => setActiveModal('resolve')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Resolve Ticket</span>
            </button>
          )}

          {/* Close */}
          {isStaff && ticket.status === 'resolved' && (
            <button
              onClick={() => handleStatusClick('closed')}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink hover:bg-ink-strong text-white text-xs font-semibold transition-colors"
            >
              <XCircle className="w-3.5 h-3.5 text-subtle" />
              <span>Close Ticket</span>
            </button>
          )}

          {/* Reopen */}
          {(isRequester || isStaff) && ['resolved', 'closed'].includes(ticket.status) && (
            <button
              onClick={() => handleStatusClick('reopened')}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-danger transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reopen Ticket</span>
            </button>
          )}

          {/* Requester Unassigned Self-Cancellation */}
          {isRequester && ['new', 'reopened'].includes(ticket.status) && (
            <button
              onClick={() => {
                if (confirm('Are you sure you want to cancel this ticket?')) {
                  handleCancelTicket();
                }
              }}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-danger transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Ticket</span>
            </button>
          )}

          {/* Requester In-Progress Request Cancellation */}
          {isRequester && !['new', 'reopened', 'resolved', 'closed', 'cancelled'].includes(ticket.status) && !ticket.cancellation_requested && (
            <button
              onClick={handleRequestCancellation}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-warning transition-colors cursor-pointer"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Request Cancellation</span>
            </button>
          )}

          {/* Staff/Manager Cancellation */}
          {isStaff && !['resolved', 'closed', 'cancelled'].includes(ticket.status) && (
            <button
              onClick={() => setActiveModal('cancel')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-danger transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Ticket</span>
            </button>
          )}

          {/* Admin Hard-Delete (Archive) */}
          {role === 'admin' && !ticket.archived_at && (
            <button
              onClick={handleArchiveTicket}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Ticket (Archive)</span>
            </button>
          )}
        </div>
      </div>

      {/* Assign Modal */}
      {activeModal === 'assign' && (
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-xl shadow-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-ink">Assign Staff Member</h3>
            <div>
              <label className="eyebrow block mb-1">Select Assignee</label>
              <select
                value={selectedAssignee}
                onChange={(e) => setSelectedAssignee(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm"
              >
                <option value="">Unassigned</option>
                {staffMembers.map((staff) => (
                  <option key={staff.id} value={staff.id}>
                    {staff.full_name} ({staff.role.replace('_', ' ')})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-muted hover:bg-bg"
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-ink hover:bg-ink-strong text-white text-xs font-semibold"
              >
                {loading ? 'Saving...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Escalate Modal */}
      {activeModal === 'escalate' && (
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-xl shadow-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-ink">Escalate Ticket L1 → L2</h3>
            <div>
              <label className="eyebrow block mb-1">Target L2 Team</label>
              <select
                value={selectedL2Team}
                onChange={(e) => setSelectedL2Team(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm"
              >
                {l2Teams.map((team) => (
                  <option key={team} value={team}>
                    {team}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Escalation Reason / Handover Note</label>
              <textarea
                rows={3}
                value={escalateNote}
                onChange={(e) => setEscalateNote(e.target.value)}
                placeholder="Explain why L2 intervention is required..."
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-muted hover:bg-bg"
              >
                Cancel
              </button>
              <button
                onClick={handleEscalate}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-warning hover:bg-amber-600 text-white text-xs font-semibold"
              >
                {loading ? 'Escalating...' : 'Confirm Escalation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Modal */}
      {activeModal === 'resolve' && (
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-xl shadow-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-ink">Resolve Ticket</h3>
            <div>
              <label className="eyebrow block mb-1">Resolution Summary / Steps Taken *</label>
              <textarea
                rows={4}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Provide details on how the issue was fixed..."
                required
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-muted hover:bg-bg"
              >
                Cancel
              </button>
              <button
                onClick={handleResolve}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                {loading ? 'Resolving...' : 'Confirm Resolution'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {activeModal === 'cancel' && (
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-xl shadow-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <XCircle className="w-5 h-5 text-danger" />
              Cancel Ticket
            </h3>
            <div>
              <label className="eyebrow block mb-1">Reason for Cancellation *</label>
              <textarea
                rows={3}
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="Explain why this ticket is being cancelled (required)..."
                required
                className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-muted hover:bg-bg cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCancelTicket}
                disabled={loading || !cancellationReason.trim()}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Processing...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comment Form Composer */}
      <form onSubmit={handleCommentSubmit} className="bg-surface border border-border rounded-xl shadow-sm p-4 space-y-3">
        <label className="eyebrow block">Add Note / Discussion Comment</label>
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Type a message or update..."
          className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || !comment.trim()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink hover:bg-ink-strong text-white text-xs font-semibold transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5 text-accent" />}
            <span>Post Comment</span>
          </button>
        </div>
      </form>
    </div>
  );
}
