'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { ShieldAlert, Clock, LogOut } from 'lucide-react';

const IDLE_TIMEOUT_SECONDS = 15 * 60; // 15 minutes of inactivity
const WARNING_SECONDS = 60; // Show warning modal for the final 60 seconds

export function SessionTimeout() {
  const [showWarning, setShowWarning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(WARNING_SECONDS);
  const supabase = createClient();

  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Function to handle logout
  const handleLogout = async (reason: 'inactivity' | 'manual' = 'inactivity') => {
    // Clear cookie values before signing out to make tab-close/expire immediate
    try {
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const eqPos = cookie.indexOf('=');
        const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
        if (name.includes('auth-token') || name.startsWith('sb-')) {
          document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; domain=${window.location.hostname}`;
          document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;`;
        }
      }
      window.sessionStorage.clear();
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Error logging out:', err);
    }
    window.location.assign(`/login?reason=${reason}`);
  };

  // Reset the main idle timer
  const resetIdleTimer = () => {
    lastActivityRef.current = Date.now();
    
    if (showWarning) {
      setShowWarning(false);
      setSecondsRemaining(WARNING_SECONDS);
    }

    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

    // Set timer to trigger warning 60 seconds before full timeout
    const timeToWarning = (IDLE_TIMEOUT_SECONDS - WARNING_SECONDS) * 1000;
    idleTimerRef.current = setTimeout(() => {
      setShowWarning(true);
    }, timeToWarning);
  };

  // Set up listeners for user activity to keep the session alive
  useEffect(() => {
    const handleActivity = () => {
      // Avoid excessive resets, throttle activity updates to once every 2 seconds
      if (Date.now() - lastActivityRef.current > 2000) {
        resetIdleTimer();
      }
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach(event => window.addEventListener(event, handleActivity));
    
    // Initial start
    resetIdleTimer();

    return () => {
      events.forEach(event => window.removeEventListener(event, handleActivity));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [showWarning]);

  // Handle countdown logic when the warning dialog is visible
  useEffect(() => {
    if (showWarning) {
      setSecondsRemaining(WARNING_SECONDS);
      
      countdownTimerRef.current = setInterval(() => {
        setSecondsRemaining(prev => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current!);
            handleLogout('inactivity');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [showWarning]);

  // Tab Close / Window Unload session clearing handler
  useEffect(() => {
    const handleTabClose = () => {
      // Clear cookies immediately on browser tab close to enforce tab-close logout
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const eqPos = cookie.indexOf('=');
        const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
        if (name.includes('auth-token') || name.startsWith('sb-')) {
          document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; domain=${window.location.hostname}`;
          document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;`;
        }
      }
      window.sessionStorage.clear();
    };

    window.addEventListener('beforeunload', handleTabClose);
    return () => {
      window.removeEventListener('beforeunload', handleTabClose);
    };
  }, []);

  if (!showWarning) return null;

  const percentageLeft = (secondsRemaining / WARNING_SECONDS) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-md transition-all duration-300">
      <div className="bg-surface border border-border rounded-2xl shadow-xl w-full max-w-md p-6 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Warning visual scanning line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-red-100">
          <div 
            className="h-full bg-danger transition-all duration-1000 ease-linear"
            style={{ width: `${percentageLeft}%` }}
          />
        </div>

        <div className="flex gap-4">
          <div className="p-3 bg-red-50 text-danger rounded-xl shrink-0 h-12 w-12 flex items-center justify-center border border-red-100">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          </div>
          <div className="space-y-1.5 w-full">
            <h4 className="text-sm font-extrabold text-ink tracking-tight">Security Timeout Warning</h4>
            <p className="text-xs text-subtle leading-relaxed">
              Your FlowDesk session is about to expire due to inactivity. You will be signed out in:
            </p>
            
            <div className="flex items-center gap-2 my-3 py-2 px-3 bg-surface-subtle border border-border rounded-lg text-ink font-mono text-sm font-bold w-fit">
              <Clock className="w-4 h-4 text-accent animate-spin" style={{ animationDuration: '6s' }} />
              <span>{secondsRemaining} seconds</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
          <button
            onClick={() => handleLogout('manual')}
            className="flex items-center gap-2 border border-red-200 hover:bg-red-50 text-danger font-medium text-xs py-2 px-4 rounded-lg transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out Now</span>
          </button>
          
          <button
            onClick={resetIdleTimer}
            className="bg-ink hover:bg-ink-strong text-white font-medium text-xs py-2 px-4 rounded-lg transition-all shadow-sm"
          >
            Keep Me Signed In
          </button>
        </div>
      </div>
    </div>
  );
}
