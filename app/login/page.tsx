import React from 'react';
import { QuickDemoLogin } from '@/components/quick-demo-login';
import { LoginForm } from '@/components/login-form';
import { Headphones, Github, Info } from 'lucide-react';

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-bg flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-ink text-white flex items-center justify-center mx-auto shadow-md">
            <Headphones className="w-6 h-6 text-accent" />
          </div>
          <h1 className="font-sans text-2xl font-extrabold text-ink tracking-tight">FlowDesk ITSM</h1>
          <p className="eyebrow text-xs">Enterprise IT Service Desk SLA & Incident Platform</p>
        </div>

        {/* Public Demo Info Box */}
        <div className="bg-surface border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-accent shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-ink tracking-tight">Public Interactive Demo</h4>
              <p className="text-[11px] text-subtle leading-relaxed">
                This is a live mock deployment of FlowDesk ITSM. Explore the role-based dashboard, SLA incident management, and queue flows using the quick login options below.
              </p>
            </div>
          </div>
          <a
            href="https://github.com/r7riyadh/FlowDesk"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 bg-surface hover:bg-surface-subtle border border-border text-ink font-medium py-2 px-3 rounded-lg text-xs transition-all shadow-sm cursor-pointer"
          >
            <Github className="w-4 h-4 text-ink" />
            <span>View Source Code on GitHub</span>
          </a>
        </div>

        {/* 1-Click Demo Login Panel (Primary for Interview Demos) */}
        <QuickDemoLogin />

        {/* Standard Email/Password Sign In */}
        <div className="bg-surface border border-border rounded-xl shadow-sm p-6 space-y-4">
          <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-medium">Standard Account Login</h3>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
