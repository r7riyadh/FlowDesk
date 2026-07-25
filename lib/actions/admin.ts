'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
import { UserRole, TicketPriority } from '../constants';

export async function updateUserRole(userId: string, newRole: UserRole) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: 'Authentication required' };

    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (adminProfile?.role !== 'admin') {
      return { error: 'Only administrators can manage roles.' };
    }

    // Safety check: Don't allow demoting the last remaining admin
    if (newRole !== 'admin') {
      const { data: targetProfile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (targetProfile?.role === 'admin') {
        const { count } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'admin');

        if (count !== null && count <= 1) {
          return { error: 'Operation blocked: You cannot demote the last remaining administrator.' };
        }
      }
    }

    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) return { error: error.message };

    revalidatePath('/admin');
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}

export async function updateUserTeam(userId: string, newTeam: string | null) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: 'Authentication required' };

    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (adminProfile?.role !== 'admin') {
      return { error: 'Only administrators can manage user teams.' };
    }

    const { error } = await supabase
      .from('profiles')
      .update({ team: newTeam || null })
      .eq('id', userId);

    if (error) return { error: error.message };

    revalidatePath('/admin');
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}

export async function deleteUser(userId: string) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: 'Authentication required' };

    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (adminProfile?.role !== 'admin') {
      return { error: 'Only administrators can delete user accounts.' };
    }

    // Guard 1: Cannot delete own account
    if (userId === user.id) {
      return { error: 'Operation blocked: You cannot delete your own administrator account.' };
    }

    // Guard 2: Cannot delete target if they are the last remaining admin
    const { data: targetProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (targetProfile?.role === 'admin') {
      const { count } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'admin');

      if (count !== null && count <= 1) {
        return { error: 'Operation blocked: You cannot delete the last remaining administrator account.' };
      }
    }

    // Delete via service role client
    const adminSupabase = createAdminClient();
    const { error: delErr } = await adminSupabase.auth.admin.deleteUser(userId);

    if (delErr) {
      return { error: delErr.message };
    }

    revalidatePath('/admin');
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}

export async function updateSlaPolicy(priority: TicketPriority, responseMinutes: number, resolveMinutes: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return { error: 'Authentication required' };

  const { data: adminProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (adminProfile?.role !== 'admin') {
    return { error: 'Only administrators can configure SLA policies.' };
  }

  const { error } = await supabase
    .from('sla_policies')
    .upsert({
      priority,
      response_minutes: responseMinutes,
      resolve_minutes: resolveMinutes,
    });

  if (error) return { error: error.message };

  revalidatePath('/admin');
  return { success: true };
}

export async function resetDemoData() {
  try {
    const adminSupabase = createAdminClient();

    // Clear existing tickets and ticket events
    await adminSupabase.from('ticket_events').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await adminSupabase.from('tickets').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    // Trigger external seed runner or seed logic
    const { seedDatabase } = await import('@/scripts/seed-logic');
    await seedDatabase(adminSupabase);

    revalidatePath('/dashboard');
    revalidatePath('/queue');
    revalidatePath('/my');
    revalidatePath('/admin');
    return { success: true, message: 'Demo data has been successfully reset!' };
  } catch (err: any) {
    return { error: err?.message || 'Failed to reset demo data' };
  }
}

export async function createUserAdmin(
  fullName: string,
  email: string,
  role: UserRole,
  team: string | null,
  password: string
) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: 'Authentication required' };

    const { data: adminProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (adminProfile?.role !== 'admin') {
      return { error: 'Only administrators can create new users.' };
    }

    // 1. Check if email is already in use in public.profiles
    const { data: existingUser } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email.toLowerCase())
      .maybeSingle();

    if (existingUser) {
      return { error: `A user with the email address "${email}" already exists.` };
    }

    const adminSupabase = createAdminClient();

    // 2. Call service role createUser
    const { data: newAuthUser, error: createErr } = await adminSupabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role },
    });

    if (createErr || !newAuthUser?.user) {
      return { error: createErr?.message || 'Failed to create auth user' };
    }

    // 3. Upsert the profile (to handle case where database trigger has or has not run yet)
    const { error: upsertErr } = await adminSupabase
      .from('profiles')
      .upsert({
        id: newAuthUser.user.id,
        email: email.toLowerCase(),
        full_name: fullName,
        role,
        team: team || null,
      });

    if (upsertErr) {
      return { error: `Auth account created but profile setup failed: ${upsertErr.message}` };
    }

    revalidatePath('/admin');
    return { success: true };
  } catch (err: any) {
    return { error: err?.message || String(err) };
  }
}
