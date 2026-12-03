import React, { useEffect, useState } from 'react';
import {
  Building2,
  ArrowLeft,
  Home,
  Users,
  CreditCard,
  Settings,
  Search,
  Filter,
  UserX,
  UserPlus,
  Edit2,
  AlertTriangle,
  Lock,
  Unlock,
  CheckCircle2,
  X,
  RefreshCw,
  Plus,
  ShieldAlert,
  LayoutGrid,
  List,
  Store,
  Phone,
  ShieldCheck,
  Crown,
} from 'lucide-react';
import api from '../services/api';
import { Society, Flat, MaintenanceBill } from '../types';
import { useAuth } from '../context/AuthContext';

interface BuildingDetailsProps {
  societyId: number;
  onNavigate: (tab: string, societyId?: number) => void;
}

export const getCommitteeBadge = (role?: string) => {
  switch (role) {
    case 'CHAIRMAN':
      return {
        label: 'Chairman',
        icon: '👑',
        className: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
      };
    case 'SECRETARY':
      return {
        label: 'Secretary',
        icon: '📝',
        className: 'bg-sky-100 text-sky-900 border-sky-300 font-bold',
      };
    case 'TREASURER':
      return {
        label: 'Treasurer',
        icon: '💼',
        className: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-bold',
      };
    case 'COMMITTEE_MEMBER':
      return {
        label: 'Core Committee',
        icon: '🛡️',
        className: 'bg-purple-100 text-purple-900 border-purple-300 font-bold',
      };
    case 'SOCIETY_MEMBER':
    default:
      return {
        label: 'Society Member',
        icon: '🏠',
        className: 'bg-[#F4F6F2] text-[#6A7785] border-[#E0E5E0]',
      };
  }
};

