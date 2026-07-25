'use client';

import React, { useEffect, useState } from 'react';
import { formatDistanceToNow, isAfter } from 'date-fns';
import { AlertTriangle, Clock, CheckCircle2 } from 'lucide-react';

interface SlaBadgeProps {
  slaDueAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export function SlaBadge({ slaDueAt, resolvedAt, createdAt }: SlaBadgeProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!slaDueAt) return null;

  const due = new Date(slaDueAt);
  const created = new Date(createdAt);

  // If resolved
  if (resolvedAt) {
    const resolved = new Date(resolvedAt);
    const met = resolved <= due;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border ${
        met 
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
          : 'bg-red-50 border-red-200 text-red-700'
      }`}>
        {met ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
        {met ? 'SLA Met' : 'SLA Breached'}
      </span>
    );
  }

  // Open ticket SLA calculation
  if (!mounted) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-bg border border-border text-muted">
        <Clock className="w-3.5 h-3.5" />
        Calculating...
      </span>
    );
  }

  const now = new Date();
  const isBreached = isAfter(now, due);

  const totalWindowMs = due.getTime() - created.getTime();
  const remainingMs = due.getTime() - now.getTime();
  const percentRemaining = totalWindowMs > 0 ? (remainingMs / totalWindowMs) * 100 : 0;
  const isAtRisk = !isBreached && percentRemaining < 25;

  if (isBreached) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-red-50 border border-red-200 text-red-700 animate-pulse">
        <AlertTriangle className="w-3.5 h-3.5 text-danger" />
        Breached {formatDistanceToNow(due, { addSuffix: true })}
      </span>
    );
  }

  if (isAtRisk) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-amber-50 border border-amber-200 text-amber-800">
        <Clock className="w-3.5 h-3.5 text-warning" />
        At Risk ({formatDistanceToNow(due)} left)
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-emerald-50 border border-emerald-200 text-emerald-800">
      <Clock className="w-3.5 h-3.5 text-success" />
      Due in {formatDistanceToNow(due)}
    </span>
  );
}
