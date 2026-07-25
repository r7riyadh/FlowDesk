'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { TicketType, TicketPriority, TicketStatus } from '../constants';

export async function createTicket(formData: {
  title: string;
  description: string;
  type: TicketType;
  category: string;
  priority: TicketPriority;
  team: string;
  asset_id?: string;
  details?: Record<string, any>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Authentication required' };
  }

  const { title, description, type, category, priority, team, asset_id, details } = formData;

  if (!title || !type) {
    return { error: 'Title and ticket type are required' };
  }

  // Insert ticket
  const { data: ticket, error: ticketErr } = await supabase
    .from('tickets')
    .insert({
      title,
      description,
      type,
      category,
      priority,
      team,
      requester_id: user.id,
      asset_id: asset_id || null,
      details: details || {},
    })
    .select()
    .single();

  if (ticketErr || !ticket) {
    return { error: ticketErr?.message || 'Failed to create ticket' };
  }

  // Insert created event into ticket_events
  await supabase.from('ticket_events').insert({
    ticket_id: ticket.id,
    actor_id: user.id,
    event_type: 'created',
    note: `Ticket created by requester (${type.replace('_', ' ')})`,
  });

  revalidatePath('/my');
  revalidatePath('/queue');
  return { success: true, ticketId: ticket.id };
}

export async function addTicketComment(ticketId: string, note: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !note.trim()) {
    return { error: 'Comment note is required' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  // If staff comment, check and touch first_response_at
  const isStaff = ['l1_agent', 'l2_technician', 'manager', 'admin'].includes(profile?.role || '');
  if (isStaff) {
    const { data: currentTicket } = await supabase
      .from('tickets')
      .select('first_response_at')
      .eq('id', ticketId)
      .single();

    if (currentTicket && !currentTicket.first_response_at) {
      await supabase
        .from('tickets')
        .update({ first_response_at: new Date().toISOString() })
        .eq('id', ticketId);
    }
  }

  const { error } = await supabase.from('ticket_events').insert({
    ticket_id: ticketId,
    actor_id: user.id,
    event_type: 'comment',
    note,
  });

  if (error) return { error: error.message };

  revalidatePath(`/tickets/${ticketId}`);
  return { success: true };
}

export async function assignTicket(ticketId: string, assigneeId: string | null) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Authentication required' };

  const { data: currentTicket } = await supabase
    .from('tickets')
    .select('assigned_to, status, first_response_at')
    .eq('id', ticketId)
    .single();

  const { data: assigneeProfile } = assigneeId
    ? await supabase.from('profiles').select('full_name').eq('id', assigneeId).single()
    : { data: null };

  const updatePayload: Record<string, any> = {
    assigned_to: assigneeId,
    status: currentTicket?.status === 'new' ? 'in_progress' : currentTicket?.status,
  };

  if (!currentTicket?.first_response_at) {
    updatePayload.first_response_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from('tickets')
    .update(updatePayload)
    .eq('id', ticketId);

  if (error) return { error: error.message };

  await supabase.from('ticket_events').insert({
    ticket_id: ticketId,
    actor_id: user.id,
    event_type: 'assignment',
    from_value: currentTicket?.assigned_to || 'Unassigned',
    to_value: assigneeId ? assigneeProfile?.full_name || assigneeId : 'Unassigned',
    note: assigneeId ? `Assigned to ${assigneeProfile?.full_name}` : 'Unassigned ticket',
  });

  revalidatePath(`/tickets/${ticketId}`);
  revalidatePath('/queue');
  return { success: true };
}

export async function escalateTicket(ticketId: string, targetTeam: string, note: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Authentication required' };

  const { data: currentTicket } = await supabase
    .from('tickets')
    .select('team, status')
    .eq('id', ticketId)
    .single();

  const { error } = await supabase
    .from('tickets')
    .update({
      status: 'escalated',
      team: targetTeam,
      assigned_to: null, // Clear assignee so L2 team pool can pick it up
    })
    .eq('id', ticketId);

  if (error) return { error: error.message };

  await supabase.from('ticket_events').insert({
    ticket_id: ticketId,
    actor_id: user.id,
    event_type: 'escalation',
    from_value: currentTicket?.team || 'IT Support (L1)',
    to_value: targetTeam,
    note: note || `Escalated to ${targetTeam}`,
  });

  revalidatePath(`/tickets/${ticketId}`);
  revalidatePath('/queue');
  return { success: true };
}

export async function updateTicketStatus(ticketId: string, newStatus: TicketStatus, note?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Authentication required' };

  const { data: currentTicket } = await supabase
    .from('tickets')
    .select('status, reopened_count')
    .eq('id', ticketId)
    .single();

  const updateData: Record<string, any> = { status: newStatus };
  const nowStr = new Date().toISOString();

  if (newStatus === 'resolved') {
    updateData.resolved_at = nowStr;
  } else if (newStatus === 'closed') {
    updateData.closed_at = nowStr;
  } else if (newStatus === 'reopened') {
    updateData.reopened_count = (currentTicket?.reopened_count || 0) + 1;
    updateData.resolved_at = null;
    updateData.closed_at = null;
    updateData.status = 'reopened';
  }

  const { error } = await supabase
    .from('tickets')
    .update(updateData)
    .eq('id', ticketId);

  if (error) return { error: error.message };

  let eventType = 'status_change';
  if (['resolved', 'closed', 'reopened'].includes(newStatus)) {
    eventType = newStatus;
  }

  await supabase.from('ticket_events').insert({
    ticket_id: ticketId,
    actor_id: user.id,
    event_type: eventType,
    from_value: currentTicket?.status,
    to_value: newStatus,
    note: note || `Status updated to ${newStatus.replace('_', ' ')}`,
  });

  revalidatePath(`/tickets/${ticketId}`);
  revalidatePath('/queue');
  revalidatePath('/my');
  revalidatePath('/dashboard');
  return { success: true };
}

export async function cancelTicket(ticketId: string, reason: string) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'Authentication required' };

    // Get current ticket details and user profile
    const { data: ticket } = await supabase
      .from('tickets')
      .select('requester_id, status')
      .eq('id', ticketId)
      .single();

    if (!ticket) return { error: 'Ticket not found' };

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    const role = profile?.role || 'employee';
    const isStaff = ['l1_agent', 'l2_technician', 'manager', 'admin'].includes(role);

    // Rule validation:
    // Requesters can only cancel if they are the requester AND status is 'new' or 'reopened' (or not yet in_progress)
    if (!isStaff) {
      if (ticket.requester_id !== user.id) {
        return { error: 'You can only cancel your own tickets.' };
      }
      if (ticket.status !== 'new' && ticket.status !== 'reopened') {
        return { error: 'In-progress or resolved tickets cannot be cancelled by the requester. Please request cancellation instead.' };
      }
    } else {
      // Agents/Managers can cancel a ticket they handle (with a required reason)
      if (!reason.trim()) {
        return { error: 'A cancellation reason is required for staff cancellations.' };
      }
    }

    const { error } = await supabase
      .from('tickets')
      .update({
        status: 'cancelled',
        cancellation_reason: reason.trim() || 'Cancelled by requester',
        cancelled_by: user.id,
        cancelled_at: new Date().toISOString(),
        cancellation_requested: false, // Reset request flag
      })
      .eq('id', ticketId);

    if (error) return { error: error.message };

    // Insert cancellation event
    await supabase.from('ticket_events').insert({
      ticket_id: ticketId,
      actor_id: user.id,
      event_type: 'cancelled',
      from_value: ticket.status,
      to_value: 'cancelled',
      note: reason.trim() ? `Ticket cancelled: ${reason.trim()}` : 'Ticket cancelled by requester',
    });

    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath('/queue');
    revalidatePath('/my');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}

