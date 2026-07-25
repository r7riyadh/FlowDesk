'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TicketType, TicketPriority, TYPE_CONFIG } from '@/lib/constants';
import { createTicket } from '@/lib/actions/tickets';
import { Asset } from '@/lib/types';
import { AlertCircle, Loader2, Send } from 'lucide-react';

interface TicketFormProps {
  assets: Asset[];
}

export function TicketForm({ assets }: TicketFormProps) {
  const router = useRouter();
  const [type, setType] = useState<TicketType>('incident');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [category, setCategory] = useState('Software');

  // Type-specific field states
  const [assetId, setAssetId] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [faultDescription, setFaultDescription] = useState('');
  const [rmaNumber, setRmaNumber] = useState('');
  const [vendor, setVendor] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [systemName, setSystemName] = useState('AWS Staging');
  const [accessLevel, setAccessLevel] = useState('Developer');
  const [managerApproval, setManagerApproval] = useState(true);
  const [severity, setSeverity] = useState('medium');
  const [affectedSystems, setAffectedSystems] = useState('Endpoint EDR');
  const [dataImpacted, setDataImpacted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Handle asset picker selection for hardware types
  const handleAssetSelect = (selectedId: string) => {
    setAssetId(selectedId);
    const chosen = assets.find((a) => a.id === selectedId);
    if (chosen) {
      if (chosen.serial_number) setSerialNumber(chosen.serial_number);
      if (chosen.purchase_date) setPurchaseDate(chosen.purchase_date);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    setLoading(true);
    setError(null);

    const typeConfig = TYPE_CONFIG[type];
    const detailsPayload: Record<string, any> = {};

    if (type === 'warranty_claim') {
      detailsPayload.asset_id = assetId;
      detailsPayload.serial_number = serialNumber;
      detailsPayload.purchase_date = purchaseDate;
      detailsPayload.fault_description = faultDescription;
    } else if (type === 'vendor_rma') {
      detailsPayload.asset_id = assetId;
      detailsPayload.rma_number = rmaNumber;
      detailsPayload.vendor = vendor;
      detailsPayload.return_reason = returnReason;
    } else if (type === 'access_request') {
      detailsPayload.system_name = systemName;
      detailsPayload.access_level = accessLevel;
      detailsPayload.manager_approval = managerApproval;
    } else if (type === 'security_incident') {
      detailsPayload.severity = severity;
      detailsPayload.affected_systems = affectedSystems;
      detailsPayload.data_impacted = dataImpacted;
    }

    const result = await createTicket({
      title,
      description,
      type,
      category: type === 'incident' ? category : typeConfig.defaultCategory,
      priority: type === 'security_incident' && severity === 'critical' ? 'critical' : priority,
      team: typeConfig.defaultTeam,
      asset_id: assetId || undefined,
      details: detailsPayload,
    });

    if (result.error) {
      setError(result.error);
      setLoading(false);
    } else if (result.ticketId) {
      router.push(`/tickets/${result.ticketId}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-xl shadow-sm p-6 space-y-6">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-danger text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Ticket Type Selector */}
      <div>
        <label className="eyebrow block mb-2">Request Type</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {(Object.keys(TYPE_CONFIG) as TicketType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                setCategory(TYPE_CONFIG[t].defaultCategory);
              }}
              className={`p-3 rounded-lg border text-left text-xs font-semibold transition-all ${
                type === t
                  ? 'border-accent bg-blue-50/50 text-accent ring-1 ring-accent'
                  : 'border-border bg-bg text-ink hover:bg-surface'
              }`}
            >
              {TYPE_CONFIG[t].label}
            </button>
          ))}
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="eyebrow block mb-1">Summary / Title *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Briefly state the issue or request..."
          required
          className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Basic Grid: Priority & Category */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="eyebrow block mb-1">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TicketPriority)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="low">Low (8h SLA)</option>
            <option value="medium">Medium (4h SLA)</option>
            <option value="high">High (1h SLA)</option>
            <option value="critical">Critical (15m SLA)</option>
          </select>
        </div>

        {type === 'incident' && (
          <div>
            <label className="eyebrow block mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="Software">Software</option>
              <option value="Hardware">Hardware</option>
              <option value="Network">Network</option>
            </select>
          </div>
        )}
      </div>

      {/* TYPE-SPECIFIC DYNAMIC FIELDS */}
      {/* 1. Warranty Claim */}
      {type === 'warranty_claim' && (
        <div className="p-4 bg-bg border border-border rounded-lg space-y-4">
          <h4 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">Warranty Claim Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="eyebrow block mb-1">Select Hardware Asset</label>
              <select
                value={assetId}
                onChange={(e) => handleAssetSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm"
              >
                <option value="">-- Choose Asset --</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.asset_tag} — {a.model} ({a.type})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Serial Number</label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="e.g. C02FX39KLM"
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm font-mono"
              />
            </div>
          </div>
          <div>
            <label className="eyebrow block mb-1">Fault Description</label>
            <textarea
              rows={2}
              value={faultDescription}
              onChange={(e) => setFaultDescription(e.target.value)}
              placeholder="Describe the hardware defect or failure..."
              className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm"
            />
          </div>
        </div>
      )}

      {/* 2. Vendor RMA */}
      {type === 'vendor_rma' && (
        <div className="p-4 bg-bg border border-border rounded-lg space-y-4">
          <h4 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">Vendor RMA Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="eyebrow block mb-1">Hardware Asset</label>
              <select
                value={assetId}
                onChange={(e) => handleAssetSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm"
              >
                <option value="">-- Choose Asset --</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.asset_tag} — {a.model}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Vendor Name</label>
              <input
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="e.g. Dell, Apple, CalDigit"
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">RMA Number (if assigned)</label>
              <input
                type="text"
                value={rmaNumber}
                onChange={(e) => setRmaNumber(e.target.value)}
                placeholder="RMA-99201"
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. Access Request */}
      {type === 'access_request' && (
        <div className="p-4 bg-bg border border-border rounded-lg space-y-4">
          <h4 className="font-mono text-xs uppercase tracking-wider text-muted font-bold">Access Request Specification</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="eyebrow block mb-1">Target System</label>
              <input
                type="text"
                value={systemName}
                onChange={(e) => setSystemName(e.target.value)}
                placeholder="e.g. AWS Staging, GitHub Org, Salesforce"
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Requested Access Level</label>
              <select
                value={accessLevel}
                onChange={(e) => setAccessLevel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm"
              >
                <option value="Read-Only">Read-Only</option>
                <option value="Developer">Developer / Standard</option>
                <option value="Admin">Administrator</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="mgrApproval"
              checked={managerApproval}
              onChange={(e) => setManagerApproval(e.target.checked)}
              className="rounded border-border text-accent focus:ring-accent"
            />
            <label htmlFor="mgrApproval" className="text-xs text-ink font-medium">
              Pre-approved by direct line manager
            </label>
          </div>
        </div>
      )}

      {/* 4. Security Incident */}
      {type === 'security_incident' && (
        <div className="p-4 bg-red-50/50 border border-red-200 rounded-lg space-y-4">
          <h4 className="font-mono text-xs uppercase tracking-wider text-danger font-bold">Security Incident Alert Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="eyebrow block mb-1">Perceived Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm font-semibold"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical (Immediate SLA)</option>
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Affected Workstations / Systems</label>
              <input
                type="text"
                value={affectedSystems}
                onChange={(e) => setAffectedSystems(e.target.value)}
                placeholder="e.g. Email Gateway, Laptop AST-10022"
                className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-ink text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="dataImpact"
              checked={dataImpacted}
              onChange={(e) => setDataImpacted(e.target.checked)}
              className="rounded border-border text-danger focus:ring-danger"
            />
            <label htmlFor="dataImpact" className="text-xs text-ink font-medium">
              Check if sensitive company or PII data may be compromised
            </label>
          </div>
        </div>
      )}

      {/* Description */}
      <div>
        <label className="eyebrow block mb-1">Full Description</label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Provide step-by-step details, error codes, or context..."
          className="w-full px-3 py-2 rounded-lg border border-border bg-bg text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Submit Button */}
      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 bg-ink hover:bg-ink-strong text-white font-medium px-5 py-2.5 rounded-lg transition-all shadow-sm disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 text-accent animate-spin" />
          ) : (
            <Send className="w-4 h-4 text-accent" />
          )}
          <span>{loading ? 'Submitting Request...' : 'Submit Ticket'}</span>
        </button>
      </div>
    </form>
  );
}
