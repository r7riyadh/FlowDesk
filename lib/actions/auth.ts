'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { redirect } from 'next/navigation';

export async function loginWithEmail(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Please enter both email and password.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const role = profile?.role || 'employee';
    if (role === 'employee') redirect('/my');
    else if (role === 'l1_agent' || role === 'l2_technician') redirect('/queue');
    else redirect('/dashboard');
  }

  redirect('/my');
}

export async function loginAsDemoRole(email: string, targetRole: string = 'employee') {
  const supabase = await createClient();

  // Attempt 1: Standard sign in
  let { error: signInErr } = await supabase.auth.signInWithPassword({
    email,
    password: 'FlowDesk!2026',
  });

  // Attempt 2: If sign in fails, auto-provision user using Admin Service Role
  if (signInErr) {
    try {
      const adminSupabase = createAdminClient();
      
      // Create user if not exists or update password
      const { data: newUser } = await adminSupabase.auth.admin.createUser({
        email,
        password: 'FlowDesk!2026',
        email_confirm: true,
        user_metadata: { full_name: email.split('@')[0], role: targetRole },
      }).catch(() => ({ data: { user: null } }));

      if (newUser?.user) {
        await adminSupabase.from('profiles').upsert({
          id: newUser.user.id,
          email,
          full_name: email.split('@')[0],
          role: targetRole as any,
        });
      }

      // Retry sign in
      const retryResult = await supabase.auth.signInWithPassword({
        email,
        password: 'FlowDesk!2026',
      });
      signInErr = retryResult.error;
    } catch (e: any) {
      return { error: e.message || 'Auto-provisioning demo user failed' };
    }
  }

  if (signInErr) {
    return { error: signInErr.message };
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const role = profile?.role || targetRole || 'employee';
    if (role === 'employee') redirect('/my');
    else if (role === 'l1_agent' || role === 'l2_technician') redirect('/queue');
    else redirect('/dashboard');
  }

  redirect('/my');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
