import React, { useEffect, useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  RefreshCw,
  Building2,
  User,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import api from '../services/api';
import { AuditLog } from '../types';

export const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (actionFilter !== 'ALL') params.action = actionFilter;
      const res = await api.get('/audit-logs', { params });
      if (res.data.success) {
        setLogs(res.data.auditLogs || []);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter]);

  return (
    <div className="space-y-6">
      {/* ─── Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E242C] flex items-center gap-2.5">
            <FileText className="h-6 w-6 text-[#7B8C7E]" />
            <span>Enterprise Compliance & Audit Trail</span>
          </h1>
          <p className="text-sm text-[#6A7785] mt-1">
            Immutable log of all Super Admin interventions, financial overrides, and discrepancy resolutions.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="p-2 rounded-xl bg-white border border-[#E0E5E0] hover:bg-[#F4F6F2] text-[#1E242C] self-start sm:self-auto transition-colors shadow-xs"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* ─── Filters Bar ───────────────────────────────────────────────────── */}
      <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] shadow-xs flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase text-[#6A7785]">Action Filter:</span>
        {[
          'ALL',
          'ONBOARD_SOCIETY',
          'OVERRIDE_MAINTENANCE_BILL',
          'UNLINK_RESIDENT',
          'LINK_RESIDENT',
          'UPDATE_STAFF_PERMISSIONS',
        ].map((act) => (
          <button
            key={act}
            onClick={() => setActionFilter(act)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              actionFilter === act
                ? 'bg-[#7B8C7E] text-white shadow-xs'
                : 'bg-white text-[#6A7785] hover:text-[#1E242C] border border-[#E0E5E0] hover:bg-[#F4F6F2]'
            }`}
          >
            {act.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* ─── Audit Trail Table ──────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#1E242C]">
            <thead className="bg-[#F8FAF7] text-[#6A7785] uppercase tracking-wider text-[11px] border-b border-[#E0E5E0]">
              <tr>
                <th className="py-3.5 px-4">Timestamp</th>
                <th className="py-3.5 px-4">Intervention Action</th>
                <th className="py-3.5 px-4">Staff / Admin</th>
                <th className="py-3.5 px-4">Target Society</th>
                <th className="py-3.5 px-4">Audit Reason</th>
                <th className="py-3.5 px-4 text-right">State Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E5E0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#6A7785]">
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#A0AAB2]">
                    No audit records matching this filter.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  const hasDiff = log.diff && Object.keys(log.diff).length > 0;

                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-[#F8FAF7] transition-colors">
                        {/* Timestamp */}
                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#6A7785] whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>

                        {/* Action Badge */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider ${
                              log.action.includes('OVERRIDE')
                                ? 'bg-[#FDF6E3] text-[#925C0C] border border-[#F0B429]/40'
                                : log.action.includes('ONBOARD')
                                ? 'bg-[#EBF4EC] text-[#2B6E38] border border-[#66A571]/40'
                                : 'bg-[#E4E9E0] text-[#1E242C] border border-[#CBD4C7]'
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>

                        {/* Admin Info */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#1E242C]">
                            {log.admin?.name || log.adminEmail}
                          </div>
                          <span className="text-[10px] text-[#6A7785] font-mono">
                            {log.admin?.role || 'SUPER_ADMIN'}
                          </span>
                        </td>

                        {/* Target Society */}
                        <td className="py-3.5 px-4">
                          {log.society ? (
                            <div>
                              <span className="font-semibold text-[#1E242C] block">
                                {log.society.name}
                              </span>
                              <span className="text-[10px] text-[#7B8C7E] font-mono">
                                {log.society.buildingCode}
                              </span>
                            </div>
                          ) : log.targetSocietyId ? (
                            <span className="text-[#6A7785] font-mono">
                              Society #{log.targetSocietyId}
                            </span>
                          ) : (
                            <span className="text-[#A0AAB2] text-[11px]">Platform-level</span>
                          )}
                        </td>

                        {/* Reason */}
                        <td className="py-3.5 px-4 max-w-sm">
                          <p className="text-[#1E242C] line-clamp-2 leading-relaxed">
                            {log.reason || 'Manual portal override'}
                          </p>
                        </td>

                        {/* Diff Toggle */}
                        <td className="py-3.5 px-4 text-right">
                          {hasDiff && (
                            <button
                              onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                              className="px-2.5 py-1 rounded bg-[#E4E9E0] hover:bg-[#CBD4C7] text-[#1E242C] text-[11px] font-mono inline-flex items-center gap-1 transition-colors border border-[#CBD4C7]"
                            >
                              <span>{isExpanded ? 'Hide Diff' : 'View Diff'}</span>
                              {isExpanded ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronRight className="h-3 w-3" />
                              )}
                            </button>
                          )}
                        </td>
                      </tr>

                      {/* Expandable Before/After Diff Viewer */}
                      {isExpanded && hasDiff && (
                        <tr>
                          <td colSpan={6} className="bg-[#F8FAF7] p-4 border-t border-[#E0E5E0]">
                            <div className="text-xs font-mono text-[#1E242C] bg-white p-3 rounded-xl border border-[#E0E5E0] overflow-x-auto shadow-xs">
                              <div className="text-[11px] font-bold text-[#7B8C7E] mb-1">
                                Modified State Snapshot:
                              </div>
                              <pre>{JSON.stringify(log.diff, null, 2)}</pre>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