export async function requestTicketCancellation(ticketId: string) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'Authentication required' };

    const { data: ticket } = await supabase
      .from('tickets')
      .select('requester_id, status')
      .eq('id', ticketId)
      .single();

    if (!ticket) return { error: 'Ticket not found' };

    if (ticket.requester_id !== user.id) {
      return { error: 'You can only request cancellation for your own tickets.' };
    }

    const { error } = await supabase
      .from('tickets')
      .update({
        cancellation_requested: true,
      })
      .eq('id', ticketId);

    if (error) return { error: error.message };

    // Insert cancellation request event
    await supabase.from('ticket_events').insert({
      ticket_id: ticketId,
      actor_id: user.id,
      event_type: 'cancellation_requested',
      note: 'Cancellation requested by requester',
    });

    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath('/queue');
    revalidatePath('/my');
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}

export async function archiveTicketAdmin(ticketId: string) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'Authentication required' };

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return { error: 'Only administrators can archive/delete tickets.' };
    }

    const { error } = await supabase
      .from('tickets')
      .update({
        archived_at: new Date().toISOString(),
      })
      .eq('id', ticketId);

    if (error) return { error: error.message };

    // Insert archived event
    await supabase.from('ticket_events').insert({
      ticket_id: ticketId,
      actor_id: user.id,
      event_type: 'archived',
      note: 'Ticket archived by administrator',
    });

    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath('/queue');
    revalidatePath('/my');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}