export const BuildingDetails: React.FC<BuildingDetailsProps> = ({ societyId, onNavigate }) => {
  const { hasPermission } = useAuth();
  const canOverrideMaintenance = hasPermission('OVERRIDE_MAINTENANCE');
  const canManageFlats = hasPermission('MANAGE_FLATS');
  const canManageResidents = hasPermission('MANAGE_RESIDENTS');

  const [society, setSociety] = useState<Society | null>(null);
  const [flats, setFlats] = useState<Flat[]>([]);
  const [bills, setBills] = useState<MaintenanceBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'flats' | 'bills' | 'settings'>('flats');
  const [viewMode, setViewMode] = useState<'floor' | 'table'>('floor');

  // Search & filter
  const [flatSearch, setFlatSearch] = useState('');
  const [selectedWing, setSelectedWing] = useState<string>('ALL');
  const [billStatusFilter, setBillStatusFilter] = useState<string>('ALL');

  // Modal: Unlink Resident
  const [unlinkModal, setUnlinkModal] = useState<{
    open: boolean;
    flat: Flat | null;
    userId: string;
    userName: string;
  }>({ open: false, flat: null, userId: '', userName: '' });
  const [unlinkReason, setUnlinkReason] = useState('');

  // Modal: Link Resident
  const [linkModal, setLinkModal] = useState<{
    open: boolean;
    flat: Flat | null;
  }>({ open: false, flat: null });
  const [linkPhone, setLinkPhone] = useState('');
  const [linkName, setLinkName] = useState('');
  const [linkType, setLinkType] = useState<'OWNER' | 'TENANT'>('OWNER');

  // Modal: Override Maintenance Bill
  const [overrideModal, setOverrideModal] = useState<{
    open: boolean;
    bill: MaintenanceBill | null;
  }>({ open: false, bill: null });
  const [overrideAmount, setOverrideAmount] = useState<string>('');
  const [overrideStatus, setOverrideStatus] = useState<string>('PAID');
  const [overrideReason, setOverrideReason] = useState<string>('');

  // Modal: Add Missing Flat
  const [addFlatModal, setAddFlatModal] = useState(false);
  const [newFlatWing, setNewFlatWing] = useState('A');
  const [newFlatNum, setNewFlatNum] = useState('');
  const [newFlatType, setNewFlatType] = useState<string>('FLAT');
  const [newFlatFloor, setNewFlatFloor] = useState<number>(1);
  const [newFlatFloorName, setNewFlatFloorName] = useState<string>('');
  const [newFlatMaxAccounts, setNewFlatMaxAccounts] = useState<number>(5);
  const [newFlatMaint, setNewFlatMaint] = useState<string>('2500');
  const [newFlatExempt, setNewFlatExempt] = useState<boolean>(false);
  const [newFlatNotes, setNewFlatNotes] = useState<string>('');
  const [newOwnerName, setNewOwnerName] = useState<string>('');
  const [newOwnerPhone, setNewOwnerPhone] = useState<string>('');
  const [newResidentType, setNewResidentType] = useState<'OWNER' | 'TENANT'>('OWNER');
  const [newCommitteeRole, setNewCommitteeRole] = useState<string>('SOCIETY_MEMBER');
  const [newIsBuildingAdmin, setNewIsBuildingAdmin] = useState<boolean>(false);

  // Modal: Edit Flat Settings
  const [editFlatModal, setEditFlatModal] = useState<{
    open: boolean;
    flat: Flat | null;
  }>({ open: false, flat: null });
  const [editFlatNumber, setEditFlatNumber] = useState('');
  const [editFlatWing, setEditFlatWing] = useState('');
  const [editFlatFloor, setEditFlatFloor] = useState<number>(1);
  const [editFlatFloorName, setEditFlatFloorName] = useState<string>('');
  const [editFlatType, setEditFlatType] = useState<string>('FLAT');
  const [editFlatMaint, setEditFlatMaint] = useState<string>('2500');
  const [editFlatExempt, setEditFlatExempt] = useState<boolean>(false);
  const [editFlatNotes, setEditFlatNotes] = useState<string>('');
  const [editFlatMaxAccounts, setEditFlatMaxAccounts] = useState<number>(5);
  const [editOwnerName, setEditOwnerName] = useState<string>('');
  const [editOwnerPhone, setEditOwnerPhone] = useState<string>('');
  const [editResidentType, setEditResidentType] = useState<'OWNER' | 'TENANT'>('OWNER');
  const [editCommitteeRole, setEditCommitteeRole] = useState<string>('SOCIETY_MEMBER');
  const [editIsBuildingAdmin, setEditIsBuildingAdmin] = useState<boolean>(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Fetch full building data
  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const [socRes, flatsRes, billsRes] = await Promise.allSettled([
        api.get(`/societies/${societyId}`),
        api.get(`/societies/${societyId}/flats`),
        api.get(`/societies/${societyId}/bills`),
      ]);

      let hasData = false;

      if (socRes.status === 'fulfilled' && socRes.value.data.success) {
        setSociety(socRes.value.data.society);
        hasData = true;
      } else if (socRes.status === 'rejected') {
        console.error('Failed to load society info:', socRes.reason);
      }

      if (flatsRes.status === 'fulfilled' && flatsRes.value.data.success) {
        setFlats(flatsRes.value.data.flats || []);
        hasData = true;
      } else if (flatsRes.status === 'rejected') {
        console.error('Failed to load flats:', flatsRes.reason);
      }

      if (billsRes.status === 'fulfilled' && billsRes.value.data.success) {
        setBills(billsRes.value.data.bills || []);
      } else if (billsRes.status === 'rejected') {
        console.error('Failed to load bills:', billsRes.reason);
      }

      if (!hasData) {
        const errorMsg =
          (socRes.status === 'rejected' && socRes.reason?.response?.data?.message) ||
          (flatsRes.status === 'rejected' && flatsRes.reason?.response?.data?.message) ||
          'Failed to load building data. Please check connection and retry.';
        setLoadError(errorMsg);
      }
    } catch (err: any) {
      console.error('Failed to load society details:', err);
      setLoadError(err.message || 'Failed to load society details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [societyId]);

  // Distinct wings
  const availableWings = React.useMemo(() => {
    const set = new Set(flats.map((f) => (f.wing && f.wing.trim() ? f.wing.trim() : 'Main')));
    return Array.from(set);
  }, [flats]);

  // Filtered flats for table view
  const filteredFlats = React.useMemo(() => {
    const q = flatSearch.trim().toLowerCase();
    return flats.filter((f) => {
      const flatWing = (f.wing && f.wing.trim()) || 'Main';
      const matchWing = selectedWing === 'ALL' || flatWing === selectedWing;
      if (!matchWing) return false;
      if (!q) return true;
      const flatNum = String(f.flatNumber || '').toLowerCase();
      const owner = String(f.ownerName || '').toLowerCase();
      const phone = String(f.ownerPhone || '').toLowerCase();
      return flatNum.includes(q) || owner.includes(q) || phone.includes(q);
    });
  }, [flats, selectedWing, flatSearch]);

  // Group flats by Wing and then Floor for the Interactive Floor Layout view
  const flatsByWingAndFloor = React.useMemo(() => {
    const wingMap: Record<string, { floorName: string; floorNum: number; flats: Flat[] }[]> = {};
    const byWing: Record<string, Record<string, { floorNum: number; flats: Flat[] }>> = {};

    flats.forEach((flat) => {
      const flatWing = (flat.wing && flat.wing.trim()) || 'Main';
      const floorNum = flat.floor !== null && flat.floor !== undefined ? Number(flat.floor) : 1;
      const floorName =
        flat.floorName || (flat.floor !== null && flat.floor !== undefined ? `Floor ${flat.floor}` : 'Other Units');

      if (!byWing[flatWing]) byWing[flatWing] = {};
      if (!byWing[flatWing][floorName]) {
        byWing[flatWing][floorName] = { floorNum, flats: [] };
      }
      byWing[flatWing][floorName].flats.push(flat);
    });

    Object.keys(byWing)
      .sort()
      .forEach((w) => {
        const floorsList = Object.entries(byWing[w]).map(([floorName, data]) => ({
          floorName,
          floorNum: data.floorNum,
          flats: data.flats.sort((a, b) => {
            return String(a.flatNumber).localeCompare(String(b.flatNumber), undefined, { numeric: true });
          }),
        }));
        // Sort floors descending (top floor first down to ground floor)
        floorsList.sort((a, b) => b.floorNum - a.floorNum);
        wingMap[w] = floorsList;
      });

    return wingMap;
  }, [flats]);

  // Filtered bills
  const filteredBills = React.useMemo(() => {
    return bills.filter((b) => {
      const matchStatus = billStatusFilter === 'ALL' || b.status === billStatusFilter;
      return matchStatus;
    });
  }, [bills, billStatusFilter]);

  // ─── Actions ─────────────────────────────────────────────────────────────

  // 1. Unlink resident (Discrepancy fix)
  const handleUnlinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlinkModal.flat || !unlinkModal.userId) return;
    setActionError(null);

    try {
      const res = await api.delete(
        `/flats/${unlinkModal.flat.id}/residents/${unlinkModal.userId}`,
        { data: { reason: unlinkReason || 'Discrepancy fix: Resident unlinked via Super Admin portal' } }
      );
      if (res.data.success) {
        setActionSuccess(res.data.message);
        setUnlinkModal({ open: false, flat: null, userId: '', userName: '' });
        setUnlinkReason('');
        loadData();
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to unlink resident.');
    }
  };

  // 2. Link resident
  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkModal.flat || !linkPhone) return;
    setActionError(null);

    try {
      const res = await api.post(`/flats/${linkModal.flat.id}/residents`, {
        phone: linkPhone,
        name: linkName,
        residentType: linkType,
        reason: 'Super Admin manual flat resident assignment',
      });
      if (res.data.success) {
        setActionSuccess(res.data.message);
        setLinkModal({ open: false, flat: null });
        setLinkPhone('');
        setLinkName('');
        loadData();
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to link resident.');
    }
  };

  // 3. Override maintenance bill (Protected by OVERRIDE_MAINTENANCE)
  const handleOverrideBillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideModal.bill) return;
    if (!overrideReason.trim()) {
      setActionError('A mandatory audit reason is required for financial overrides.');
      return;
    }
    setActionError(null);

    try {
      const res = await api.put(`/bills/${overrideModal.bill.id}/override`, {
        amount: overrideAmount ? parseFloat(overrideAmount) : undefined,
        status: overrideStatus,
        reason: overrideReason.trim(),
      });
      if (res.data.success) {
        setActionSuccess(res.data.message);
        setOverrideModal({ open: false, bill: null });
        setOverrideReason('');
        loadData();
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to override bill.');
    }
  };

  // Helper to open edit modal with full state
  const openEditFlatModal = (flat: Flat) => {
    setEditFlatModal({ open: true, flat });
    setEditFlatNumber(flat.flatNumber);
    setEditFlatWing(flat.wing || 'Main');
    setEditFlatFloor(flat.floor !== null && flat.floor !== undefined ? flat.floor : 1);
    setEditFlatFloorName(flat.floorName || '');
    setEditFlatType(flat.type || 'FLAT');
    setEditOwnerName(flat.ownerName || '');
    setEditOwnerPhone(flat.ownerPhone || '');
    setEditResidentType(flat.residentType || 'OWNER');
    setEditCommitteeRole(flat.committeeRole || 'SOCIETY_MEMBER');
    setEditIsBuildingAdmin(Boolean(flat.isBuildingAdmin));
    setEditFlatMaint(
      flat.maintenanceAmount !== null && flat.maintenanceAmount !== undefined
        ? String(flat.maintenanceAmount)
        : String(society?.defaultMaintenanceAmount || 0)
    );
    setEditFlatExempt(Boolean(flat.isMaintenanceExempt));
    setEditFlatNotes(flat.maintenanceNotes || '');
    setEditFlatMaxAccounts(flat.maxAccounts || 5);
  };

  // Helper to toggle Building Admin role directly
  const handleToggleBuildingAdmin = async (flat: Flat) => {
    setActionError(null);
    try {
      const res = await api.post(`/flats/${flat.id}/toggle-admin`);
      if (res.data.success) {
        setActionSuccess(res.data.message);
        loadData();
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to toggle building admin status.');
    }
  };

  // Helper to quickly update committee designation
  const handleQuickCommitteeRoleChange = async (flat: Flat, newRole: string) => {
    setActionError(null);
    try {
      const res = await api.put(`/flats/${flat.id}/committee-role`, {
        committeeRole: newRole,
      });
      if (res.data.success) {
        setActionSuccess(res.data.message);
        loadData();
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to update committee role.');
    }
  };

  // 4. Add Missing Flat
  const handleAddFlatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFlatNum.trim()) return;
    setActionError(null);

    try {
      const res = await api.post(`/societies/${societyId}/flats`, {
        wing: newFlatWing,
        flatNumber: newFlatNum.trim(),
        type: newFlatType,
        floor: newFlatFloor,
        floorName: newFlatFloorName.trim() || (newFlatFloor ? `Floor ${newFlatFloor}` : null),
        maxAccounts: newFlatMaxAccounts,
        maintenanceAmount: newFlatExempt ? 0 : parseFloat(newFlatMaint) || 2500,
        isMaintenanceExempt: newFlatExempt,
        maintenanceNotes: newFlatNotes || null,
        ownerName: newOwnerName.trim() || null,
        ownerPhone: newOwnerPhone.trim() || null,
        residentType: newResidentType,
        committeeRole: newCommitteeRole,
        isBuildingAdmin: newIsBuildingAdmin,
      });
      if (res.data.success) {
        setActionSuccess(res.data.message);
        setAddFlatModal(false);
        setNewFlatNum('');
        setNewFlatFloorName('');
        setNewFlatNotes('');
        setNewOwnerName('');
        setNewOwnerPhone('');
        setNewCommitteeRole('SOCIETY_MEMBER');
        setNewIsBuildingAdmin(false);
        loadData();
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to add flat.');
    }
  };

  // 5. Edit Existing Flat (Type, Maintenance Amount, Exemptions, Capacity, Floor Name, Owner Details, Admin & Committee Roles)
  const handleEditFlatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFlatModal.flat) return;
    setActionError(null);

    try {
      const res = await api.put(`/flats/${editFlatModal.flat.id}`, {
        flatNumber: editFlatNumber,
        wing: editFlatWing,
        floor: editFlatFloor,
        floorName: editFlatFloorName.trim() || (editFlatFloor ? `Floor ${editFlatFloor}` : null),
        type: editFlatType,
        ownerName: editOwnerName.trim() || null,
        ownerPhone: editOwnerPhone.trim() || null,
        residentType: editResidentType,
        committeeRole: editCommitteeRole,
        isBuildingAdmin: editIsBuildingAdmin,
        maintenanceAmount: editFlatExempt ? 0 : (editFlatMaint ? parseFloat(editFlatMaint) : null),
        isMaintenanceExempt: editFlatExempt,
        maintenanceNotes: editFlatNotes || null,
        maxAccounts: editFlatMaxAccounts,
      });
      if (res.data.success) {
        setActionSuccess('Flat & owner settings updated successfully.');
        setEditFlatModal({ open: false, flat: null });
        loadData();
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to update flat.');
    }
  };

  if (loading && !society) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('buildings')}
            className="flex items-center gap-2 text-xs font-semibold text-[#6A7785] hover:text-[#1E242C] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Buildings</span>
          </button>
        </div>
        <div className="p-16 rounded-3xl bg-white border border-[#E0E5E0] text-center space-y-4 shadow-xs">
          <div className="h-8 w-8 border-3 border-[#7B8C7E] border-t-transparent rounded-full animate-spin mx-auto" />
          <h3 className="text-base font-bold text-[#1E242C]">Loading Building Details...</h3>
          <p className="text-xs text-[#6A7785]">
            Querying building layout, unit matrix, and maintenance bills from Neon Cloud...
          </p>
        </div>
      </div>
    );
  }

  if (loadError && !society) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('buildings')}
            className="flex items-center gap-2 text-xs font-semibold text-[#6A7785] hover:text-[#1E242C] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Buildings</span>
          </button>
        </div>
        <div className="p-12 rounded-3xl bg-white border border-[#E65C5C]/40 text-center space-y-4 shadow-xs">
          <AlertTriangle className="h-10 w-10 text-[#E65C5C] mx-auto" />
          <h3 className="text-base font-bold text-[#1E242C]">Unable to Load Building Details</h3>
          <p className="text-xs text-[#6A7785] max-w-md mx-auto">{loadError}</p>
          <button
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold shadow-xs"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ─── Top Navigation Bar ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => onNavigate('buildings')}
          className="flex items-center gap-2 text-xs font-semibold text-[#6A7785] hover:text-[#1E242C] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Buildings</span>
        </button>

        <button
          onClick={loadData}
          className="p-2 rounded-xl bg-white border border-[#E0E5E0] hover:bg-[#F4F6F2] text-[#1E242C] self-start sm:self-auto transition-colors shadow-xs"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* ─── Building Identity Banner ──────────────────────────────────────── */}
      <div className="p-6 rounded-3xl bg-white border border-[#E0E5E0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-[#1E242C]">{society?.name}</h1>
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-[#E4E9E0] text-[#566358] border border-[#CBD4C7]">
              {society?.buildingCode}
            </span>
          </div>
          <p className="text-xs text-[#6A7785]">
            {society?.address}, {society?.city} - {society?.pincode}
          </p>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#6A7785]">
              Admin Onboarding Passcode:{' '}
              <strong className="text-amber-800 font-mono">{society?.adminCode}</strong>
            </span>
            <span>•</span>
            <span className="text-[#6A7785]">
              Wings:{' '}
              <strong className="text-[#1E242C]">
                {availableWings.join(', ') || 'Main'}
              </strong>
            </span>
          </div>
        </div>

        {/* Quick Stats Pill */}
        <div className="flex items-center gap-4 bg-[#F8FAF7] p-4 rounded-2xl border border-[#E0E5E0]">
          <div>
            <span className="text-[11px] text-[#6A7785] uppercase font-semibold">Total Flats</span>
            <div className="text-xl font-extrabold text-[#1E242C]">{flats.length}</div>
          </div>
          <div className="h-8 w-px bg-[#E0E5E0]" />
          <div>
            <span className="text-[11px] text-[#6A7785] uppercase font-semibold">Occupied</span>
            <div className="text-xl font-extrabold text-emerald-700">
              {flats.filter((f) => f.ownerName || f.isAppRegistered).length}
            </div>
          </div>
          <div className="h-8 w-px bg-[#E0E5E0]" />
          <div>
            <span className="text-[11px] text-[#6A7785] uppercase font-semibold">Bills Issued</span>
            <div className="text-xl font-extrabold text-[#7B8C7E]">{bills.length}</div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="font-medium">{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-4 rounded-xl bg-[#FBEFEF] border border-[#E65C5C]/30 text-[#E65C5C] text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#E65C5C]" />
            <span className="font-medium">{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ─── Omni-Control Hub Tabs ──────────────────────────────────────────── */}
      <div className="flex items-center gap-2 border-b border-[#E0E5E0] pb-3">
        <button
          onClick={() => setActiveSubTab('flats')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${activeSubTab === 'flats'
            ? 'bg-[#7B8C7E] text-white shadow-md shadow-[#7B8C7E]/25'
            : 'text-[#6A7785] hover:text-[#1E242C] hover:bg-[#E4E9E0]'
            }`}
        >
          <Home className="h-4 w-4" />
          <span>Flats & Resident Discrepancies ({flats.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('bills')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${activeSubTab === 'bills'
            ? 'bg-[#7B8C7E] text-white shadow-md shadow-[#7B8C7E]/25'
            : 'text-[#6A7785] hover:text-[#1E242C] hover:bg-[#E4E9E0]'
            }`}
        >
          <CreditCard className="h-4 w-4" />
          <span>Financials & Maintenance Ledger ({bills.length})</span>
          {!canOverrideMaintenance && (
            <span className="text-[10px] font-normal px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200">
              View Only
            </span>
          )}
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 1: FLATS & RESIDENTS DISCREPANCY HUB
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'flats' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="h-4 w-4 text-[#A0AAB2] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={flatSearch}
                  onChange={(e) => setFlatSearch(e.target.value)}
                  placeholder="Search flat number, resident name, phone..."
                  className="w-full pl-10 pr-4 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E]"
                />
              </div>

              {/* Wing filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[#6A7785] hidden sm:inline">Wing:</span>
                <select
                  value={selectedWing}
                  onChange={(e) => setSelectedWing(e.target.value)}
                  className="px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                >
                  <option value="ALL">All Wings</option>
                  {availableWings.map((w) => (
                    <option key={w} value={w}>
                      Wing {w}
                    </option>
                  ))}
                </select>
              </div>

              {/* View Mode Toggle */}
              <div className="flex items-center gap-1 bg-[#F4F6F2] p-1 rounded-xl border border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setViewMode('floor')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${viewMode === 'floor'
                    ? 'bg-[#7B8C7E] text-white shadow-xs'
                    : 'text-[#6A7785] hover:text-[#1E242C]'
                    }`}
                  title="Interactive Floor Layout View"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Floor Layout</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${viewMode === 'table'
                    ? 'bg-[#7B8C7E] text-white shadow-xs'
                    : 'text-[#6A7785] hover:text-[#1E242C]'
                    }`}
                  title="Tabular Unit Matrix View"
                >
                  <List className="h-3.5 w-3.5" />
                  <span>Unit Matrix</span>
                </button>
              </div>
            </div>

            {canManageFlats && (
              <button
                onClick={() => setAddFlatModal(true)}
                className="px-3.5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-[#7B8C7E]/25 transition-all self-start md:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>Add Missing Unit</span>
              </button>
            )}
          </div>

          {/* ─── VIEW 1: INTERACTIVE FLOOR-BY-FLOOR ARCHITECTURE LAYOUT ─── */}
          {viewMode === 'floor' && (
            <div className="space-y-6">
              {Object.keys(flatsByWingAndFloor).length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-white border border-[#E0E5E0] space-y-2 shadow-xs">
                  <Home className="h-8 w-8 text-[#CBD4C7] mx-auto" />
                  <p className="text-xs text-[#6A7785]">No unit blueprints available for this building.</p>
                </div>
              ) : (
                Object.entries(flatsByWingAndFloor)
                  .filter(([wing]) => selectedWing === 'ALL' || wing === selectedWing)
                  .map(([wing, floors]) => (
                    <div
                      key={wing}
                      className="p-6 rounded-3xl bg-white border border-[#E0E5E0] shadow-sm space-y-5"
                    >
                      {/* Wing Header */}
                      <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="h-3 w-3 rounded-full bg-[#7B8C7E]" />
                          <h2 className="text-base font-bold text-[#1E242C]">Wing {wing}</h2>
                          <span className="text-xs text-[#6A7785] font-mono">
                            ({floors.reduce((acc, f) => acc + f.flats.length, 0)} units total across {floors.length} floors)
                          </span>
                        </div>
                      </div>

                      {/* Floor by floor stack */}
                      <div className="space-y-4">
                        {floors.map(({ floorName, flats: floorFlats }) => {
                          const matchingFlats = floorFlats.filter((f) => {
                            if (!flatSearch.trim()) return true;
                            const q = flatSearch.trim().toLowerCase();
                            const num = String(f.flatNumber || '').toLowerCase();
                            const own = String(f.ownerName || '').toLowerCase();
                            const ph = String(f.ownerPhone || '').toLowerCase();
                            return num.includes(q) || own.includes(q) || ph.includes(q);
                          });

                          if (matchingFlats.length === 0 && flatSearch.trim()) {
                            return null;
                          }

                          return (
                            <div
                              key={floorName}
                              className="p-4 rounded-2xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-3"
                            >
                              {/* Floor Label */}
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-[#1E242C] flex items-center gap-2">
                                  <span>{floorName}</span>
                                  <span className="text-[11px] font-normal text-[#6A7785]">
                                    ({floorFlats.length} {floorFlats.length === 1 ? 'unit' : 'units'})
                                  </span>
                                </span>
                              </div>

                              {/* Floor Units Grid */}
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                                {floorFlats.map((flat) => {
                                  const isShop = flat.type === 'SHOP';
                                  const isOccupied = Boolean(flat.ownerName || (flat.flatUsers && flat.flatUsers.length > 0));
                                  const isExempt = Boolean(flat.isMaintenanceExempt);
                                  const maintAmt =
                                    flat.maintenanceAmount !== null && flat.maintenanceAmount !== undefined
                                      ? flat.maintenanceAmount
                                      : society?.defaultMaintenanceAmount || 0;

                                  const matchesFilter =
                                    !flatSearch.trim() ||
                                    String(flat.flatNumber || '').toLowerCase().includes(flatSearch.toLowerCase()) ||
                                    String(flat.ownerName || '').toLowerCase().includes(flatSearch.toLowerCase()) ||
                                    String(flat.ownerPhone || '').includes(flatSearch);

                                  return (
                                    <div
                                      key={flat.id}
                                      onClick={() => openEditFlatModal(flat)}
                                      className={`p-3 rounded-xl border transition-all cursor-pointer relative group flex flex-col justify-between ${
                                        !matchesFilter
                                          ? 'opacity-30 border-dashed border-[#CBD4C7] bg-white'
                                          : flat.isBuildingAdmin
                                          ? 'bg-amber-50/50 border-amber-300 hover:border-amber-500 hover:shadow-xs'
                                          : isShop
                                          ? 'bg-amber-50/50 border-amber-200 hover:border-amber-400 hover:shadow-xs'
                                          : 'bg-white border-[#E0E5E0] hover:border-[#7B8C7E] hover:shadow-xs'
                                      }`}
                                    >
                                      <div>
                                        {/* Top row: Unit number & Badges */}
                                        <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                                          <div className="flex items-center gap-1.5">
                                            <span className="font-mono font-bold text-xs text-[#1E242C]">
                                              {flat.flatNumber}
                                            </span>
                                            {flat.isBuildingAdmin && (
                                              <span
                                                className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500 text-white flex items-center gap-0.5 shadow-xs"
                                                title="Building Admin Clearance"
                                              >
                                                ★ Admin
                                              </span>
                                            )}
                                          </div>
                                          <span
                                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                                              isShop
                                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                                : flat.type === 'PENTHOUSE'
                                                ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                                : 'bg-[#E4E9E0] text-[#566358]'
                                            }`}
                                          >
                                            {flat.type}
                                          </span>
                                        </div>

                                        {/* Committee Designation Tag */}
                                        <div className="mb-1.5">
                                          {(() => {
                                            const badge = getCommitteeBadge(flat.committeeRole);
                                            return (
                                              <span
                                                className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border inline-flex items-center gap-1 ${badge.className}`}
                                              >
                                                <span>{badge.icon}</span>
                                                <span>{badge.label}</span>
                                              </span>
                                            );
                                          })()}
                                        </div>

                                        {/* Occupant / Owner Details */}
                                        <div className="text-[11px] truncate mb-1">
                                          {flat.ownerName ? (
                                            <div>
                                              <span className="text-[#1E242C] font-semibold block truncate" title={flat.ownerName}>
                                                👤 {flat.ownerName}
                                              </span>
                                              {flat.ownerPhone ? (
                                                <span className="text-[10px] text-emerald-700 font-mono flex items-center gap-1 mt-0.5" title="Pre-registered mobile number: Auto-approved">
                                                  <Phone className="h-2.5 w-2.5" />
                                                  <span>{flat.ownerPhone}</span>
                                                  <span className="text-[8px] bg-emerald-100 text-emerald-850 px-1 rounded font-bold">Auto-OK</span>
                                                </span>
                                              ) : (
                                                <span className="text-[10px] text-[#A0AAB2] italic">No phone attached</span>
                                              )}
                                            </div>
                                          ) : isOccupied ? (
                                            <span className="text-[#1E242C] font-medium">👤 Occupied (App user)</span>
                                          ) : (
                                            <span className="text-[#A0AAB2] italic">Vacant</span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Maintenance Tag & Quick Actions */}
                                      <div className="pt-2 border-t border-[#E0E5E0] mt-1 flex items-center justify-between text-[10px]">
                                        {isExempt ? (
                                          <span className="font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                                            ₹0 EXEMPT
                                          </span>
                                        ) : (
                                          <span className="font-mono font-semibold text-emerald-800">
                                            ₹{maintAmt}/mo
                                          </span>
                                        )}

                                        <div className="flex items-center gap-1">
                                          {/* Quick Admin Toggle */}
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleToggleBuildingAdmin(flat);
                                            }}
                                            className={`p-1 rounded transition-colors ${
                                              flat.isBuildingAdmin
                                                ? 'text-amber-600 bg-amber-100 hover:bg-amber-200'
                                                : 'text-[#A0AAB2] hover:text-[#1E242C] hover:bg-[#F4F6F2]'
                                            }`}
                                            title={flat.isBuildingAdmin ? 'Remove Building Admin Rights' : 'Make Building Admin for Society'}
                                          >
                                            <ShieldCheck className="h-3.5 w-3.5" />
                                          </button>

                                          {/* Edit Button */}
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openEditFlatModal(flat);
                                            }}
                                            className="p-1 rounded text-[#7B8C7E] hover:bg-[#E4E9E0] transition-colors"
                                            title="Edit Flat & Owner Details"
                                          >
                                            <Edit2 className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
              )}
            </div>
          )}

          {/* ─── VIEW 2: TABULAR UNIT MATRIX ─── */}
          {viewMode === 'table' && (
            <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#1E242C]">
                  <thead className="bg-[#F8FAF7] text-[#6A7785] uppercase tracking-wider text-[11px] border-b border-[#E0E5E0]">
                    <tr>
                      <th className="py-3 px-4">Unit #</th>
                      <th className="py-3 px-4">Wing & Floor</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Designation</th>
                      <th className="py-3 px-4">Building Admin</th>
                      <th className="py-3 px-4">Maintenance Fee</th>
                      <th className="py-3 px-4">Registered Owner & Mobile</th>
                      <th className="py-3 px-4">Mapped App Accounts</th>
                      <th className="py-3 px-4">Capacity</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E0E5E0]">
                    {filteredFlats.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-[#6A7785]">
                          No flats match the current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredFlats.map((flat) => {
                        const userFlats = flat.flatUsers || [];
                        const isOccupied = flat.ownerName || userFlats.length > 0;

                        return (
                          <tr key={flat.id} className="hover:bg-[#F8FAF7] transition-colors">
                            {/* Unit # */}
                            <td className="py-3 px-4 font-mono font-bold text-[#1E242C]">
                              {flat.flatNumber}
                            </td>

                            {/* Wing & Floor */}
                            <td className="py-3 px-4">
                              <span className="font-semibold text-[#1E242C]">Wing {flat.wing}</span>
                              <span className="text-[#6A7785] text-[11px] block">
                                {flat.floorName || (flat.floor !== undefined && flat.floor !== null ? `Floor ${flat.floor}` : 'N/A')}
                              </span>
                            </td>

                            {/* Type */}
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  flat.type === 'SHOP'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                    : flat.type === 'PENTHOUSE'
                                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                    : 'bg-[#E4E9E0] text-[#566358] border border-[#CBD4C7]'
                                }`}
                              >
                                {flat.type}
                              </span>
                            </td>

                            {/* Designation */}
                            <td className="py-3 px-4">
                              {(() => {
                                const badge = getCommitteeBadge(flat.committeeRole);
                                return (
                                  <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${badge.className}`}
                                  >
                                    <span>{badge.icon}</span>
                                    <span>{badge.label}</span>
                                  </span>
                                );
                              })()}
                            </td>

                            {/* Building Admin */}
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() => handleToggleBuildingAdmin(flat)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 transition-all ${
                                  flat.isBuildingAdmin
                                    ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                                    : 'bg-[#F4F6F2] text-[#6A7785] hover:text-[#1E242C] border-[#E0E5E0] hover:bg-[#E4E9E0]'
                                }`}
                                title={flat.isBuildingAdmin ? 'Click to revoke Building Admin' : 'Click to promote to Building Admin'}
                              >
                                <ShieldCheck className="h-3 w-3" />
                                <span>{flat.isBuildingAdmin ? '★ Admin' : 'Make Admin'}</span>
                              </button>
                            </td>

                            {/* Maintenance Fee */}
                            <td className="py-3 px-4 font-mono">
                              {flat.isMaintenanceExempt ? (
                                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                                  EXEMPT (₹0)
                                </span>
                              ) : flat.maintenanceAmount !== null && flat.maintenanceAmount !== undefined ? (
                                <span className="font-bold text-emerald-700">
                                  ₹{parseFloat(String(flat.maintenanceAmount)).toLocaleString('en-IN')}/mo
                                </span>
                              ) : (
                                <span className="text-[#6A7785]">
                                  ₹{(society?.defaultMaintenanceAmount || 0).toLocaleString('en-IN')}/mo
                                </span>
                              )}
                              {flat.maintenanceNotes && (
                                <span className="block text-[10px] text-[#A0AAB2] truncate max-w-[130px]">
                                  {flat.maintenanceNotes}
                                </span>
                              )}
                            </td>

                            {/* Registered Owner & Mobile */}
                            <td className="py-3 px-4">
                              {flat.ownerName ? (
                                <div>
                                  <span className="font-semibold text-[#1E242C] block">{flat.ownerName}</span>
                                  {flat.ownerPhone ? (
                                    <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-700 mt-0.5">
                                      <Phone className="h-3 w-3" />
                                      <span>{flat.ownerPhone}</span>
                                      <span className="text-[9px] bg-emerald-100 text-emerald-850 px-1 py-0.2 rounded font-bold" title="Auto-approval enabled: logging in with this mobile number requires no admin approval">
                                        Auto-OK
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-[#A0AAB2] italic">No phone attached</span>
                                  )}
                                </div>
                              ) : isOccupied ? (
                                <span className="text-[#1E242C] font-medium">👤 Occupied (App user)</span>
                              ) : (
                                <span className="text-[#A0AAB2] italic">Vacant / Unregistered</span>
                              )}
                            </td>

                            {/* Mapped App Accounts */}
                            <td className="py-3 px-4">
                              {userFlats.length === 0 ? (
                                <span className="text-[#A0AAB2] text-[11px]">No app accounts</span>
                              ) : (
                                <div className="space-y-1">
                                  {userFlats.map((uf) => (
                                    <div
                                      key={uf.id}
                                      className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-[#F8FAF7] border border-[#E0E5E0] text-[11px]"
                                    >
                                      <div>
                                        <span className="font-semibold text-[#1E242C]">
                                          {uf.user?.name || uf.userId}
                                        </span>
                                        <span className="text-[10px] text-[#6A7785] block font-mono">
                                          {uf.user?.phone} ({uf.residentType})
                                        </span>
                                      </div>

                                      {/* Instant Unlink Button */}
                                      {canManageResidents && (
                                        <button
                                          onClick={() =>
                                            setUnlinkModal({
                                              open: true,
                                              flat,
                                              userId: uf.userId,
                                              userName: uf.user?.name || uf.user?.phone || uf.userId,
                                            })
                                          }
                                          className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors"
                                          title="Unlink resident to fix wrong flat assignment"
                                        >
                                          <UserX className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>

                            {/* Capacity */}
                            <td className="py-3 px-4">
                              <span className="font-mono text-[#1E242C]">
                                {userFlats.length} / {flat.maxAccounts}
                              </span>
                            </td>

                            {/* Actions */}
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {canManageFlats && (
                                  <button
                                    onClick={() => openEditFlatModal(flat)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#E4E9E0] hover:bg-[#CBD4C7] text-[#1E242C] border border-[#CBD4C7] text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                    title="Edit unit, owner & designation"
                                  >
                                    <Edit2 className="h-3 w-3 text-[#7B8C7E]" />
                                    <span>Edit</span>
                                  </button>
                                )}
                                {canManageResidents && (
                                  <button
                                    onClick={() => setLinkModal({ open: true, flat })}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#7B8C7E] hover:bg-[#68776B] text-white text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-xs"
                                    title="Map resident to this flat"
                                  >
                                    <UserPlus className="h-3 w-3" />
                                    <span>Link</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 2: FINANCIALS & MAINTENANCE DISCREPANCY OVERRIDES
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'bills' && (
        <div className="space-y-4">
          {/* RBAC Warning Banner if user does NOT have OVERRIDE_MAINTENANCE */}
          {!canOverrideMaintenance ? (
            <div className="p-4 rounded-2xl bg-[#FDF6E3] border border-[#F0B429]/40 flex items-start gap-3 text-xs text-[#925C0C]">
              <Lock className="h-5 w-5 shrink-0 text-[#D97706] mt-0.5" />
              <div>
                <strong className="block font-bold text-[#925C0C]">
                  Maintenance Bill Overrides Locked for Your Staff Account
                </strong>
                <span>
                  You have read-only access to view building financials. Altering amounts or changing bill statuses is strictly restricted unless a Super Admin explicitly grants you the <code className="px-1.5 py-0.5 bg-[#FDF6E3] border border-[#F0B429]/30 rounded font-mono">OVERRIDE_MAINTENANCE</code> permission.
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#EBF4EC] border border-[#66A571]/40 flex items-center gap-3 text-xs text-[#2B6E38]">
              <Unlock className="h-5 w-5 shrink-0 text-[#66A571]" />
              <span>
                <strong>Omni-Control Active:</strong> You have full clearance to override maintenance bills and correct ledger discrepancies directly. All changes will be logged in the immutable audit trail.
              </span>
            </div>
          )}

          {/* Filter Bar */}
          <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#6A7785] font-semibold uppercase">Status Filter:</span>
              <div className="flex items-center gap-1.5">
                {['ALL', 'PENDING', 'PAID', 'OVERDUE'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setBillStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${billStatusFilter === st
                      ? 'bg-[#7B8C7E] text-white shadow-xs'
                      : 'bg-white text-[#6A7785] hover:text-[#1E242C] border border-[#E0E5E0] hover:bg-[#F4F6F2]'
                      }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-xs text-[#6A7785] font-mono">
              Total Bills: {filteredBills.length}
            </span>
          </div>

          {/* Bills Table */}
          <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#1E242C]">
                <thead className="bg-[#F8FAF7] text-[#6A7785] uppercase tracking-wider text-[11px] border-b border-[#E0E5E0]">
                  <tr>
                    <th className="py-3 px-4">Bill ID</th>
                    <th className="py-3 px-4">Flat Unit</th>
                    <th className="py-3 px-4">Billing Period</th>
                    <th className="py-3 px-4">Total Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Audit History</th>
                    <th className="py-3 px-4 text-right">Omni Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E0E5E0]">
                  {filteredBills.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[#A0AAB2]">
                        No maintenance bills found for this society.
                      </td>
                    </tr>
                  ) : (
                    filteredBills.map((bill) => {
                      const isPaid = bill.status === 'PAID';
                      const history = bill.statusHistory || [];

                      return (
                        <tr key={bill.id} className="hover:bg-[#F8FAF7] transition-colors">
                          <td className="py-3 px-4 font-mono text-[11px] text-[#6A7785]">
                            #{bill.id.slice(0, 8)}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#1E242C]">
                            {bill.flat ? `${bill.flat.wing}-${bill.flat.flatNumber}` : 'Flat Unit'}
                          </td>
                          <td className="py-3 px-4 font-mono text-[#6A7785]">
                            Month {bill.month} / {bill.year}
                          </td>
                          <td className="py-3 px-4 font-extrabold text-[#1E242C]">
                            ₹{parseFloat(bill.totalAmount || '0').toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${isPaid
                                ? 'bg-[#EBF4EC] text-[#2B6E38] border border-[#66A571]/40'
                                : 'bg-[#FBEFEF] text-[#C53030] border border-[#E65C5C]/40'
                                }`}
                            >
                              {bill.status}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {history.length > 0 ? (
                              <span
                                className="text-[10px] font-mono text-amber-700 underline cursor-pointer"
                                title={JSON.stringify(history, null, 2)}
                              >
                                {history.length} overrides logged
                              </span>
                            ) : (
                              <span className="text-[10px] text-[#A0AAB2]">Standard</span>
                            )}
                          </td>

                          {/* Override Action */}
                          <td className="py-3 px-4 text-right">
                            {canOverrideMaintenance ? (
                              <button
                                onClick={() => {
                                  setOverrideModal({ open: true, bill });
                                  setOverrideAmount(bill.totalAmount);
                                  setOverrideStatus(bill.status);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#FDF6E3] hover:bg-[#FBECC8] text-[#925C0C] border border-[#F0B429]/40 text-xs font-semibold flex items-center gap-1 ml-auto transition-colors"
                              >
                                <Edit2 className="h-3 w-3" />
                                <span>Override Bill</span>
                              </button>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 text-[11px] text-[#A0AAB2] cursor-not-allowed opacity-60"
                                title="Permission OVERRIDE_MAINTENANCE required"
                              >
                                <Lock className="h-3 w-3 text-[#E65C5C]" />
                                <span>Locked</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: UNLINK RESIDENT (DISCREPANCY RESOLUTION) ────────────────── */}
      {unlinkModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <UserX className="h-5 w-5 text-rose-600" />
                <span>Fix Resident Discrepancy (Unlink Account)</span>
              </h3>
              <button
                onClick={() => setUnlinkModal({ open: false, flat: null, userId: '', userName: '' })}
                className="text-[#6A7785] hover:text-[#1E242C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-[#6A7785]">
              You are unlinking <strong className="text-[#1E242C]">{unlinkModal.userName}</strong> from{' '}
              Flat{' '}
              <strong className="text-[#7B8C7E]">
                {unlinkModal.flat?.wing}-{unlinkModal.flat?.flatNumber}
              </strong>
              . This will free up the flat slot immediately without needing building admin intervention.
            </p>

            <form onSubmit={handleUnlinkSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Reason for Unlinking (Mandatory Audit Reason) *
                </label>
                <textarea
                  required
                  rows={3}
                  value={unlinkReason}
                  onChange={(e) => setUnlinkReason(e.target.value)}
                  placeholder="e.g. Resident vacated unit / wrong flat mapping corrected by Super Admin"
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() =>
                    setUnlinkModal({ open: false, flat: null, userId: '', userName: '' })
                  }
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md shadow-rose-600/20"
                >
                  Confirm Discrepancy Fix (Unlink)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: LINK RESIDENT ───────────────────────────────────────────── */}
      {linkModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-[#7B8C7E]" />
                <span>Link Resident to Flat {linkModal.flat?.wing}-{linkModal.flat?.flatNumber}</span>
              </h3>
              <button
                onClick={() => setLinkModal({ open: false, flat: null })}
                className="text-[#6A7785] hover:text-[#1E242C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleLinkSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Resident Mobile Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={linkPhone}
                  onChange={(e) => setLinkPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Resident Full Name
                </label>
                <input
                  type="text"
                  value={linkName}
                  onChange={(e) => setLinkName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Occupancy Role
                </label>
                <select
                  value={linkType}
                  onChange={(e: any) => setLinkType(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                >
                  <option value="OWNER">Owner</option>
                  <option value="TENANT">Tenant</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setLinkModal({ open: false, flat: null })}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold shadow-md shadow-[#7B8C7E]/20"
                >
                  Link Account to Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: OVERRIDE MAINTENANCE BILL ───────────────────────────────── */}
      {overrideModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Edit2 className="h-5 w-5 text-amber-600" />
                <span>Override Maintenance Bill (Discrepancy Resolution)</span>
              </h3>
              <button
                onClick={() => setOverrideModal({ open: false, bill: null })}
                className="text-[#6A7785] hover:text-[#1E242C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-[#6A7785]">
              Overriding bill for Flat{' '}
              <strong className="text-[#1E242C]">
                {overrideModal.bill?.flat?.wing}-{overrideModal.bill?.flat?.flatNumber}
              </strong>{' '}
              (Month {overrideModal.bill?.month}/{overrideModal.bill?.year}).
            </p>

            <form onSubmit={handleOverrideBillSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Adjust Total Amount (₹) *
                </label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={overrideAmount}
                  onChange={(e) => setOverrideAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Bill Status *
                </label>
                <select
                  value={overrideStatus}
                  onChange={(e) => setOverrideStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                >
                  <option value="PAID">PAID (Offline / Dispute Settled)</option>
                  <option value="PENDING">PENDING</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Audit Reason (Mandatory for Super Admin Overrides) *
                </label>
                <textarea
                  required
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Cheque received offline at head office / waiver approved for elevator breakdown"
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setOverrideModal({ open: false, bill: null })}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-md shadow-amber-600/20"
                >
                  Commit Override & Write Audit Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD MISSING FLAT ─────────────────────────────────────────── */}
      {addFlatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Plus className="h-5 w-5 text-[#7B8C7E]" />
                <span>Add Missing Unit to Building</span>
              </h3>
              <button
                onClick={() => setAddFlatModal(false)}
                className="text-[#6A7785] hover:text-[#1E242C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddFlatSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Wing *
                  </label>
                  <input
                    type="text"
                    required
                    value={newFlatWing}
                    onChange={(e) => setNewFlatWing(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Flat Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={newFlatNum}
                    onChange={(e) => setNewFlatNum(e.target.value)}
                    placeholder="e.g. 104"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Floor Number *
                  </label>
                  <input
                    type="number"
                    value={newFlatFloor}
                    onChange={(e) => {
                      const f = parseInt(e.target.value, 10) || 1;
                      setNewFlatFloor(f);
                      if (!newFlatFloorName || newFlatFloorName.startsWith('Floor ')) {
                        setNewFlatFloorName(f === 1 && newFlatType === 'SHOP' ? 'Ground Floor (Shops)' : `Floor ${f}`);
                      }
                    }}
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Floor Name / Level Label
                  </label>
                  <input
                    type="text"
                    value={newFlatFloorName}
                    onChange={(e) => setNewFlatFloorName(e.target.value)}
                    placeholder="e.g. Ground Floor, Lower Ground, Mezzanine"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Unit Type
                </label>
                <select
                  value={newFlatType}
                  onChange={(e: any) => setNewFlatType(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                >
                  <option value="FLAT">Residential Flat</option>
                  <option value="SHOP">Commercial Shop</option>
                  <option value="PENTHOUSE">Penthouse / Terrace Suite</option>
                  <option value="OFFICE">Commercial Office</option>
                  <option value="OTHER">Other / Storage</option>
                </select>
              </div>

              {/* Owner & Contact Details */}
              <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1E242C] flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#7B8C7E]" />
                    <span>Flat Owner & Resident Setup</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    Auto-Approval Enabled
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Owner / Resident Name
                    </label>
                    <input
                      type="text"
                      value={newOwnerName}
                      onChange={(e) => setNewOwnerName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Owner Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={newOwnerPhone}
                      onChange={(e) => setNewOwnerPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] font-mono focus:outline-none focus:border-[#7B8C7E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Occupancy Status
                    </label>
                    <select
                      value={newResidentType}
                      onChange={(e: any) => setNewResidentType(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    >
                      <option value="OWNER">Owner (Self Occupied)</option>
                      <option value="TENANT">Tenant</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Society Designation
                    </label>
                    <select
                      value={newCommitteeRole}
                      onChange={(e) => setNewCommitteeRole(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    >
                      <option value="SOCIETY_MEMBER">🏠 Society Member (Default)</option>
                      <option value="CHAIRMAN">👑 Chairman</option>
                      <option value="SECRETARY">📝 Secretary</option>
                      <option value="TREASURER">💼 Treasurer</option>
                      <option value="COMMITTEE_MEMBER">🛡️ Core Committee Member</option>
                    </select>
                  </div>
                </div>

                {/* Building Admin Checkbox */}
                <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsBuildingAdmin}
                    onChange={(e) => setNewIsBuildingAdmin(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD4C7] text-[#7B8C7E] focus:ring-0"
                  />
                  <div>
                    <span className="text-xs font-bold text-[#1E242C] flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#7B8C7E]" />
                      <span>Designate as Building Admin</span>
                    </span>
                    <span className="text-[11px] text-[#6A7785] block">
                      Grants society admin management controls in mobile app for this building.
                    </span>
                  </div>
                </label>

                <p className="text-[11px] text-[#6A7785] bg-white p-2 rounded-lg border border-[#E0E5E0]">
                  💡 <strong>No Admin Approval Needed:</strong> When resident logs in with this phone number, they are verified immediately.
                </p>
              </div>

              {/* Maintenance Fee or Exemption */}
              <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E242C]">
                    Maintenance Fee Exempt (₹0)?
                  </span>
                  <input
                    type="checkbox"
                    checked={newFlatExempt}
                    onChange={(e) => setNewFlatExempt(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD4C7] text-rose-600 focus:ring-0"
                  />
                </label>

                {!newFlatExempt ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Monthly Maintenance Fee (₹)
                    </label>
                    <input
                      type="number"
                      value={newFlatMaint}
                      onChange={(e) => setNewFlatMaint(e.target.value)}
                      placeholder="e.g. 2500"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] font-mono focus:outline-none focus:border-[#7B8C7E]"
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-rose-600 font-medium">
                    This unit will be billed ₹0/month.
                  </p>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Special Note / Reason
                  </label>
                  <input
                    type="text"
                    value={newFlatNotes}
                    onChange={(e) => setNewFlatNotes(e.target.value)}
                    placeholder="e.g. Builder flat exempt / Ground shop"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setAddFlatModal(false)}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold shadow-md shadow-[#7B8C7E]/25"
                >
                  Create Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: EDIT FLAT SETTINGS & CUSTOM MAINTENANCE ────────────────── */}
      {editFlatModal.open && editFlatModal.flat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Edit2 className="h-5 w-5 text-[#7B8C7E]" />
                <span>Configure Unit: Wing {editFlatWing} - {editFlatNumber}</span>
              </h3>
              <button
                onClick={() => setEditFlatModal({ open: false, flat: null })}
                className="text-[#6A7785] hover:text-[#1E242C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditFlatSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Flat / Unit Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={editFlatNumber}
                    onChange={(e) => setEditFlatNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Unit Type
                  </label>
                  <select
                    value={editFlatType}
                    onChange={(e) => setEditFlatType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  >
                    <option value="FLAT">Residential Flat</option>
                    <option value="SHOP">Commercial Shop</option>
                    <option value="PENTHOUSE">Penthouse / Terrace Suite</option>
                    <option value="OFFICE">Commercial Office</option>
                    <option value="OTHER">Other / Storage</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Floor Number
                  </label>
                  <input
                    type="number"
                    value={editFlatFloor}
                    onChange={(e) => setEditFlatFloor(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Floor Name / Level Label
                  </label>
                  <input
                    type="text"
                    value={editFlatFloorName}
                    onChange={(e) => setEditFlatFloorName(e.target.value)}
                    placeholder="e.g. Ground Floor, Mezzanine, Penthouse"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
              </div>

              {/* Owner & Contact Details */}
              <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1E242C] flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#7B8C7E]" />
                    <span>Flat Owner & Resident Setup</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    Auto-Approval Enabled
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Owner / Resident Name
                    </label>
                    <input
                      type="text"
                      value={editOwnerName}
                      onChange={(e) => setEditOwnerName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Owner Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={editOwnerPhone}
                      onChange={(e) => setEditOwnerPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] font-mono focus:outline-none focus:border-[#7B8C7E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Occupancy Status
                    </label>
                    <select
                      value={editResidentType}
                      onChange={(e: any) => setEditResidentType(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    >
                      <option value="OWNER">Owner (Self Occupied)</option>
                      <option value="TENANT">Tenant</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Society Designation
                    </label>
                    <select
                      value={editCommitteeRole}
                      onChange={(e) => setEditCommitteeRole(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    >
                      <option value="SOCIETY_MEMBER">🏠 Society Member (Default)</option>
                      <option value="CHAIRMAN">👑 Chairman</option>
                      <option value="SECRETARY">📝 Secretary</option>
                      <option value="TREASURER">💼 Treasurer</option>
                      <option value="COMMITTEE_MEMBER">🛡️ Core Committee Member</option>
                    </select>
                  </div>
                </div>

                {/* Building Admin Checkbox */}
                <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editIsBuildingAdmin}
                    onChange={(e) => setEditIsBuildingAdmin(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD4C7] text-[#7B8C7E] focus:ring-0"
                  />
                  <div>
                    <span className="text-xs font-bold text-[#1E242C] flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#7B8C7E]" />
                      <span>Designate as Building Admin</span>
                    </span>
                    <span className="text-[11px] text-[#6A7785] block">
                      Grants society admin management controls in mobile app for this building.
                    </span>
                  </div>
                </label>

                <p className="text-[11px] text-[#6A7785] bg-white p-2 rounded-lg border border-[#E0E5E0]">
                  💡 <strong>No Admin Approval Needed:</strong> When resident logs in with this phone number, they are verified immediately.
                </p>
              </div>

              {/* Maintenance Fee or Exemption */}
              <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E242C]">
                    Maintenance Fee Exempt (₹0)?
                  </span>
                  <input
                    type="checkbox"
                    checked={editFlatExempt}
                    onChange={(e) => setEditFlatExempt(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD4C7] text-rose-600 focus:ring-0"
                  />
                </label>

                {!editFlatExempt ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                      Monthly Maintenance Fee (₹)
                    </label>
                    <input
                      type="number"
                      value={editFlatMaint}
                      onChange={(e) => setEditFlatMaint(e.target.value)}
                      placeholder="e.g. 3500"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] font-mono focus:outline-none focus:border-[#7B8C7E]"
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-rose-600 font-medium">
                    This flat will be billed ₹0 maintenance (e.g. Builder unit, Society office, or waiver).
                  </p>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                    Special Note / Waiver Reason
                  </label>
                  <input
                    type="text"
                    value={editFlatNotes}
                    onChange={(e) => setEditFlatNotes(e.target.value)}
                    placeholder="e.g. Builder flat exempt / Penthouse terrace premium"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E242C] mb-1">
                  Max Allowed App Accounts Capacity
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={editFlatMaxAccounts}
                  onChange={(e) => setEditFlatMaxAccounts(parseInt(e.target.value, 10) || 5)}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setEditFlatModal({ open: false, flat: null })}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold shadow-md shadow-[#7B8C7E]/25"
                >
                  Save Unit Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
