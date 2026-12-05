import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit2,
  History,
  LayoutGrid,
  List,
  Lock,
  Receipt,
  Search,
  Unlock,
  X,
} from 'lucide-react';
import { Flat, MaintenanceBill } from '../../types';

interface FinancialLedgerTabProps {
  flats: Flat[];
  bills: MaintenanceBill[];
  canOverrideMaintenance: boolean;
  onOpenGenerateBills: () => void;
  onOpenOverrideModal: (bill: MaintenanceBill) => void;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const formatPeriod = (month: number, year: number) => {
  const mName = MONTH_NAMES[(month || 1) - 1] || `M${month}`;
  return `${mName} ${year}`;
};

const formatCurrency = (val: string | number | undefined | null) => {
  const num = parseFloat(String(val ?? 0)) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
};

export const FinancialLedgerTab: React.FC<FinancialLedgerTabProps> = ({
  flats,
  bills,
  canOverrideMaintenance,
  onOpenGenerateBills,
  onOpenOverrideModal,
}) => {
  const [ledgerView, setLedgerView] = useState<'per_flat' | 'all_bills'>('per_flat');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [expandedFlats, setExpandedFlats] = useState<Record<string, boolean>>({});
  const [historyModalBill, setHistoryModalBill] = useState<MaintenanceBill | null>(null);

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(bills.map((b) => b.year))).sort((a, b) => b - a);
    return years;
  }, [bills]);

  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bills.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (selectedYear !== 'ALL' && String(b.year) !== selectedYear) return false;
      if (selectedMonth !== 'ALL' && String(b.month) !== selectedMonth) return false;
      if (q) {
        const flatNum = (b.flat?.flatNumber || '').toLowerCase();
        const wing = (b.flat?.wing || '').toLowerCase();
        const owner = (b.flat?.ownerName || '').toLowerCase();
        const phone = (b.flat?.ownerPhone || '').toLowerCase();
        const combined = `${wing}-${flatNum} ${flatNum} ${owner} ${phone}`;
        if (!combined.includes(q)) return false;
      }
      return true;
    });
  }, [bills, statusFilter, selectedYear, selectedMonth, searchQuery]);

  // Financial Summary metrics over filtered bills
  const metrics = useMemo(() => {
    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    const unpaidFlatIds = new Set<string>();

    for (const b of filteredBills) {
      const amt = parseFloat(b.totalAmount || '0') || 0;
      totalBilled += amt;
      if (b.status === 'PAID') {
        totalCollected += amt;
        paidCount++;
      } else {
        totalPending += amt;
        unpaidCount++;
        if (b.flatId) unpaidFlatIds.add(b.flatId);
      }
    }

    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
    return {
      totalBilled,
      totalCollected,
      totalPending,
      paidCount,
      unpaidCount,
      flatsWithDues: unpaidFlatIds.size,
      collectionRate,
    };
  }, [filteredBills]);

  // Group filtered bills per flat for clean per-flat understanding
  const perFlatLedgers = useMemo(() => {
    const flatLookup = new Map<string, Flat>();
    for (const f of flats) flatLookup.set(f.id, f);

    const groups = new Map<
      string,
      {
        flatId: string;
        wing: string;
        flatNumber: string;
        ownerName: string;
        ownerPhone: string;
        isExempt: boolean;
        bills: MaintenanceBill[];
        totalBilled: number;
        totalPaid: number;
        totalDue: number;
        overdueCount: number;
      }
    >();

    for (const b of filteredBills) {
      const fid = b.flatId || b.flat?.id || b.id;
      const flatMeta = flatLookup.get(fid);
      if (!groups.has(fid)) {
        groups.set(fid, {
          flatId: fid,
          wing: b.flat?.wing || flatMeta?.wing || 'Main',
          flatNumber: b.flat?.flatNumber || flatMeta?.flatNumber || 'Unit',
          ownerName: b.flat?.ownerName || flatMeta?.ownerName || 'Unassigned',
          ownerPhone: b.flat?.ownerPhone || flatMeta?.ownerPhone || '',
          isExempt: Boolean(flatMeta?.isMaintenanceExempt),
          bills: [],
          totalBilled: 0,
          totalPaid: 0,
          totalDue: 0,
          overdueCount: 0,
        });
      }
      const g = groups.get(fid)!;
      g.bills.push(b);
      const amt = parseFloat(b.totalAmount || '0') || 0;
      g.totalBilled += amt;
      if (b.status === 'PAID') {
        g.totalPaid += amt;
      } else {
        g.totalDue += amt;
        if (b.status === 'OVERDUE') g.overdueCount++;
      }
    }

    const list = Array.from(groups.values());
    for (const g of list) {
      g.bills.sort((a, b) => (b.year !== a.year ? b.year - a.year : b.month - a.month));
    }
    // Sort flats with pending dues first, then wing + flat number
    list.sort((a, b) => {
      if ((b.totalDue > 0) !== (a.totalDue > 0)) return b.totalDue > 0 ? 1 : -1;
      const wCmp = a.wing.localeCompare(b.wing);
      if (wCmp !== 0) return wCmp;
      return a.flatNumber.localeCompare(b.flatNumber, undefined, { numeric: true });
    });
    return list;
  }, [filteredBills, flats]);

  const toggleExpand = (flatId: string) => {
    setExpandedFlats((prev) => ({ ...prev, [flatId]: !(prev[flatId] ?? true) }));
  };

  const renderStatusPill = (status: string) => {
    if (status === 'PAID') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EBF4EC] text-[#2B6E38] border border-[#66A571]/40">
          PAID
        </span>
      );
    }
    if (status === 'OVERDUE') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          OVERDUE
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        PENDING
      </span>
    );
  };

  const renderAmountBreakdown = (bill: MaintenanceBill) => {
    const base = parseFloat(bill.baseAmount || '0') || 0;
    const fine = parseFloat(bill.fineAmount || '0') || 0;
    const late = parseFloat(bill.lateFee || '0') || 0;
    const ded = parseFloat(bill.deductionAmount || '0') || 0;
    const hasExtras = fine > 0 || late > 0 || ded > 0;

    return (
      <div>
        <span className="font-mono font-extrabold text-[#1E242C]">
          {formatCurrency(bill.totalAmount)}
        </span>
        {hasExtras && (
          <span className="block text-[10px] text-[#6A7785] font-mono">
            Base {formatCurrency(base)}
            {late > 0 ? ` + Late ${formatCurrency(late)}` : ''}
            {fine > 0 ? ` + Fine ${formatCurrency(fine)}` : ''}
            {ded > 0 ? ` − Ded ${formatCurrency(ded)}` : ''}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* RBAC Banner */}
      {!canOverrideMaintenance ? (
        <div className="p-4 rounded-2xl bg-[#FDF6E3] border border-[#F0B429]/40 flex items-start gap-3 text-xs text-[#925C0C]">
          <Lock className="h-5 w-5 shrink-0 text-[#D97706] mt-0.5" />
          <div>
            <strong className="block font-bold text-[#925C0C]">
              Maintenance Bill Overrides Locked for Your Staff Account
            </strong>
            <span>
              You have read-only access to view building financials. Altering amounts or changing bill statuses requires the{' '}
              <code className="px-1.5 py-0.5 bg-[#FDF6E3] border border-[#F0B429]/30 rounded font-mono">
                OVERRIDE_MAINTENANCE
              </code>{' '}
              permission.
            </span>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-[#EBF4EC] border border-[#66A571]/40 flex items-center justify-between gap-3 text-xs text-[#2B6E38]">
          <div className="flex items-center gap-2.5">
            <Unlock className="h-4 w-4 shrink-0 text-[#66A571]" />
            <span>
              <strong>Omni-Control Active:</strong> Generate monthly bills, impose fines, apply waivers, or settle offline payments per flat with full audit history.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenGenerateBills}
            className="px-3.5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Generate Monthly Bills</span>
          </button>
        </div>
      )}

      {/* Top Financial Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] shadow-xs">
          <span className="text-[11px] font-bold uppercase text-[#6A7785]">Total Billed</span>
          <div className="text-lg font-extrabold text-[#1E242C] font-mono mt-1">
            {formatCurrency(metrics.totalBilled)}
          </div>
          <span className="text-[11px] text-[#6A7785]">
            {filteredBills.length} bills in view
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] shadow-xs">
          <span className="text-[11px] font-bold uppercase text-[#6A7785]">Total Collected</span>
          <div className="text-lg font-extrabold text-emerald-700 font-mono mt-1">
            {formatCurrency(metrics.totalCollected)}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold">
            {metrics.collectionRate}% collection ({metrics.paidCount} paid)
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] shadow-xs">
          <span className="text-[11px] font-bold uppercase text-[#6A7785]">Outstanding Dues</span>
          <div className="text-lg font-extrabold text-rose-700 font-mono mt-1">
            {formatCurrency(metrics.totalPending)}
          </div>
          <span className="text-[11px] text-rose-700 font-semibold">
            {metrics.unpaidCount} unpaid bills
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] shadow-xs">
          <span className="text-[11px] font-bold uppercase text-[#6A7785]">Flats With Dues</span>
          <div className="text-lg font-extrabold text-amber-700 font-mono mt-1">
            {metrics.flatsWithDues}
          </div>
          <span className="text-[11px] text-[#6A7785]">
            of {perFlatLedgers.length} billed units
          </span>
        </div>
      </div>

      {/* Filter & View Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search flat / owner */}
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="h-3.5 w-3.5 text-[#A0AAB2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search flat #, owner, phone..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] text-xs text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
            />
          </div>

          {/* Month Filter */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] text-xs font-semibold text-[#1E242C]"
          >
            <option value="ALL">All Months</option>
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={String(idx + 1)}>
                {m}
              </option>
            ))}
          </select>

          {/* Year Filter */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] text-xs font-semibold text-[#1E242C]"
          >
            <option value="ALL">All Years</option>
            {availableYears.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          {/* Status Pills */}
          <div className="flex items-center gap-1">
            {['ALL', 'PENDING', 'PAID', 'OVERDUE'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                  statusFilter === st
                    ? 'bg-[#7B8C7E] text-white shadow-xs'
                    : 'bg-white text-[#6A7785] hover:text-[#1E242C] border border-[#E0E5E0] hover:bg-[#F4F6F2]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F6F2] border border-[#E0E5E0] self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setLedgerView('per_flat')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              ledgerView === 'per_flat'
                ? 'bg-white text-[#1E242C] shadow-xs'
                : 'text-[#6A7785] hover:text-[#1E242C]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Per-Flat Ledger</span>
          </button>
          <button
            type="button"
            onClick={() => setLedgerView('all_bills')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              ledgerView === 'all_bills'
                ? 'bg-white text-[#1E242C] shadow-xs'
                : 'text-[#6A7785] hover:text-[#1E242C]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>All Bills ({filteredBills.length})</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filteredBills.length === 0 ? (
        <div className="p-12 rounded-2xl bg-white border border-[#E0E5E0] text-center space-y-2">
          <Receipt className="h-8 w-8 text-[#A0AAB2] mx-auto" />
          <p className="text-sm font-bold text-[#1E242C]">No Maintenance Bills Found</p>
          <p className="text-xs text-[#6A7785]">
            Adjust your filters or click &ldquo;Generate Monthly Bills&rdquo; to issue bills for all flats.
          </p>
        </div>
      ) : ledgerView === 'per_flat' ? (
        /* ─── VIEW 1: CLEAN PER-FLAT LEDGER CARDS ─────────────────────────── */
        <div className="space-y-3">
          {perFlatLedgers.map((group) => {
            const isExpanded = expandedFlats[group.flatId] ?? true;
            const hasDues = group.totalDue > 0;

            return (
              <div
                key={group.flatId}
                className={`rounded-2xl bg-white border overflow-hidden shadow-xs ${
                  hasDues ? 'border-amber-300' : 'border-[#E0E5E0]'
                }`}
              >
                {/* Flat Ledger Header */}
                <button
                  type="button"
                  onClick={() => toggleExpand(group.flatId)}
                  className="w-full px-5 py-3.5 bg-[#F8FAF7] hover:bg-[#F1F5EE] border-b border-[#E0E5E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-[#6A7785] shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#6A7785] shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-[#1E242C]">
                          Wing {group.wing} • Flat {group.flatNumber}
                        </span>
                        {group.isExempt && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            EXEMPT
                          </span>
                        )}
                        {hasDues ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            {formatCurrency(group.totalDue)} Due
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> All Clear
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#6A7785] mt-0.5">
                        {group.ownerName}
                        {group.ownerPhone ? ` • ${group.ownerPhone}` : ''} • {group.bills.length}{' '}
                        {group.bills.length === 1 ? 'bill' : 'bills'}
                      </div>
                    </div>
                  </div>

                  {/* Per-Flat Mini Totals */}
                  <div className="flex items-center gap-5 text-xs pl-7 sm:pl-0">
                    <div>
                      <span className="block text-[10px] uppercase text-[#6A7785] font-semibold">Billed</span>
                      <span className="font-mono font-bold text-[#1E242C]">
                        {formatCurrency(group.totalBilled)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#6A7785] font-semibold">Paid</span>
                      <span className="font-mono font-bold text-emerald-700">
                        {formatCurrency(group.totalPaid)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#6A7785] font-semibold">Balance Due</span>
                      <span
                        className={`font-mono font-extrabold ${
                          hasDues ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatCurrency(group.totalDue)}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Monthly Ledger Rows for this Flat */}
                {isExpanded && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-[#1E242C]">
                      <thead className="bg-white text-[#6A7785] uppercase text-[10px] border-b border-[#E0E5E0]">
                        <tr>
                          <th className="py-2 px-5">Period</th>
                          <th className="py-2 px-4">Base</th>
                          <th className="py-2 px-4">Fine / Late</th>
                          <th className="py-2 px-4">Deduction</th>
                          <th className="py-2 px-4">Net Total</th>
                          <th className="py-2 px-4">Status</th>
                          <th className="py-2 px-4">Payment / Audit</th>
                          <th className="py-2 px-5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F2EE]">
                        {group.bills.map((bill) => {
                          const finePlusLate =
                            (parseFloat(bill.fineAmount || '0') || 0) +
                            (parseFloat(bill.lateFee || '0') || 0);
                          const ded = parseFloat(bill.deductionAmount || '0') || 0;
                          const history = bill.statusHistory || [];

                          return (
                            <tr key={bill.id} className="hover:bg-[#F8FAF7]">
                              <td className="py-2.5 px-5 font-semibold">
                                <span>{formatPeriod(bill.month, bill.year)}</span>
                                {bill.billNo && (
                                  <span className="block text-[10px] font-mono text-[#A0AAB2]">
                                    Bill #{bill.billNo}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 font-mono">
                                {formatCurrency(bill.baseAmount)}
                              </td>
                              <td className="py-2.5 px-4 font-mono">
                                {finePlusLate > 0 ? (
                                  <span className="text-rose-700 font-semibold">
                                    +{formatCurrency(finePlusLate)}
                                    {bill.fineReason && (
                                      <span className="block text-[10px] font-sans text-[#6A7785] truncate max-w-[140px]">
                                        {bill.fineReason}
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-[#A0AAB2]">—</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 font-mono">
                                {ded > 0 ? (
                                  <span className="text-emerald-700 font-semibold">
                                    −{formatCurrency(ded)}
                                    {bill.deductionReason && (
                                      <span className="block text-[10px] font-sans text-[#6A7785] truncate max-w-[140px]">
                                        {bill.deductionReason}
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-[#A0AAB2]">—</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 font-mono font-extrabold">
                                {formatCurrency(bill.totalAmount)}
                              </td>
                              <td className="py-2.5 px-4">{renderStatusPill(bill.status)}</td>
                              <td className="py-2.5 px-4 text-[11px]">
                                {bill.payment ? (
                                  <div>
                                    <span className="font-semibold text-emerald-700">
                                      {bill.payment.method}
                                    </span>
                                    {bill.payment.paidAt && (
                                      <span className="block text-[10px] text-[#6A7785]">
                                        {new Date(bill.payment.paidAt).toLocaleDateString('en-IN')}
                                      </span>
                                    )}
                                  </div>
                                ) : null}
                                {history.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setHistoryModalBill(bill)}
                                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 hover:underline mt-0.5"
                                  >
                                    <History className="h-3 w-3" />
                                    <span>{history.length} override log(s)</span>
                                  </button>
                                ) : !bill.payment ? (
                                  <span className="text-[10px] text-[#A0AAB2]">Standard</span>
                                ) : null}
                              </td>
                              <td className="py-2.5 px-5 text-right">
                                {canOverrideMaintenance ? (
                                  <button
                                    type="button"
                                    onClick={() => onOpenOverrideModal(bill)}
                                    className="px-2.5 py-1 rounded-lg bg-[#FDF6E3] hover:bg-[#FBECC8] text-[#925C0C] border border-[#F0B429]/40 text-[11px] font-semibold inline-flex items-center gap-1"
                                  >
                                    <Edit2 className="h-3 w-3" />
                                    <span>Adjust / Override</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-[#A0AAB2]">View Only</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ─── VIEW 2: ALL BILLS FLAT TABLE ─────────────────────────────────── */
        <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#1E242C]">
              <thead className="bg-[#F8FAF7] text-[#6A7785] uppercase tracking-wider text-[11px] border-b border-[#E0E5E0]">
                <tr>
                  <th className="py-3 px-4">Flat & Owner</th>
                  <th className="py-3 px-4">Billing Period</th>
                  <th className="py-3 px-4">Amount Breakdown</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Payment / Audit</th>
                  <th className="py-3 px-4 text-right">Omni Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E5E0]">
                {filteredBills.map((bill) => {
                  const history = bill.statusHistory || [];
                  return (
                    <tr key={bill.id} className="hover:bg-[#F8FAF7] transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#1E242C] block">
                          {bill.flat ? `Wing ${bill.flat.wing} • ${bill.flat.flatNumber}` : 'Flat Unit'}
                        </span>
                        <span className="text-[11px] text-[#6A7785]">
                          {bill.flat?.ownerName || 'Unassigned'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1E242C]">
                        {formatPeriod(bill.month, bill.year)}
                      </td>
                      <td className="py-3 px-4">{renderAmountBreakdown(bill)}</td>
                      <td className="py-3 px-4">{renderStatusPill(bill.status)}</td>
                      <td className="py-3 px-4">
                        {bill.payment && (
                          <span className="block text-[11px] font-semibold text-emerald-700">
                            Paid via {bill.payment.method}
                          </span>
                        )}
                        {history.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setHistoryModalBill(bill)}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 hover:underline"
                          >
                            <History className="h-3 w-3" />
                            <span>{history.length} overrides logged</span>
                          </button>
                        ) : !bill.payment ? (
                          <span className="text-[10px] text-[#A0AAB2]">Standard</span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canOverrideMaintenance ? (
                          <button
                            type="button"
                            onClick={() => onOpenOverrideModal(bill)}
                            className="px-3 py-1.5 rounded-lg bg-[#FDF6E3] hover:bg-[#FBECC8] text-[#925C0C] border border-[#F0B429]/40 text-xs font-semibold inline-flex items-center gap-1 ml-auto"
                          >
                            <Edit2 className="h-3 w-3" />
                            <span>Override Bill</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#A0AAB2]">
                            <Lock className="h-3 w-3 text-[#E65C5C]" />
                            <span>Locked</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Readable Override Audit History Modal */}
      {historyModalBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <History className="h-4 w-4 text-amber-600" />
                <span>
                  Audit History • {historyModalBill.flat?.wing}-{historyModalBill.flat?.flatNumber} (
                  {formatPeriod(historyModalBill.month, historyModalBill.year)})
                </span>
              </h3>
              <button onClick={() => setHistoryModalBill(null)}>
                <X className="h-5 w-5 text-[#6A7785]" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {(historyModalBill.statusHistory || []).map((entry: any, idx: number) => (
                <div
                  key={entry.id || idx}
                  className="p-3 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1E242C]">
                      {entry.action || `${entry.previousStatus || ''} → ${entry.newStatus || ''}`}
                    </span>
                    <span className="text-[10px] text-[#6A7785] font-mono">
                      {entry.timestamp ? new Date(entry.timestamp).toLocaleString('en-IN') : ''}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6A7785]">
                    By: <strong className="text-[#1E242C]">{entry.by || entry.changedBy || 'Admin'}</strong>
                  </div>
                  {entry.reason && (
                    <div className="text-[11px] text-[#1E242C] bg-white p-2 rounded-lg border border-[#E0E5E0]">
                      {entry.reason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
