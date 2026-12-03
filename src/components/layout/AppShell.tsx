import React, { useState } from 'react';
import {
  Building2,
  LayoutDashboard,
  PlusCircle,
  Users,
  ShieldCheck,
  FileText,
  LogOut,
  Database,
  Lock,
  ChevronRight,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AppShellProps {
  currentTab: string;
  onNavigate: (tab: string, societyId?: number) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ currentTab, onNavigate, children }) => {
  const { user, logout, hasPermission } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const canOverride = hasPermission('OVERRIDE_MAINTENANCE');

  const navItems = [
    {
      id: 'dashboard',
      label: 'Platform Overview',
      icon: LayoutDashboard,
      show: true,
    },
    {
      id: 'buildings',
      label: 'Buildings & Societies',
      icon: Building2,
      show: hasPermission('MANAGE_BUILDINGS'),
    },
    {
      id: 'onboard',
      label: 'Onboard New Building',
      icon: PlusCircle,
      show: hasPermission('MANAGE_BUILDINGS'),
      badge: 'Bulk Gen',
    },
    {
      id: 'staff',
      label: 'Staff & RBAC Roles',
      icon: Users,
      show: hasPermission('MANAGE_STAFF') || user?.role === 'SUPER_ADMIN',
    },
    {
      id: 'audit',
      label: 'Enterprise Audit Trail',
      icon: FileText,
      show: hasPermission('VIEW_AUDIT_LOGS'),
    },
  ];

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return {
          label: 'Root Super Admin',
          bg: 'bg-[#7B8C7E]/20 text-emerald-300 border-[#7B8C7E]/40',
        };
      case 'OPS_MANAGER':
        return {
          label: 'Operations Manager',
          bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        };
      case 'SUPPORT_STAFF':
        return {
          label: 'Support Employee',
          bg: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
        };
      case 'AUDITOR':
        return {
          label: 'Compliance Auditor',
          bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        };
      default:
        return {
          label: role || 'Staff',
          bg: 'bg-[#CBD4C7]/20 text-[#E4E9E0] border-[#CBD4C7]/40',
        };
    }
  };

  const roleInfo = getRoleBadge(user?.role);

  return (
    <div className="flex h-screen bg-[#EDF0E6] text-[#1E242C] overflow-hidden">
      {/* ─── SIDEBAR ────────────────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#1E242C] border-r border-[#2C3540] flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="p-6 border-b border-[#2C3540] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#7B8C7E] flex items-center justify-center shadow-lg shadow-[#7B8C7E]/25">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-tight text-white">
                  MaintainX
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#7B8C7E]/30 text-[#E4E9E0] border border-[#7B8C7E]/40">
                  Super
                </span>
              </div>
              <p className="text-xs text-slate-400">Enterprise Control Hub</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Database & Environment Status */}
        <div className="px-6 py-3 bg-black/20 border-b border-[#2C3540] flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-mono text-[11px] text-slate-300">Neon Cloud Active</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Database className="h-3 w-3 text-[#7B8C7E]" />
            <span>PostgreSQL</span>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Operations & Management
          </div>
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id || (item.id === 'buildings' && currentTab === 'building-details');
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#7B8C7E] text-white shadow-md shadow-[#7B8C7E]/25 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#E4E9E0] text-[#1E242C]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>

        {/* User profile & RBAC Scope in Sidebar */}
        <div className="p-4 border-t border-[#2C3540] bg-black/20">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 mb-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-200 truncate">{user?.name}</span>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${roleInfo.bg}`}>
                {roleInfo.label}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate mb-2 font-mono">{user?.email}</p>

            {/* Financial Override status pill */}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                {canOverride ? (
                  <Sparkles className="h-3 w-3 text-amber-400" />
                ) : (
                  <Lock className="h-3 w-3 text-rose-400" />
                )}
                <span>Maintenance Edit:</span>
              </span>
              <span
                className={`font-semibold ${
                  canOverride ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {canOverride ? 'Granted' : 'Locked'}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-colors border border-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ─── MAIN CONTENT AREA ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-[#E0E5E0] px-6 flex items-center justify-between z-10 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-[#6A7785] hover:text-[#1E242C] rounded-lg hover:bg-[#F4F6F2]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-[#6A7785]">
              <span className="font-semibold text-[#1E242C] capitalize">
                {currentTab.replace('-', ' ')}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A0AAB2]" />
              <span className="text-xs text-[#7B8C7E] font-medium">
                Super Admin Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EDF0E6] border border-[#E0E5E0] text-xs">
              <ShieldCheck className="h-4 w-4 text-[#7B8C7E]" />
              <span className="text-[#6A7785]">RBAC Active:</span>
              <span className="font-semibold text-[#1E242C]">{user?.role}</span>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-[#EDF0E6]">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
