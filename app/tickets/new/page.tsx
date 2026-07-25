import React from 'react';
import { createClient } from '@/lib/supabase/server';
import { AppShell } from '@/components/app-shell';
import { TicketForm } from '@/components/ticket-form';
import { redirect } from 'next/navigation';

export default async function NewTicketPage() {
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

  // Fetch company hardware assets for asset picker
  const { data: assets } = await supabase
    .from('assets')
    .select('*')
    .order('asset_tag', { ascending: true });

  return (
    <AppShell profile={profile}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <span className="eyebrow">Service Desk Portal</span>
            <h2 className="text-xl font-extrabold text-ink tracking-tight">Submit IT Request or Incident</h2>
          </div>
        </div>

        <TicketForm assets={assets || []} />
      </div>
    </AppShell>
  );
}
