import React, { useEffect, useState } from 'react';
import {
  Users,
  ShieldCheck,
  Plus,
  Key,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  Edit2,
  Trash2,
  X,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import api from '../services/api';
import { SuperAdminUser, PermissionKey, SuperAdminRole } from '../types';
import { useAuth } from '../context/AuthContext';

const ALL_PERMISSIONS: { key: PermissionKey; label: string; desc: string; critical?: boolean }[] = [
  {
    key: 'MANAGE_BUILDINGS',
    label: 'Manage Buildings',
    desc: 'Onboard new buildings and update society metadata',
  },
  {
    key: 'MANAGE_FLATS',
    label: 'Manage Flats',
    desc: 'Add, update flat wings, floor plans, and account capacities',
  },
  {
    key: 'MANAGE_RESIDENTS',
    label: 'Manage Residents',
    desc: 'Unlink wrong residents, fix occupancy discrepancies, and link accounts',
  },
  {
    key: 'VIEW_FINANCIALS',
    label: 'View Financials',
    desc: 'Read-only access to maintenance bills and expenses ledger',
  },
  {
    key: 'OVERRIDE_MAINTENANCE',
    label: 'Override Maintenance Bills',
    desc: 'CRITICAL: Allows adjusting bill amounts, fee waivers, and offline payments',
    critical: true,
  },
  {
    key: 'MANAGE_EXPENSES',
    label: 'Manage Expenses',
    desc: 'Record and edit current month unbilled society expenses',
  },
  {
    key: 'MANAGE_STAFF',
    label: 'Manage Staff & Roles',
    desc: 'Create employee accounts and modify granular permissions',
  },
  {
    key: 'VIEW_AUDIT_LOGS',
    label: 'View Audit Logs',
    desc: 'Inspect audit trail and compliance history across fleet',
  },
];

export const StaffManagement: React.FC = () => {
  const { user: currentAdmin } = useAuth();
  const [staffList, setStaffList] = useState<SuperAdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal: Add Staff
  const [addModal, setAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addRole, setAddRole] = useState<SuperAdminRole>('SUPPORT_STAFF');
  const [addPermissions, setAddPermissions] = useState<PermissionKey[]>([
    'MANAGE_BUILDINGS',
    'MANAGE_FLATS',
    'MANAGE_RESIDENTS',
    'VIEW_FINANCIALS',
    'VIEW_AUDIT_LOGS',
    // Note: OVERRIDE_MAINTENANCE is NOT checked by default!
  ]);

  // Modal: Edit Staff
  const [editModal, setEditModal] = useState<{
    open: boolean;
    staff: SuperAdminUser | null;
  }>({ open: false, staff: null });
  const [editRole, setEditRole] = useState<SuperAdminRole>('SUPPORT_STAFF');
  const [editPermissions, setEditPermissions] = useState<PermissionKey[]>([]);
  const [editIsActive, setEditIsActive] = useState<boolean>(true);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const res = await api.get('/staff');
      if (res.data.success) {
        setStaffList(res.data.staff || []);
      }
    } catch (err: any) {
      console.error('Failed to load staff list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  // Submit Add Staff
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    try {
      const res = await api.post('/staff', {
        name: addName,
        email: addEmail,
        phone: addPhone,
        password: addPassword,
        role: addRole,
        permissions: addPermissions,
      });

      if (res.data.success) {
        setMessage({ type: 'success', text: `Staff member ${addEmail} created successfully!` });
        setAddModal(false);
        setAddName('');
        setAddEmail('');
        setAddPhone('');
        setAddPassword('');
        loadStaff();
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to create staff.' });
    }
  };

  // Submit Edit Staff
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal.staff) return;
    setMessage(null);

    try {
      const res = await api.put(`/staff/${editModal.staff.id}`, {
        role: editRole,
        permissions: editPermissions,
        isActive: editIsActive,
      });

      if (res.data.success) {
        setMessage({
          type: 'success',
          text: `Permissions for ${editModal.staff.email} updated successfully!`,
        });
        setEditModal({ open: false, staff: null });
        loadStaff();
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update permissions.' });
    }
  };

  const toggleAddPermission = (key: PermissionKey) => {
    setAddPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleEditPermission = (key: PermissionKey) => {
    setEditPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div className="space-y-6">
      {/* ─── Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E242C] flex items-center gap-2.5">
            <Users className="h-6 w-6 text-[#7B8C7E]" />
            <span>Staff Roles & Granular RBAC Permissions</span>
          </h1>
          <p className="text-sm text-[#6A7785] mt-1">
            Grant or restrict specific operational capabilities (e.g. restrict employees from altering maintenance amounts).
          </p>
        </div>

        <button
          onClick={() => setAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-sm font-semibold shadow-xs transition-all self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Employee / Staff</span>
        </button>
      </div>

      {/* Notifications */}
      {message && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between border ${
            message.type === 'success'
              ? 'bg-[#EBF4EC] border-[#66A571]/40 text-[#2B6E38]'
              : 'bg-[#FBEFEF] border-[#E65C5C]/40 text-[#C53030]'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ─── Staff List Table ──────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#1E242C]">
            <thead className="bg-[#F8FAF7] text-[#6A7785] uppercase tracking-wider text-[11px] border-b border-[#E0E5E0]">
              <tr>
                <th className="py-3.5 px-4">Staff Member</th>
                <th className="py-3.5 px-4">System Role</th>
                <th className="py-3.5 px-4">Maintenance Override Access</th>
                <th className="py-3.5 px-4">Active Permissions</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E5E0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#6A7785]">
                    Loading staff members...
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#A0AAB2]">
                    No staff members found.
                  </td>
                </tr>
              ) : (
                staffList.map((st) => {
                  const isRoot = st.role === 'SUPER_ADMIN';
                  const hasOverride = isRoot || (Array.isArray(st.permissions) && st.permissions.includes('OVERRIDE_MAINTENANCE'));

                  return (
                    <tr key={st.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#1E242C] text-sm">{st.name}</div>
                        <div className="text-[11px] text-[#6A7785] font-mono">{st.email}</div>
                        {st.phone && <div className="text-[10px] text-[#A0AAB2]">{st.phone}</div>}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isRoot
                              ? 'bg-[#E4E9E0] text-[#1E242C] border border-[#CBD4C7]'
                              : 'bg-[#EDF0E6] text-[#6A7785] border border-[#E0E5E0]'
                          }`}
                        >
                          {st.role}
                        </span>
                      </td>

                      {/* Maintenance Override Pill */}
                      <td className="py-3.5 px-4">
                        {hasOverride ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EBF4EC] text-[#2B6E38] border border-[#66A571]/40 text-[11px] font-semibold">
                            <Sparkles className="h-3 w-3" />
                            <span>Granted</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FBEFEF] text-[#C53030] border border-[#E65C5C]/40 text-[11px] font-semibold">
                            <Lock className="h-3 w-3" />
                            <span>Restricted</span>
                          </span>
                        )}
                      </td>

                      {/* Active Permissions tags */}
                      <td className="py-3.5 px-4 max-w-xs">
                        {isRoot ? (
                          <span className="text-xs text-[#7B8C7E] font-semibold">
                            ★ Full Root Omnipotent Clearance (All Permissions)
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {st.permissions && st.permissions.length > 0 ? (
                              st.permissions.map((p) => (
                                <span
                                  key={p}
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                                    p === 'OVERRIDE_MAINTENANCE'
                                      ? 'bg-[#FDF6E3] text-[#925C0C] border border-[#F0B429]/40 font-bold'
                                      : 'bg-[#F4F6F2] text-[#6A7785] border border-[#E0E5E0]'
                                  }`}
                                >
                                  {p.replace('MANAGE_', '').replace('VIEW_', '')}
                                </span>
                              ))
                            ) : (
                              <span className="text-[#A0AAB2] text-[11px]">No permissions assigned</span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            st.isActive
                              ? 'bg-[#EBF4EC] text-[#2B6E38]'
                              : 'bg-[#FBEFEF] text-[#C53030]'
                          }`}
                        >
                          {st.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setEditModal({ open: true, staff: st });
                            setEditRole(st.role);
                            setEditPermissions(st.permissions || []);
                            setEditIsActive(st.isActive);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#E4E9E0] hover:bg-[#CBD4C7] text-[#1E242C] border border-[#CBD4C7] text-xs font-semibold flex items-center gap-1.5 ml-auto transition-colors"
                        >
                          <Edit2 className="h-3 w-3 text-[#7B8C7E]" />
                          <span>Configure RBAC</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── MODAL: EDIT STAFF PERMISSIONS & ROLE ──────────────────────────── */}
      {editModal.open && editModal.staff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-xl p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                  <Key className="h-5 w-5 text-[#7B8C7E]" />
                  <span>Configure Permissions: {editModal.staff.name}</span>
                </h3>
                <p className="text-xs text-[#6A7785] font-mono mt-0.5">{editModal.staff.email}</p>
              </div>
              <button
                onClick={() => setEditModal({ open: false, staff: null })}
                className="text-[#6A7785] hover:text-[#1E242C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-5">
              {/* Role selection */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    System Role
                  </label>
                  <select
                    value={editRole}
                    onChange={(e: any) => setEditRole(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  >
                    <option value="SUPPORT_STAFF">Support Employee (Restricted)</option>
                    <option value="OPS_MANAGER">Operations Manager</option>
                    <option value="AUDITOR">Compliance Auditor (Read-Only)</option>
                    <option value="SUPER_ADMIN">Root Super Admin (Full Clearance)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Account Status
                  </label>
                  <select
                    value={editIsActive ? 'ACTIVE' : 'INACTIVE'}
                    onChange={(e) => setEditIsActive(e.target.value === 'ACTIVE')}
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  >
                    <option value="ACTIVE">Active (Can Login)</option>
                    <option value="INACTIVE">Deactivated (Access Revoked)</option>
                  </select>
                </div>
              </div>

              {/* Granular Permission Checklist */}
              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-2">
                  Granular Permission Gates
                </label>
                <div className="space-y-2">
                  {ALL_PERMISSIONS.map((perm) => {
                    const isChecked = editPermissions.includes(perm.key);
                    return (
                      <div
                        key={perm.key}
                        onClick={() => toggleEditPermission(perm.key)}
                        className={`p-3 rounded-xl border flex items-start justify-between gap-3 cursor-pointer transition-all ${
                          isChecked
                            ? perm.critical
                              ? 'bg-[#FDF6E3] border-[#F0B429]/60 text-[#925C0C]'
                              : 'bg-[#E4E9E0] border-[#CBD4C7] text-[#1E242C]'
                            : 'bg-white border-[#E0E5E0] text-[#6A7785] hover:border-[#CBD4C7]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#1E242C]">{perm.label}</span>
                            {perm.critical && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#FDF6E3] text-[#925C0C] border border-[#F0B429]/40">
                                Financial Control
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6A7785] mt-0.5">{perm.desc}</p>
                        </div>

                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="mt-1 h-4 w-4 rounded border-[#CBD4C7] text-[#7B8C7E] focus:ring-0"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setEditModal({ open: false, staff: null })}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold shadow-xs"
                >
                  Save RBAC Permissions
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD STAFF MEMBER ───────────────────────────────────────── */}
      {addModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-xl p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Plus className="h-5 w-5 text-[#7B8C7E]" />
                <span>Add New Employee / Staff Member</span>
              </h3>
              <button onClick={() => setAddModal(false)} className="text-[#6A7785] hover:text-[#1E242C]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Staff Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="e.g. rahul@maintainx.com"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Mobile Phone
                  </label>
                  <input
                    type="tel"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Initial Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Role
                </label>
                <select
                  value={addRole}
                  onChange={(e: any) => setAddRole(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                >
                  <option value="SUPPORT_STAFF">Support Employee (View/Troubleshoot)</option>
                  <option value="OPS_MANAGER">Operations Manager</option>
                  <option value="AUDITOR">Auditor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-2">
                  Select Granted Permissions (OVERRIDE_MAINTENANCE is strictly restricted by default)
                </label>
                <div className="space-y-2">
                  {ALL_PERMISSIONS.map((perm) => {
                    const isChecked = addPermissions.includes(perm.key);
                    return (
                      <div
                        key={perm.key}
                        onClick={() => toggleAddPermission(perm.key)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer text-xs ${
                          isChecked
                            ? 'bg-[#E4E9E0] border-[#CBD4C7] text-[#1E242C]'
                            : 'bg-white border-[#E0E5E0] text-[#6A7785] hover:border-[#CBD4C7]'
                        }`}
                      >
                        <div>
                          <span className="font-semibold">{perm.label}</span>
                          <span className="text-[10px] text-[#6A7785] block">{perm.desc}</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="h-4 w-4 rounded border-[#CBD4C7] text-[#7B8C7E] focus:ring-0"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold shadow-xs"
                >
                  Create Staff Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
