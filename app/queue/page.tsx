import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/app-shell';
import { QueueTable } from '@/components/queue-table';
import { redirect } from 'next/navigation';

export default async function QueuePage() {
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

  // Check RBAC permission for Queue (L1, L2, Manager, Admin)
  if (profile.role === 'employee') {
    redirect('/my');
  }

  // Fetch all tickets for staff queue
  const { data: tickets } = await supabase
    .from('tickets')
    .select(`
      *,
      requester:profiles!tickets_requester_id_fkey(full_name, email, team),
      assignee:profiles!tickets_assigned_to_fkey(full_name, email)
    `)
    .order('created_at', { ascending: false });

  return (
    <AppShell profile={profile}>
      <QueueTable tickets={tickets || []} userRole={profile.role} />
    </AppShell>
  );
}
