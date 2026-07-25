import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/app-shell';
import { AdminPanel } from '@/components/admin-panel';
import { redirect } from 'next/navigation';

export default async function AdminPage() {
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

  // Check Admin role
  if (profile.role !== 'admin') {
    redirect('/dashboard');
  }

  // Fetch profiles for directory
  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .order('full_name', { ascending: true });

  // Fetch SLA policies
  const { data: slaPolicies } = await supabase
    .from('sla_policies')
    .select('*')
    .order('response_minutes', { ascending: true });

  // Fetch teams list
  const { data: teamsList } = await supabase
    .from('teams')
    .select('name')
    .order('name', { ascending: true });

  const teams = (teamsList || []).map(t => t.name);

  return (
    <AppShell profile={profile}>
      <AdminPanel
        profiles={profiles || []}
        slaPolicies={slaPolicies || []}
        teams={teams}
      />
    </AppShell>
  );
}
