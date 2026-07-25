'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { KeyRound, Mail, ArrowRight, AlertCircle, Loader2, Info } from 'lucide-react';

export function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inactivityMsg, setInactivityMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const reason = params.get('reason');
      if (reason === 'inactivity') {
        setInactivityMsg('You have been signed out due to inactivity.');
      } else if (reason === 'session_expired') {
        setInactivityMsg('Your session has expired. Please sign in again.');
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (!email || !password) {
      setError('Please enter both email and password.');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data, error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authErr || !data?.user) {
        setError(authErr?.message || 'Invalid email or password.');
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      const userRole = profile?.role || 'employee';
      let dest = '/my';
      if (userRole === 'l1_agent' || userRole === 'l2_technician') dest = '/queue';
      else if (userRole === 'manager' || userRole === 'admin') dest = '/dashboard';

      window.location.assign(dest);
    } catch (err: any) {
      setError(err?.message || 'Login failed');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {inactivityMsg && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-amber-800 text-xs">
          <Info className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{inactivityMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-danger text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="eyebrow block mb-1">Work Email</label>
        <div className="relative">
          <Mail className="w-4 h-4 text-subtle absolute left-3 top-3" />
          <input
            type="email"
            name="email"
            required
            placeholder="employee@flowdesk.demo"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>

      <div>
        <label className="eyebrow block mb-1">Password</label>
        <div className="relative">
          <KeyRound className="w-4 h-4 text-subtle absolute left-3 top-3" />
          <input
            type="password"
            name="password"
            required
            placeholder="••••••••"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 bg-ink hover:bg-ink-strong text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-all shadow-sm disabled:opacity-50 cursor-pointer"
      >
        {loading ? <Loader2 className="w-4 h-4 text-accent animate-spin" /> : <ArrowRight className="w-4 h-4 text-accent" />}
        <span>{loading ? 'Signing In...' : 'Sign In'}</span>
      </button>
    </form>
  );
}
