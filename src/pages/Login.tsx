import React, { useState } from 'react';
import { Building2, Lock, Mail, ShieldAlert, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.post('/login', { email, password });
      if (res.data.success) {
        login(res.data.token, res.data.admin);
      } else {
        setError(res.data.message || 'Login failed.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid credentials or server unreachable.');
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (userEmail: string, userPass: string) => {
    setEmail(userEmail);
    setPassword(userPass);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#EDF0E6] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background soft ambient accents */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7B8C7E]/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-3xl bg-[#7B8C7E] shadow-lg shadow-[#7B8C7E]/25 mb-4">
            <Building2 className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E242C]">
            MaintainX Super Admin
          </h1>
          <p className="text-sm text-[#6A7785] mt-1.5">
            Multi-Building Management & Omni-Control Operations Portal
          </p>
        </div>

        {/* Card */}
        <div className="bg-white border border-[#E0E5E0] rounded-3xl p-8 shadow-sm">
          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-[#FBEFEF] border border-[#E65C5C]/30 text-[#E65C5C] text-xs flex items-center gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#E65C5C]" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Staff Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#A0AAB2] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@maintainx.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#A0AAB2] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E] transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#7B8C7E] hover:bg-[#68776B] active:bg-[#566358] text-white rounded-xl text-sm font-semibold shadow-md shadow-[#7B8C7E]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In to Super Admin Console</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials for RBAC Testing */}
          <div className="mt-6 pt-6 border-t border-[#E0E5E0]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6A7785] mb-3 text-center">
              One-Click RBAC Demo Roles
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => fillCredentials('superadmin@maintainx.com', 'SuperAdmin@2026')}
                className="w-full p-3 rounded-2xl bg-[#F8FAF7] hover:bg-[#E4E9E0]/40 border border-[#E0E5E0] text-left transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    <span className="text-xs font-semibold text-[#1E242C]">Master Super Admin</span>
                    <span className="text-[10px] bg-[#E4E9E0] text-[#566358] px-1.5 py-0.5 rounded border border-[#CBD4C7]">
                      Full Access
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6A7785] mt-0.5">
                    Can onboard buildings, edit maintenance, unlink accounts & manage staff
                  </p>
                </div>
                <span className="text-xs text-[#7B8C7E] font-medium group-hover:translate-x-0.5 transition-transform">
                  Autofill →
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('staff@maintainx.com', 'Staff@2026')}
                className="w-full p-3 rounded-2xl bg-[#F8FAF7] hover:bg-sky-50/50 border border-[#E0E5E0] text-left transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
                    <span className="text-xs font-semibold text-[#1E242C]">Support Employee</span>
                    <span className="text-[10px] bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded border border-rose-200">
                      Overrides Locked
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6A7785] mt-0.5">
                    Can inspect buildings & troubleshoot, but CANNOT alter maintenance bills
                  </p>
                </div>
                <span className="text-xs text-sky-600 font-medium group-hover:translate-x-0.5 transition-transform">
                  Autofill →
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <p className="text-center text-xs text-[#6A7785] mt-6 font-medium">
          MaintainX Enterprise Platform • Neon Cloud Synchronized
        </p>
      </div>
    </div>
  );
};
