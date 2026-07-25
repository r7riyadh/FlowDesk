'use client';

import React, { useState } from 'react';
import { DEMO_ACCOUNTS } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import { UserCheck, Loader2, ArrowRight, AlertCircle } from 'lucide-react';

export function QuickDemoLogin() {
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDemoClick = async (e: React.MouseEvent, email: string, role: string) => {
    e.preventDefault();
    e.stopPropagation();
    setLoadingRole(role);
    setError(null);

    try {
      const supabase = createClient();

      // 1. Sign in via client SDK
      const { data, error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password: 'FlowDesk!2026',
      });

      if (authErr || !data?.user) {
        setError(authErr?.message || 'Authentication failed');
        setLoadingRole(null);
        return;
      }

      // 2. Fetch user profile role to determine destination
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      const userRole = profile?.role || role || 'employee';
      let dest = '/my';
      if (userRole === 'l1_agent' || userRole === 'l2_technician') dest = '/queue';
      else if (userRole === 'manager' || userRole === 'admin') dest = '/dashboard';

      // 3. Navigate cleanly to destination
      window.location.assign(dest);
    } catch (err: any) {
      setError(err?.message || 'Login failed');
      setLoadingRole(null);
    }
  };

  return (
    <div className="bg-surface rounded-xl border border-border p-6 shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <UserCheck className="w-4 h-4 text-accent" />
        <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-medium">Quick Demo Login</h3>
      </div>
      <p className="text-xs text-muted">
        Click any role below to instantly log in as a pre-seeded test account:
      </p>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-danger text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5">
        {DEMO_ACCOUNTS.map((account) => {
          const isLoading = loadingRole === account.role;
          return (
            <button
              key={account.role}
              type="button"
              onClick={(e) => handleDemoClick(e, account.email, account.role)}
              disabled={loadingRole !== null}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-bg hover:bg-surface hover:border-accent transition-all text-left group disabled:opacity-50 cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                    {account.label}
                  </span>
                  <span className="font-mono text-[11px] text-muted">({account.email})</span>
                </div>
                <p className="text-xs text-muted mt-0.5">{account.desc}</p>
              </div>

              {isLoading ? (
                <Loader2 className="w-4 h-4 text-accent animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4 text-subtle group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
