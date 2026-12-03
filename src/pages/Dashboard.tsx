import React, { useEffect, useState } from 'react';
import {
  Building2,
  Home,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  FileText,
  Users,
  ArrowUpRight,
  ShieldAlert,
  Sparkles,
  RefreshCw,
  PlusCircle,
} from 'lucide-react';
import api from '../services/api';
import { PlatformMetrics, Society, AuditLog } from '../types';
import { useAuth } from '../context/AuthContext';

interface DashboardProps {
  onNavigate: (tab: string, societyId?: number) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { user, hasPermission } = useAuth();
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);
  const [recentSocieties, setRecentSocieties] = useState<Society[]>([]);
  const [recentAuditLogs, setRecentAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await api.get('/overview');
      if (res.data.success) {
        setMetrics(res.data.metrics);
        setRecentSocieties(res.data.recentSocieties || []);
        setRecentAuditLogs(res.data.recentAuditLogs || []);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const occupancyRate =
    metrics && metrics.totalFlats > 0
      ? Math.round((metrics.totalOccupiedFlats / metrics.totalFlats) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* ─── Hero Header & Quick Actions ───────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-[#E0E5E0] shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-[#1E242C]">
              Super Admin Control Center
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#E4E9E0] text-[#566358] border border-[#CBD4C7]">
              Live Fleet
            </span>
          </div>
          <p className="text-sm text-[#6A7785]">
            Welcome back, <span className="font-semibold text-[#1E242C]">{user?.name}</span> ({user?.role}). Overseeing registered societies and resolving data discrepancies across buildings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchOverview}
            disabled={loading}
            className="p-2.5 rounded-xl bg-[#F4F6F2] hover:bg-[#E4E9E0] text-[#1E242C] border border-[#E0E5E0] transition-colors"
            title="Refresh Metrics"
          >
            <RefreshCw className={`h-4 w-4 text-[#7B8C7E] ${loading ? 'animate-spin' : ''}`} />
          </button>
          {hasPermission('MANAGE_BUILDINGS') && (
            <button
              onClick={() => onNavigate('onboard')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-sm font-semibold shadow-md shadow-[#7B8C7E]/25 transition-all"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Register New Building</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── Platform Key Performance Stats ───────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Buildings */}
        <div className="p-5 rounded-2xl bg-white border border-[#E0E5E0] hover:border-[#7B8C7E] transition-colors shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6A7785]">
              Managed Buildings
            </span>
            <div className="p-2.5 rounded-xl bg-[#E4E9E0] text-[#7B8C7E]">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#1E242C]">
              {metrics?.totalSocieties ?? 0}
            </span>
            <span className="text-xs text-[#6A7785]">Active Societies</span>
          </div>
          <p className="text-xs text-[#A0AAB2] mt-2">
            Scalable multi-society architecture
          </p>
        </div>

        {/* Total Flats & Units */}
        <div className="p-5 rounded-2xl bg-white border border-[#E0E5E0] hover:border-[#7B8C7E] transition-colors shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6A7785]">
              Total Flat Capacity
            </span>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
              <Home className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#1E242C]">
              {metrics?.totalFlats ?? 0}
            </span>
            <span className="text-xs text-[#6A7785]">Flats Registered</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#6A7785]">
            <span>Occupancy Rate:</span>
            <span className="font-semibold text-emerald-700">{occupancyRate}%</span>
          </div>
        </div>

        {/* Total Collections */}
        <div className="p-5 rounded-2xl bg-white border border-[#E0E5E0] hover:border-[#7B8C7E] transition-colors shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6A7785]">
              Fleet Collection
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-700">
              ₹{metrics?.financials.totalCollected?.toLocaleString('en-IN') ?? 0}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#6A7785]">
            <span>Collection Rate:</span>
            <span className="font-semibold text-[#1E242C]">
              {metrics?.financials.collectionRate ?? 0}%
            </span>
          </div>
        </div>

        {/* Outstanding Dues */}
        <div className="p-5 rounded-2xl bg-white border border-[#E0E5E0] hover:border-[#7B8C7E] transition-colors shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6A7785]">
              Outstanding Dues
            </span>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-700">
              ₹{metrics?.financials.totalOutstanding?.toLocaleString('en-IN') ?? 0}
            </span>
          </div>
          <p className="text-xs text-[#A0AAB2] mt-2">
            Pending maintenance across units
          </p>
        </div>
      </div>

      {/* ─── Grid: Recent Buildings & Recent Audit Activities ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Registered Buildings Fleet */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[#7B8C7E]" />
                <span>Managed Buildings Fleet</span>
              </h2>
              <p className="text-xs text-[#6A7785] mt-0.5">
                Inspect wings, flats, and residents in each building
              </p>
            </div>
            <button
              onClick={() => onNavigate('buildings')}
              className="text-xs text-[#7B8C7E] hover:text-[#566358] font-semibold flex items-center gap-1"
            >
              <span>View All Buildings</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#E0E5E0]">
            {recentSocieties.length === 0 ? (
              <div className="py-8 text-center text-[#6A7785] text-sm">
                No societies onboarded yet. Click "Register New Building" to start.
              </div>
            ) : (
              recentSocieties.map((soc) => (
                <div
                  key={soc.id}
                  onClick={() => onNavigate('building-details', soc.id)}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAF7] rounded-xl px-2 transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#1E242C]">{soc.name}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#E4E9E0] text-[#566358] border border-[#CBD4C7]">
                        {soc.buildingCode}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#6A7785]">
                      <span>{soc.city}</span>
                      <span>•</span>
                      <span>Admin Code: <strong className="text-[#1E242C] font-mono">{soc.adminCode}</strong></span>
                      <span>•</span>
                      <span>{soc.totalFlats ?? soc.flatCount ?? 0} Flats Provisioned</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onNavigate('building-details', soc.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#E4E9E0] hover:bg-[#CBD4C7] text-[#1E242C] border border-[#CBD4C7] text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <span>Omni-Control Hub</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#7B8C7E]" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 1 Col: Recent Audit Trail */}
        <div className="p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <FileText className="h-5 w-5 text-amber-600" />
                <span>Recent Audit Trail</span>
              </h2>
              <p className="text-xs text-[#6A7785] mt-0.5">
                Staff & admin interventions
              </p>
            </div>
            <button
              onClick={() => onNavigate('audit')}
              className="text-xs text-[#7B8C7E] hover:text-[#566358] font-semibold flex items-center gap-1"
            >
              <span>Full Log</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {recentAuditLogs.length === 0 ? (
              <div className="py-8 text-center text-[#6A7785] text-xs">
                No actions logged yet.
              </div>
            ) : (
              recentAuditLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#E4E9E0] text-[#566358] border border-[#CBD4C7]">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-[#A0AAB2]">
                      {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs text-[#1E242C] leading-snug line-clamp-2">
                    {log.reason || 'Super admin portal intervention'}
                  </p>
                  <div className="text-[10px] text-[#6A7785] font-mono truncate">
                    By: {log.adminEmail || 'SuperAdmin'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
