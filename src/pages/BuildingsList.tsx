import React, { useEffect, useState } from 'react';
import {
  Building2,
  Search,
  PlusCircle,
  Home,
  Users,
  CreditCard,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { Society } from '../types';
import { useAuth } from '../context/AuthContext';

interface BuildingsListProps {
  onNavigate: (tab: string, societyId?: number) => void;
}

export const BuildingsList: React.FC<BuildingsListProps> = ({ onNavigate }) => {
  const { hasPermission } = useAuth();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchSocieties = async () => {
    try {
      setLoading(true);
      const params = search ? { search } : {};
      const res = await api.get('/societies', { params });
      if (res.data.success) {
        setSocieties(res.data.societies || []);
      }
    } catch (err) {
      console.error('Failed to fetch societies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchSocieties();
    }, 250);
    return () => clearTimeout(delayDebounce);
  }, [search]);

  return (
    <div className="space-y-6">
      {/* ─── Header & Controls ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E242C] flex items-center gap-2.5">
            <Building2 className="h-6 w-6 text-[#7B8C7E]" />
            <span>Managed Buildings & Societies</span>
          </h1>
          <p className="text-sm text-[#6A7785] mt-0.5">
            Global fleet view across all registered housing societies.
          </p>
        </div>

        {hasPermission('MANAGE_BUILDINGS') && (
          <button
            onClick={() => onNavigate('onboard')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-sm font-semibold shadow-md shadow-[#7B8C7E]/25 transition-all self-start sm:self-auto"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Onboard New Building</span>
          </button>
        )}
      </div>

      {/* ─── Search & Filter Bar ───────────────────────────────────────────── */}
      <div className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-[#E0E5E0] shadow-xs">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#A0AAB2] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by building name, city, code (e.g. Skyline, Worli, SKY170)..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E]"
          />
        </div>
        <button
          onClick={fetchSocieties}
          className="p-2.5 rounded-xl bg-[#F4F6F2] hover:bg-[#E4E9E0] text-[#1E242C] transition-colors border border-[#E0E5E0]"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 text-[#7B8C7E] ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* ─── Buildings Grid ────────────────────────────────────────────────── */}
      {loading ? (
        <div className="py-16 text-center text-[#6A7785] text-sm flex items-center justify-center gap-2">
          <div className="h-4 w-4 border-2 border-[#7B8C7E] border-t-transparent rounded-full animate-spin" />
          <span>Loading societies fleet...</span>
        </div>
      ) : societies.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-[#E0E5E0] space-y-3 shadow-xs">
          <Building2 className="h-10 w-10 text-[#CBD4C7] mx-auto" />
          <h3 className="text-base font-bold text-[#1E242C]">No buildings found</h3>
          <p className="text-xs text-[#6A7785]">
            {search ? 'Try adjusting your search criteria.' : 'Start by onboarding your first building.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {societies.map((soc) => {
            const totalFlats = soc.totalFlats || 0;
            const occupiedFlats = soc.occupiedFlats || 0;
            const occupancyPct = totalFlats > 0 ? Math.round((occupiedFlats / totalFlats) * 100) : 0;

            return (
              <div
                key={soc.id}
                onClick={() => onNavigate('building-details', soc.id)}
                className="group p-6 rounded-2xl bg-white border border-[#E0E5E0] hover:border-[#7B8C7E] shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
              >
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-base text-[#1E242C] group-hover:text-[#7B8C7E] transition-colors">
                        {soc.name}
                      </h3>
                      <p className="text-xs text-[#6A7785] mt-0.5 line-clamp-1">{soc.address}, {soc.city}</p>
                    </div>
                    <span className="shrink-0 text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#E4E9E0] text-[#566358] border border-[#CBD4C7]">
                      {soc.buildingCode}
                    </span>
                  </div>

                  {/* Codes & Wings Pill */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-[#F4F6F2] text-[#1E242C] border border-[#E0E5E0]">
                      Admin Code: <strong className="font-mono text-[#1E242C]">{soc.adminCode}</strong>
                    </span>
                    {Array.isArray(soc.wings) && soc.wings.length > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#F4F6F2] text-[#6A7785] border border-[#E0E5E0]">
                        Wings: {soc.wings.join(', ')}
                      </span>
                    )}
                  </div>

                  {/* Stats Box */}
                  <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[#6A7785] block text-[11px]">Total Units</span>
                      <span className="font-extrabold text-[#1E242C] text-base">
                        {totalFlats}{' '}
                        <span className="text-[10px] font-normal text-[#6A7785]">
                          ({occupancyPct}% occupied)
                        </span>
                      </span>
                    </div>

                    <div>
                      <span className="text-[#6A7785] block text-[11px]">Dues / Collected</span>
                      <span className="font-extrabold text-emerald-700 text-sm">
                        ₹{(soc.totalCollected || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Action */}
                <div className="pt-5 mt-5 border-t border-[#E0E5E0] flex items-center justify-between">
                  <span className="text-[11px] text-[#A0AAB2] font-mono">
                    ID: #{soc.id}
                  </span>
                  <button
                    onClick={() => onNavigate('building-details', soc.id)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold shadow-xs transition-all"
                  >
                    <span>Omni-Control Hub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
