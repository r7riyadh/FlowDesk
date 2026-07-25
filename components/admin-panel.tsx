'use client';

import React, { useState } from 'react';
import { Profile, SlaPolicy } from '@/lib/types';
import { UserRole, TicketPriority } from '@/lib/constants';
import { updateUserRole, updateUserTeam, deleteUser, createUserAdmin, updateSlaPolicy, resetDemoData } from '@/lib/actions/admin';
import { RoleBadge } from '@/components/ui/badges';
import { RefreshCw, ShieldCheck, Clock, UserCheck, AlertTriangle, Loader2, CheckCircle2, Trash2, Plus, X, KeyRound } from 'lucide-react';

function formatSlaDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = minutes / 60;
  if (hours < 24) {
    return `${Number(hours.toFixed(1).replace(/\.0$/, ''))}h`;
  }
  const days = hours / 24;
  return `${Number(days.toFixed(1).replace(/\.0$/, ''))} day${days === 1 ? '' : 's'}`;
}

interface AdminPanelProps {
  profiles: Profile[];
  slaPolicies: SlaPolicy[];
  teams: string[];
}

export function AdminPanel({ profiles, slaPolicies, teams }: AdminPanelProps) {
  const [resetting, setResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [savingUser, setSavingUser] = useState<string | null>(null);

  // User Creation Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('employee');
  const [newTeam, setNewTeam] = useState<string>('');
  const [newPassword, setNewPassword] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const handleGeneratePassword = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let generated = '';
    for (let i = 0; i < 12; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(generated);
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setCreateError(null);

    const res = await createUserAdmin(
      newFullName,
      newEmail,
      newRole,
      newTeam || null,
      newPassword
    );

    if (res.error) {
      let msg = typeof res.error === 'object'
        ? ((res.error as any).message || JSON.stringify(res.error))
        : String(res.error);

      if (msg === '{}' || msg === '"{}"') {
        msg = 'Database error creating new user. This is caused by the "on_auth_user_created" Postgres trigger failing on table auth.users. Please run: DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users; in your Supabase SQL editor.';
      }
      
      setCreateError(msg);
      setCreatingUser(false);
    } else {
      setResetMessage(`User "${newFullName}" was successfully created.`);
      // Reset form fields
      setNewFullName('');
      setNewEmail('');
      setNewRole('employee');
      setNewTeam('');
      setNewPassword('');
      setCreatingUser(false);
      setShowAddModal(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setSavingUser(userId);
    setErrorMessage(null);
    setResetMessage(null);
    const res = await updateUserRole(userId, newRole);
    if (res.error) {
      setErrorMessage(res.error);
    } else {
      setResetMessage('User role permissions updated successfully!');
    }
    setSavingUser(null);
  };

  const handleTeamChange = async (userId: string, newTeam: string | null) => {
    setSavingUser(userId);
    setErrorMessage(null);
    setResetMessage(null);
    const res = await updateUserTeam(userId, newTeam);
    if (res.error) {
      setErrorMessage(res.error);
    } else {
      setResetMessage('User team assignment updated successfully!');
    }
    setSavingUser(null);
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete the user account for ${name}? This action cannot be undone.`)) {
      return;
    }
    setSavingUser(userId);
    setErrorMessage(null);
    setResetMessage(null);
    const res = await deleteUser(userId);
    if (res.error) {
      setErrorMessage(res.error);
    } else {
      setResetMessage(`User account for ${name} was deleted successfully.`);
    }
    setSavingUser(null);
  };

  const handleResetDemo = async () => {
    if (!confirm('Are you sure you want to reset all tickets and seed 100 fresh demo tickets?')) {
      return;
    }

    setResetting(true);
    setResetMessage(null);
    setErrorMessage(null);

    const res = await resetDemoData();
    if (res.error) {
      setErrorMessage(res.error);
    } else {
      setResetMessage(res.message || 'Demo data restored successfully!');
    }
    setResetting(false);
  };

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {resetMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-800 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          <span>{resetMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-danger text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 text-danger shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Demo Reset Card */}
      <div className="bg-surface border border-border rounded-xl shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <RefreshCw className="w-4 h-4 text-accent" />
            <h3 className="font-mono text-xs uppercase tracking-wider text-ink font-bold">Reset Demo Data Environment</h3>
          </div>
          <p className="text-xs text-muted">
            Truncates existing ticket records and re-runs the faker seed script to restore ~40 clean realistic tickets.
          </p>
        </div>

        <button
          onClick={handleResetDemo}
          disabled={resetting}
          className="flex items-center justify-center gap-2 bg-ink hover:bg-ink-strong text-white font-medium px-5 py-2.5 rounded-lg text-xs transition-all shadow-sm shrink-0 disabled:opacity-50"
        >
          {resetting ? <Loader2 className="w-4 h-4 text-accent animate-spin" /> : <RefreshCw className="w-4 h-4 text-accent" />}
          <span>{resetting ? 'Seeding 40 Tickets...' : 'Reset Demo Data'}</span>
        </button>
      </div>

      {/* SLA Policies View */}
      <div className="bg-surface border border-border rounded-xl shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent" />
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">Configured SLA Targets</h3>
          </div>
          <span className="eyebrow">Priority Response & Resolution Targets</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted font-mono uppercase text-[11px]">
                <th className="py-2.5 px-4">Priority Level</th>
                <th className="py-2.5 px-4">First Response Target</th>
                <th className="py-2.5 px-4">Resolution Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {slaPolicies.map((policy) => (
                <tr key={policy.priority} className="hover:bg-bg/50 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold capitalize text-ink">{policy.priority}</td>
                  <td className="py-3 px-4 font-mono text-muted">{formatSlaDuration(policy.response_minutes)}</td>
                  <td className="py-3 px-4 font-mono text-ink font-semibold">{formatSlaDuration(policy.resolve_minutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User & Role Management Table */}
      <div className="bg-surface border border-border rounded-xl shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-accent" />
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">User Directory & Team Assignments</h3>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 bg-ink hover:bg-ink-strong text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-accent" />
            <span>Add User</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted font-mono uppercase text-[11px]">
                <th className="py-2.5 px-4">User</th>
                <th className="py-2.5 px-4">Email</th>
                <th className="py-2.5 px-4">Current Role</th>
                <th className="py-2.5 px-4">Current Team</th>
                <th className="py-2.5 px-4">Assign Team</th>
                <th className="py-2.5 px-4">Assign Role</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {profiles.map((p) => (
                <tr key={p.id} className="hover:bg-bg/50 transition-colors">
                  <td className="py-3 px-4 font-semibold text-ink">{p.full_name}</td>
                  <td className="py-3 px-4 font-mono text-muted">{p.email}</td>
                  <td className="py-3 px-4">
                    <RoleBadge role={p.role} />
                  </td>
                  <td className="py-3 px-4 text-muted font-medium">{p.team || 'No Team'}</td>
                  <td className="py-3 px-4">
                    <select
                      value={p.team || ''}
                      disabled={savingUser === p.id}
                      onChange={(e) => handleTeamChange(p.id, e.target.value || null)}
                      className="px-2 py-1 rounded-md border border-border bg-bg text-ink text-xs font-medium focus:ring-accent"
                    >
                      <option value="">No Team</option>
                      {teams.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={p.role}
                      disabled={savingUser === p.id}
                      onChange={(e) => handleRoleChange(p.id, e.target.value as UserRole)}
                      className="px-2 py-1 rounded-md border border-border bg-bg text-ink text-xs font-medium focus:ring-accent"
                    >
                      <option value="employee">Employee</option>
                      <option value="l1_agent">L1 Agent</option>
                      <option value="l2_technician">L2 Technician</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleDeleteUser(p.id, p.full_name)}
                      disabled={savingUser !== null}
                      className="p-1 rounded text-subtle hover:text-danger hover:bg-bg transition-colors disabled:opacity-50 cursor-pointer"
                      title="Delete User"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Creation Modal Overlay */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-xl shadow-lg max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base text-ink flex items-center gap-2">
                <Plus className="w-5 h-5 text-accent" />
                Create New User Profile
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-subtle hover:text-ink transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-danger text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 text-danger shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateUserSubmit} className="space-y-4 text-xs">
              <div>
                <label className="eyebrow block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-xs focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="eyebrow block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="e.g. john@company.demo"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-xs focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="eyebrow block mb-1">Access Role</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-xs focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="employee">Employee</option>
                    <option value="l1_agent">L1 Agent</option>
                    <option value="l2_technician">L2 Technician</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="eyebrow block mb-1">Department / Team</label>
                  <select
                    value={newTeam}
                    onChange={(e) => setNewTeam(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-xs focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="">No Team</option>
                    {teams.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="eyebrow block mb-1">Temporary Password</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <KeyRound className="w-3.5 h-3.5 text-subtle absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-border bg-bg text-ink text-xs font-mono focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="px-3 py-2 rounded-lg border border-border bg-bg hover:bg-surface text-ink text-xs transition-colors shrink-0"
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border pt-4 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-border bg-bg hover:bg-surface text-ink font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="flex items-center gap-1.5 bg-ink hover:bg-ink-strong text-white font-semibold px-4 py-2 rounded-lg transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {creatingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{creatingUser ? 'Creating...' : 'Create User'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
