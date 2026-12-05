import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit2,
  Plus,
  Receipt,
  Repeat,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import api from '../../services/api';

interface OperationsCommonProps {
  societyId: number;
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
}

// ─── 1. Pending Resident Join Requests (Approvals Parity) ─────────────────────

interface PendingApprovalsBarProps extends OperationsCommonProps {
  canManageResidents: boolean;
  onApprovedOrRejected: () => void;
}

export const PendingApprovalsSection: React.FC<PendingApprovalsBarProps> = ({
  societyId,
  canManageResidents,
  onApprovedOrRejected,
  onNotifySuccess,
  onNotifyError,
}) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadPending = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/societies/${societyId}/pending-requests`);
      if (res.data.success) {
        setRequests(res.data.requests || []);
      }
    } catch {
      // ignore silently if user lacks permission
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canManageResidents) loadPending();
  }, [societyId, canManageResidents]);

  if (!canManageResidents || (!loading && requests.length === 0)) {
    return null;
  }

  const handleDecision = async (userFlatId: string, approve: boolean) => {
    try {
      const res = await api.post(
        `/requests/${userFlatId}/${approve ? 'approve' : 'reject'}`,
        { reason: approve ? 'Approved by Super Admin' : 'Rejected by Super Admin' }
      );
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        loadPending();
        onApprovedOrRejected();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to process join request.');
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900 uppercase tracking-wider">
          <Clock className="h-4 w-4 text-amber-600" />
          <span>Pending Resident Join Approvals ({requests.length})</span>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {requests.map((req) => (
          <div
            key={req.id}
            className="p-3 rounded-xl bg-white border border-amber-200 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#1E242C] truncate">
                {req.user?.name || 'Resident'} • Wing {req.flat?.wing}-{req.flat?.flatNumber}
              </div>
              <div className="text-[11px] text-[#6A7785] font-mono truncate">
                {req.user?.phone || req.user?.email || 'No contact'} ({req.role || 'RESIDENT'})
              </div>
              {req.notes && (
                <div className="text-[10px] text-amber-800 truncate mt-0.5">{req.notes}</div>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleDecision(req.id, true)}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                onClick={() => handleDecision(req.id, false)}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-bold flex items-center gap-1"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── 2. Generate Monthly Maintenance Bills Modal ──────────────────────────────

interface GenerateBillsModalProps extends OperationsCommonProps {
  open: boolean;
  defaultAmount?: number;
  onClose: () => void;
  onGenerated: () => void;
}

export const GenerateBillsModal: React.FC<GenerateBillsModalProps> = ({
  open,
  societyId,
  defaultAmount = 2500,
  onClose,
  onGenerated,
  onNotifySuccess,
  onNotifyError,
}) => {
  const now = new Date();
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [year, setYear] = useState<number>(now.getFullYear());
  const [dueDayOfMonth, setDueDayOfMonth] = useState<number>(25);
  const [lateFeeAmount, setLateFeeAmount] = useState<string>('0');
  const [overrideAmount, setOverrideAmount] = useState<string>(defaultAmount ? String(defaultAmount) : '');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post(`/societies/${societyId}/bills/generate`, {
        month,
        year,
        dueDayOfMonth,
        lateFeeAmount: parseFloat(lateFeeAmount) || 0,
        ...(overrideAmount.trim() !== '' && { overrideAmount: parseFloat(overrideAmount) }),
      });
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        onGenerated();
        onClose();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to generate bills.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
          <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#7B8C7E]" />
            <span>Generate Monthly Maintenance Bills</span>
          </h3>
          <button onClick={onClose} className="text-[#6A7785] hover:text-[#1E242C]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E242C] mb-1">Month *</label>
              <select
                value={month}
                onChange={(e) => setMonth(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs"
              >
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                  <option key={m} value={m}>
                    {new Date(2026, m - 1, 1).toLocaleString('en-US', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E242C] mb-1">Year *</label>
              <input
                type="number"
                required
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value, 10) || now.getFullYear())}
                className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E242C] mb-1">Due Day of Month</label>
              <input
                type="number"
                min={1}
                max={28}
                value={dueDayOfMonth}
                onChange={(e) => setDueDayOfMonth(parseInt(e.target.value, 10) || 25)}
                className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E242C] mb-1">Default Late Fee (₹)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={lateFeeAmount}
                onChange={(e) => setLateFeeAmount(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E242C] mb-1">
              Base Per-Flat Amount (₹) (leave empty to auto-split month expenses)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={overrideAmount}
              onChange={(e) => setOverrideAmount(e.target.value)}
              placeholder="Auto-calculate from expenses or enter fixed amount"
              className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs font-mono"
            />
            <p className="text-[11px] text-[#6A7785] mt-1">
              Respects custom per-flat maintenance overrides and exempt units automatically.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white text-[#6A7785] text-xs font-semibold border border-[#E0E5E0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Generating...' : 'Generate Bills'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── 3. Expenses & Other Society Revenue Tab ──────────────────────────────────

interface ExpensesAndRevenueTabProps extends OperationsCommonProps {
  canManageExpenses: boolean;
}

const EXPENSE_CATEGORIES = ['ELECTRICITY', 'WATER', 'CLEANING', 'AMC', 'REPAIRS', 'SECURITY', 'LIFT', 'OTHER'];
const INCOME_CATEGORIES = ['SHOP_RENT', 'TERRACE_RENT', 'COMMUNITY_HALL', 'PARKING_RENT', 'ADVERTISEMENT', 'OTHER'];
const PAYMENT_METHODS = ['NET_BANKING', 'UPI', 'CARD', 'CASH', 'CHEQUE'];

export const ExpensesAndRevenueTab: React.FC<ExpensesAndRevenueTabProps> = ({
  societyId,
  canManageExpenses,
  onNotifySuccess,
  onNotifyError,
}) => {
  const now = new Date();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [incomes, setIncomes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Expense form/modal state
  const [expenseModal, setExpenseModal] = useState<{ open: boolean; editing: any | null }>({ open: false, editing: null });
  const [expCategory, setExpCategory] = useState('ELECTRICITY');
  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expMonth, setExpMonth] = useState(now.getMonth() + 1);
  const [expYear, setExpYear] = useState(now.getFullYear());
  const [expRecurring, setExpRecurring] = useState(false);

  // Income modal state
  const [incomeModal, setIncomeModal] = useState(false);
  const [incTitle, setIncTitle] = useState('');
  const [incCategory, setIncCategory] = useState('SHOP_RENT');
  const [incAmount, setIncAmount] = useState('');
  const [incPayer, setIncPayer] = useState('');
  const [incMethod, setIncMethod] = useState('NET_BANKING');
  const [incMonth, setIncMonth] = useState(now.getMonth() + 1);
  const [incYear, setIncYear] = useState(now.getFullYear());
  const [incNotes, setIncNotes] = useState('');
  const [incRecurring, setIncRecurring] = useState(false);

  const loadFinanceOps = async () => {
    setLoading(true);
    try {
      const [expRes, incRes] = await Promise.allSettled([
        api.get(`/societies/${societyId}/expenses`),
        api.get(`/societies/${societyId}/incomes`),
      ]);
      if (expRes.status === 'fulfilled' && expRes.value.data.success) {
        setExpenses(expRes.value.data.expenses || []);
      }
      if (incRes.status === 'fulfilled' && incRes.value.data.success) {
        setIncomes(incRes.value.data.incomes || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinanceOps();
  }, [societyId]);

  const openExpenseModal = (editing: any | null = null) => {
    setExpenseModal({ open: true, editing });
    if (editing) {
      setExpCategory(editing.category || 'OTHER');
      setExpAmount(String(editing.amount || ''));
      setExpDesc(editing.description || '');
      setExpMonth(editing.month || now.getMonth() + 1);
      setExpYear(editing.year || now.getFullYear());
      setExpRecurring(Boolean(editing.isRecurring));
    } else {
      setExpCategory('ELECTRICITY');
      setExpAmount('');
      setExpDesc('');
      setExpMonth(now.getMonth() + 1);
      setExpYear(now.getFullYear());
      setExpRecurring(false);
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        category: expCategory,
        amount: parseFloat(expAmount),
        description: expDesc,
        month: expMonth,
        year: expYear,
        isRecurring: expRecurring,
      };
      const res = expenseModal.editing
        ? await api.put(`/expenses/${expenseModal.editing.id}`, payload)
        : await api.post(`/societies/${societyId}/expenses`, payload);
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        setExpenseModal({ open: false, editing: null });
        loadFinanceOps();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to save expense.');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      const res = await api.delete(`/expenses/${id}`);
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        loadFinanceOps();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to delete expense.');
    }
  };

  const handleCreateIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post(`/societies/${societyId}/incomes`, {
        title: incTitle,
        category: incCategory,
        amount: parseFloat(incAmount),
        payerName: incPayer,
        paymentMethod: incMethod,
        month: incMonth,
        year: incYear,
        notes: incNotes,
        isRecurring: incRecurring,
      });
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        setIncomeModal(false);
        setIncTitle('');
        setIncAmount('');
        setIncPayer('');
        setIncNotes('');
        loadFinanceOps();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to record income.');
    }
  };

  const handleDeleteIncome = async (id: string) => {
    try {
      const res = await api.delete(`/incomes/${id}`);
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        loadFinanceOps();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to delete income.');
    }
  };

  const totalSpent = expenses.reduce((s, e) => s + parseFloat(e.amount || 0), 0);
  const totalRevenue = incomes.reduce((s, i) => s + parseFloat(i.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-[#6A7785]">Total Recorded Expenses</span>
            <div className="text-xl font-extrabold text-rose-700 mt-0.5">
              ₹{totalSpent.toLocaleString('en-IN')}
            </div>
          </div>
          {canManageExpenses && (
            <button
              type="button"
              onClick={() => openExpenseModal(null)}
              className="px-3.5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Expense</span>
            </button>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E0E5E0] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-[#6A7785]">Other Society Revenue</span>
            <div className="text-xl font-extrabold text-emerald-700 mt-0.5">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
          </div>
          {canManageExpenses && (
            <button
              type="button"
              onClick={() => setIncomeModal(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <DollarSign className="h-3.5 w-3.5" />
              <span>Record Revenue</span>
            </button>
          )}
        </div>
      </div>

      {/* Expenses Table */}
      <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden shadow-xs">
        <div className="px-5 py-3 bg-[#F8FAF7] border-b border-[#E0E5E0] text-xs font-extrabold uppercase tracking-wider text-[#1E242C]">
          Society Expenses Ledger ({expenses.length})
        </div>
        {loading ? (
          <div className="p-8 text-center text-xs text-[#6A7785]">Loading expenses...</div>
        ) : expenses.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6A7785]">No expenses recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#1E242C]">
              <thead className="bg-[#F8FAF7] text-[#6A7785] uppercase text-[11px] border-b border-[#E0E5E0]">
                <tr>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Period</th>
                  <th className="py-2.5 px-4">Amount</th>
                  {canManageExpenses && <th className="py-2.5 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E5E0]">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#F8FAF7]">
                    <td className="py-2.5 px-4 font-bold">
                      <span>{exp.category}</span>
                      {exp.isRecurring && (
                        <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <Repeat className="h-2.5 w-2.5" /> Monthly
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[#6A7785]">{exp.description || '—'}</td>
                    <td className="py-2.5 px-4 font-mono">{exp.month}/{exp.year}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-rose-700">
                      ₹{parseFloat(exp.amount).toLocaleString('en-IN')}
                    </td>
                    {canManageExpenses && (
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openExpenseModal(exp)}
                            className="p-1.5 rounded-lg bg-[#E4E9E0] hover:bg-[#CBD4C7] text-[#1E242C]"
                            title="Edit expense"
                          >
                            <Edit2 className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200"
                            title="Delete expense"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Incomes Table */}
      <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden shadow-xs">
        <div className="px-5 py-3 bg-[#F8FAF7] border-b border-[#E0E5E0] text-xs font-extrabold uppercase tracking-wider text-[#1E242C]">
          Other Society Revenue / Income ({incomes.length})
        </div>
        {incomes.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6A7785]">
            No other revenue recorded (shop rent, terrace rent, hall bookings, etc.).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#1E242C]">
              <thead className="bg-[#F8FAF7] text-[#6A7785] uppercase text-[11px] border-b border-[#E0E5E0]">
                <tr>
                  <th className="py-2.5 px-4">Title</th>
                  <th className="py-2.5 px-4">Category & Payer</th>
                  <th className="py-2.5 px-4">Period</th>
                  <th className="py-2.5 px-4">Amount</th>
                  {canManageExpenses && <th className="py-2.5 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E5E0]">
                {incomes.map((inc) => (
                  <tr key={inc.id} className="hover:bg-[#F8FAF7]">
                    <td className="py-2.5 px-4 font-bold">
                      <span>{inc.title}</span>
                      {inc.isRecurring && (
                        <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <Repeat className="h-2.5 w-2.5" /> Monthly
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[#6A7785]">
                      {inc.category} {inc.payerName ? `• ${inc.payerName}` : ''}
                    </td>
                    <td className="py-2.5 px-4 font-mono">{inc.month}/{inc.year}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-emerald-700">
                      ₹{parseFloat(inc.amount).toLocaleString('en-IN')}
                    </td>
                    {canManageExpenses && (
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteIncome(inc.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200"
                          title="Delete income"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add/Edit Expense */}
      {expenseModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C]">
                {expenseModal.editing ? 'Edit Society Expense' : 'Add Society Expense'}
              </h3>
              <button onClick={() => setExpenseModal({ open: false, editing: null })}>
                <X className="h-5 w-5 text-[#6A7785]" />
              </button>
            </div>
            <form onSubmit={handleSaveExpense} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Month *</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={expMonth}
                    onChange={(e) => setExpMonth(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Year *</label>
                  <input
                    type="number"
                    required
                    value={expYear}
                    onChange={(e) => setExpYear(parseInt(e.target.value, 10) || now.getFullYear())}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="e.g. Common area electricity & lift meter"
                  className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={expRecurring}
                  onChange={(e) => setExpRecurring(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <span>Repeat Monthly (Recurring Expense)</span>
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setExpenseModal({ open: false, editing: null })}
                  className="px-4 py-2 rounded-xl border border-[#E0E5E0] text-xs font-semibold text-[#6A7785]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#7B8C7E] text-white text-xs font-semibold"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Record Other Society Revenue */}
      {incomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C]">Record Other Society Revenue</h3>
              <button onClick={() => setIncomeModal(false)}>
                <X className="h-5 w-5 text-[#6A7785]" />
              </button>
            </div>
            <form onSubmit={handleCreateIncome} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Revenue Title *</label>
                <input
                  type="text"
                  required
                  value={incTitle}
                  onChange={(e) => setIncTitle(e.target.value)}
                  placeholder="e.g. Shop #2 Monthly Rent"
                  className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    value={incCategory}
                    onChange={(e) => setIncCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                  >
                    {INCOME_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={incAmount}
                    onChange={(e) => setIncAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Payer Name</label>
                  <input
                    type="text"
                    value={incPayer}
                    onChange={(e) => setIncPayer(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Payment Method</label>
                  <select
                    value={incMethod}
                    onChange={(e) => setIncMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Month *</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={incMonth}
                    onChange={(e) => setIncMonth(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Year *</label>
                  <input
                    type="number"
                    required
                    value={incYear}
                    onChange={(e) => setIncYear(parseInt(e.target.value, 10) || now.getFullYear())}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Notes</label>
                <input
                  type="text"
                  value={incNotes}
                  onChange={(e) => setIncNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={incRecurring}
                  onChange={(e) => setIncRecurring(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                <span>Repeat Monthly (Recurring Revenue)</span>
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setIncomeModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E0E5E0] text-xs font-semibold text-[#6A7785]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Record Revenue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── 4. Notices & Guideline Rules Tab ─────────────────────────────────────────

export const NoticesAndRulesTab: React.FC<OperationsCommonProps> = ({
  societyId,
  onNotifySuccess,
  onNotifyError,
}) => {
  const [notices, setNotices] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeType, setNoticeType] = useState('NOTICE');

  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleDesc, setRuleDesc] = useState('');

  const loadContent = async () => {
    setLoading(true);
    try {
      const [nRes, rRes] = await Promise.allSettled([
        api.get(`/societies/${societyId}/notices`),
        api.get(`/societies/${societyId}/rules`),
      ]);
      if (nRes.status === 'fulfilled' && nRes.value.data.success) {
        setNotices(nRes.value.data.notices || []);
      }
      if (rRes.status === 'fulfilled' && rRes.value.data.success) {
        setRules(rRes.value.data.rules || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, [societyId]);

  const handlePostNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post(`/societies/${societyId}/notices`, {
        title: noticeTitle,
        body: noticeBody,
        type: noticeType,
      });
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        setNoticeTitle('');
        setNoticeBody('');
        loadContent();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to post notice.');
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      const res = await api.delete(`/notices/${id}`);
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        loadContent();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to delete notice.');
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post(`/societies/${societyId}/rules`, {
        title: ruleTitle,
        description: ruleDesc,
        order: rules.length + 1,
      });
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        setRuleTitle('');
        setRuleDesc('');
        loadContent();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to add rule.');
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const res = await api.delete(`/rules/${id}`);
      if (res.data.success) {
        onNotifySuccess(res.data.message);
        loadContent();
      }
    } catch (err: any) {
      onNotifyError(err.response?.data?.message || 'Failed to delete rule.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Notices Board */}
      <div className="space-y-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E0E5E0] space-y-3">
          <h3 className="text-sm font-bold text-[#1E242C] flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#7B8C7E]" />
            <span>Post Society Notice / Alert</span>
          </h3>
          <form onSubmit={handlePostNotice} className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="Notice title..."
                className="col-span-2 px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
              />
              <select
                value={noticeType}
                onChange={(e) => setNoticeType(e.target.value)}
                className="px-2.5 py-2 border border-[#E0E5E0] rounded-xl text-xs"
              >
                <option value="NOTICE">Notice</option>
                <option value="ALERT">Urgent Alert</option>
                <option value="ANNOUNCEMENT">Maintenance</option>
                <option value="EVENT">Event</option>
              </select>
            </div>
            <textarea
              required
              rows={2}
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="Write full announcement details..."
              className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-bold"
            >
              Publish Notice
            </button>
          </form>
        </div>

        <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden">
          <div className="px-4 py-3 bg-[#F8FAF7] border-b border-[#E0E5E0] text-xs font-extrabold uppercase">
            Published Notices ({notices.length})
          </div>
          {loading ? (
            <div className="p-6 text-center text-xs text-[#6A7785]">Loading notices...</div>
          ) : notices.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6A7785]">No notices posted yet.</div>
          ) : (
            <div className="divide-y divide-[#E0E5E0]">
              {notices.map((n) => (
                <div key={n.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E4E9E0] text-[#566358]">
                      {n.type}
                    </span>
                    <div className="text-xs font-bold text-[#1E242C] mt-1">{n.title}</div>
                    <p className="text-[11px] text-[#6A7785] mt-0.5">{n.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNotice(n.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 shrink-0"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Society Guideline Rules */}
      <div className="space-y-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E0E5E0] space-y-3">
          <h3 className="text-sm font-bold text-[#1E242C] flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#7B8C7E]" />
            <span>Add Building Guideline Rule</span>
          </h3>
          <form onSubmit={handleAddRule} className="space-y-2.5">
            <input
              type="text"
              required
              value={ruleTitle}
              onChange={(e) => setRuleTitle(e.target.value)}
              placeholder="Rule title (e.g. Visitor Parking Policy)"
              className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
            />
            <textarea
              required
              rows={2}
              value={ruleDesc}
              onChange={(e) => setRuleDesc(e.target.value)}
              placeholder="Rule description..."
              className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-bold"
            >
              Add Guideline Rule
            </button>
          </form>
        </div>

        <div className="rounded-2xl bg-white border border-[#E0E5E0] overflow-hidden">
          <div className="px-4 py-3 bg-[#F8FAF7] border-b border-[#E0E5E0] text-xs font-extrabold uppercase">
            Building Guideline Rules ({rules.length})
          </div>
          {loading ? (
            <div className="p-6 text-center text-xs text-[#6A7785]">Loading rules...</div>
          ) : rules.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6A7785]">No rules published yet.</div>
          ) : (
            <div className="divide-y divide-[#E0E5E0]">
              {rules.map((r) => (
                <div key={r.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#1E242C]">{r.title}</div>
                    <p className="text-[11px] text-[#6A7785] mt-0.5">{r.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(r.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 shrink-0"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
