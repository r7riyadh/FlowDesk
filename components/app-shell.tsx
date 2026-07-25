'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Profile } from '@/lib/types';
import { RoleBadge } from '@/components/ui/badges';
import { signOut } from '@/lib/actions/auth';
import { SessionTimeout } from '@/components/session-timeout';
import {
  LayoutDashboard,
  Ticket as TicketIcon,
  PlusCircle,
  ListTodo,
  ShieldCheck,
  LogOut,
  Headphones,
  User,
  Loader2,
} from 'lucide-react';

interface AppShellProps {
  profile: Profile;
  children: React.ReactNode;
}

export function AppShell({ profile, children }: AppShellProps) {
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);

  const handleLinkClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.metaKey || e.ctrlKey) return;
    
    let target = e.target as HTMLElement;
    while (target && target !== e.currentTarget) {
      if (target.tagName === 'A') {
        const href = target.getAttribute('href');
        const targetAttr = target.getAttribute('target');
        
        if (
          href && 
          !href.startsWith('#') && 
          !href.startsWith('mailto:') && 
          !href.startsWith('tel:') &&
          targetAttr !== '_blank' &&
          href !== pathname
        ) {
          setIsNavigating(true);
        }
        break;
      }
      target = target.parentElement as HTMLElement;
    }
  };

  const navItems = [
    {
      label: 'My Tickets',
      href: '/my',
      icon: TicketIcon,
      roles: ['employee', 'l1_agent', 'l2_technician', 'manager', 'admin'],
    },
    {
      label: 'Agent Queue',
      href: '/queue',
      icon: ListTodo,
      roles: ['l1_agent', 'l2_technician', 'manager', 'admin'],
    },
    {
      label: 'SLA Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      roles: ['manager', 'admin'],
    },
    {
      label: 'Admin Panel',
      href: '/admin',
      icon: ShieldCheck,
      roles: ['admin'],
    },
  ];

  const allowedNavs = navItems.filter((item) => item.roles.includes(profile.role));

  const getBreadcrumb = () => {
    if (pathname === '/my') return 'Employee Portal / Tickets';
    if (pathname === '/queue') return 'Support Queue / All Tickets';
    if (pathname === '/dashboard') return 'Management / SLA Dashboard & Metrics';
    if (pathname === '/admin') return 'Administration / User Roles & SLA Policies';
    if (pathname === '/tickets/new') return 'Tickets / Create New Request';
    if (pathname.startsWith('/tickets/')) return 'Tickets / Detail View';
    return 'FlowDesk ITSM';
  };

  return (
    <div onClick={handleLinkClick} className="flex min-h-dvh gap-4 p-4 max-w-[1600px] mx-auto bg-bg flex-col md:flex-row">
      {/* Floating Left Rail Navigation */}
      <aside className="w-full md:w-64 bg-surface border border-border rounded-xl shadow-sm p-4 flex flex-col shrink-0 sticky top-4 h-[calc(100dvh-2rem)] overflow-y-auto">
        <div>
          {/* Logo & Brand Header */}
          <div className="flex items-center gap-3 px-2 py-3 mb-6 border-b border-border">
            <div className="w-9 h-9 rounded-lg bg-ink flex items-center justify-center text-white shadow-sm">
              <Headphones className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h1 className="font-sans font-bold text-lg text-ink leading-tight tracking-tight">FlowDesk</h1>
              <p className="eyebrow text-[10px]">IT Service Desk</p>
            </div>
          </div>

          {/* New Ticket CTA */}
          <Link
            href="/tickets/new"
            className="w-full flex items-center justify-center gap-2 bg-ink hover:bg-ink-strong text-white font-medium text-sm py-2.5 px-4 rounded-lg transition-all shadow-sm mb-6"
          >
            <PlusCircle className="w-4 h-4 text-accent" />
            <span>New Ticket</span>
          </Link>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {allowedNavs.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-bg text-accent font-semibold border border-border'
                      : 'text-muted hover:text-ink hover:bg-bg'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-accent' : 'text-subtle'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="mt-auto pt-4 border-t border-border space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-bg border border-border flex items-center justify-center text-muted font-mono text-xs font-semibold">
              {profile.full_name?.charAt(0) || <User className="w-4 h-4" />}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-ink truncate">{profile.full_name}</p>
              <p className="text-[11px] text-muted truncate">{profile.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between px-2">
            <RoleBadge role={profile.role} />
            <form action={signOut}>
              <button
                type="submit"
                className="p-1.5 rounded-md text-subtle hover:text-danger hover:bg-bg transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 flex flex-col gap-4">
        {/* Top Header Bar */}
        <header className="bg-surface border border-border rounded-xl shadow-sm px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-4 z-20 bg-white">
          <div>
            <span className="eyebrow">{getBreadcrumb()}</span>
            <h2 className="text-xl font-extrabold text-ink tracking-tight mt-0.5">
              {pathname === '/my' && 'My Tickets'}
              {pathname === '/queue' && 'Agent Service Queue'}
              {pathname === '/dashboard' && 'ITSM SLA & Metrics Dashboard'}
              {pathname === '/admin' && 'System Administration'}
              {pathname === '/tickets/new' && 'Log an IT Request'}
              {pathname.startsWith('/tickets/') && pathname !== '/tickets/new' && 'Ticket Details & Audit Timeline'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <span className="text-xs font-mono text-muted block">Current Time</span>
              <span className="text-xs font-mono font-semibold text-ink">
                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </header>

        {/* Page Content Viewport */}
        <div className="flex-1 relative min-h-[200px]">
          {isNavigating && (
            <>
              {/* Sleek laser scan loading bar at the top of the content viewport */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-accent/10 overflow-hidden z-30 rounded-t-lg">
                <div className="h-full bg-accent animate-loading-bar" />
              </div>
              {/* Transparent glass backdrop overlay with centered spinner */}
              <div className="absolute inset-0 bg-surface/40 backdrop-blur-[0.5px] flex items-center justify-center z-20 rounded-xl transition-all duration-300">
                <div className="bg-surface border border-border shadow-md rounded-xl p-4 flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-accent animate-spin" />
                  <span className="text-xs font-semibold text-ink">Loading page data...</span>
                </div>
              </div>
            </>
          )}
          {children}
          <SessionTimeout />
        </div>
      </main>
    </div>
  );
}
