import React, { useEffect, useState } from 'react';
import { AlertTriangle, Building2, Layers, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { Flat } from '../../types';

interface DeleteFlatModalProps {
  open: boolean;
  flat: Flat | null;
  onClose: () => void;
  onDeleted: (msg: string) => void;
  onError: (msg: string) => void;
}

export const DeleteFlatModal: React.FC<DeleteFlatModalProps> = ({
  open,
  flat,
  onClose,
  onDeleted,
  onError,
}) => {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open || !flat) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLocalError(null);
    try {
      const res = await api.delete(`/flats/${flat.id}`, {
        data: { reason: reason.trim() || `Deleted unit ${flat.wing}-${flat.flatNumber} via Super Admin` },
      });
      if (res.data.success) {
        setReason('');
        onDeleted(res.data.message);
        onClose();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to delete flat.';
      setLocalError(msg);
      onError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
          <h3 className="text-base font-bold text-rose-700 flex items-center gap-2">
            <Trash2 className="h-5 w-5" />
            <span>Delete Flat {flat.wing}-{flat.flatNumber}</span>
          </h3>
          <button onClick={onClose} className="text-[#6A7785] hover:text-[#1E242C]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
          <span>
            This permanently deletes <strong>Wing {flat.wing} • Unit {flat.flatNumber}</strong> along with its resident links and maintenance bills for this unit. This action is audit logged.
          </span>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          {localError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {localError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#1E242C] mb-1">
              Audit Reason (Optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Duplicate unit / merged flat / structural update"
              className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs"
            />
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
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Deleting...' : 'Confirm Delete Flat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DeleteWingModalProps {
  open: boolean;
  societyId: number;
  wingName: string;
  unitsCount: number;
  onClose: () => void;
  onDeleted: (msg: string) => void;
  onError: (msg: string) => void;
}

export const DeleteWingModal: React.FC<DeleteWingModalProps> = ({
  open,
  societyId,
  wingName,
  unitsCount,
  onClose,
  onDeleted,
  onError,
}) => {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!open || !wingName) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLocalError(null);
    try {
      const res = await api.delete(
        `/societies/${societyId}/wings/${encodeURIComponent(wingName)}`,
        { data: { reason: reason.trim() || `Deleted Wing ${wingName} via Super Admin` } }
      );
      if (res.data.success) {
        setReason('');
        onDeleted(res.data.message);
        onClose();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to delete wing.';
      setLocalError(msg);
      onError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
          <h3 className="text-base font-bold text-rose-700 flex items-center gap-2">
            <Trash2 className="h-5 w-5" />
            <span>Delete Entire Wing {wingName}</span>
          </h3>
          <button onClick={onClose} className="text-[#6A7785] hover:text-[#1E242C]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
          <span>
            This permanently deletes <strong>Wing {wingName}</strong> and all <strong>{unitsCount}</strong> unit(s) inside it, along with their linked resident mappings and bills.
          </span>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          {localError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {localError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#1E242C] mb-1">
              Audit Reason (Optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Incorrectly generated wing removed"
              className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-xs"
            />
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
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Deleting Wing...' : `Delete Wing ${wingName} (${unitsCount} Units)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface BuildingStructureModalProps {
  open: boolean;
  societyId: number;
  existingWings: string[];
  initialMode?: 'ADD_WING' | 'ADD_FLOOR' | 'RENAME_WING';
  initialWing?: string;
  defaultMaintenance?: number;
  onClose: () => void;
  onUpdated: (msg: string) => void;
  onError: (msg: string) => void;
}

export const BuildingStructureModal: React.FC<BuildingStructureModalProps> = ({
  open,
  societyId,
  existingWings,
  initialMode = 'ADD_WING',
  initialWing = '',
  defaultMaintenance,
  onClose,
  onUpdated,
  onError,
}) => {
  const [action, setAction] = useState<'ADD_WING' | 'ADD_FLOOR' | 'RENAME_WING'>(initialMode);
  const [wingName, setWingName] = useState(initialWing || '');
  const [oldWing, setOldWing] = useState(initialWing || existingWings[0] || '');
  const [newWing, setNewWing] = useState('');
  const [floorsCount, setFloorsCount] = useState<number>(3);
  const [floor, setFloor] = useState<number>(1);
  const [floorName, setFloorName] = useState('');
  const [flatsPerFloor, setFlatsPerFloor] = useState<number>(4);
  const [flatType, setFlatType] = useState('FLAT');
  const [numberingFormat, setNumberingFormat] = useState<'FLOOR_BASED' | 'SEQUENTIAL'>('FLOOR_BASED');
  const [maintenanceAmount, setMaintenanceAmount] = useState(
    defaultMaintenance !== undefined ? String(defaultMaintenance) : ''
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setAction(initialMode);
      setWingName(initialMode === 'ADD_FLOOR' ? (initialWing || existingWings[0] || 'A') : '');
      setOldWing(initialWing || existingWings[0] || '');
      setNewWing('');
    }
  }, [open, initialMode, initialWing]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload =
        action === 'RENAME_WING'
          ? { action, oldWing, newWing }
          : {
              action,
              wing: wingName,
              floorsCount,
              floor,
              floorName: floorName.trim() || undefined,
              flatsPerFloor,
              flatType,
              numberingFormat,
              maintenanceAmount: maintenanceAmount !== '' ? parseFloat(maintenanceAmount) : undefined,
            };

      const res = await api.post(`/societies/${societyId}/structure`, payload);
      if (res.data.success) {
        onUpdated(res.data.message);
        onClose();
      }
    } catch (err: any) {
      onError(err.response?.data?.message || 'Failed to update building structure.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
          <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#7B8C7E]" />
            <span>Update Building Flat Structure</span>
          </h3>
          <button onClick={onClose} className="text-[#6A7785] hover:text-[#1E242C]">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4F6F2] border border-[#E0E5E0]">
          {[
            { id: 'ADD_WING', label: 'Add Wing' },
            { id: 'ADD_FLOOR', label: 'Add Floor' },
            { id: 'RENAME_WING', label: 'Rename Wing' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAction(tab.id as any)}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                action === tab.id
                  ? 'bg-[#7B8C7E] text-white shadow-xs'
                  : 'text-[#6A7785] hover:text-[#1E242C]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {action === 'RENAME_WING' ? (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1">Existing Wing *</label>
                <select
                  value={oldWing}
                  onChange={(e) => setOldWing(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                >
                  {existingWings.map((w) => (
                    <option key={w} value={w}>Wing {w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">New Wing Name *</label>
                <input
                  type="text"
                  required
                  value={newWing}
                  onChange={(e) => setNewWing(e.target.value.toUpperCase())}
                  placeholder="e.g. D or Tower-2"
                  className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Wing Name *</label>
                  {action === 'ADD_FLOOR' && existingWings.length > 0 ? (
                    <select
                      value={wingName}
                      onChange={(e) => setWingName(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                    >
                      {existingWings.map((w) => (
                        <option key={w} value={w}>Wing {w}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={wingName}
                      onChange={(e) => setWingName(e.target.value.toUpperCase())}
                      placeholder="e.g. C"
                      className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {action === 'ADD_WING' ? 'Number of Floors *' : 'Target Floor Number *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={80}
                    required
                    value={action === 'ADD_WING' ? floorsCount : floor}
                    onChange={(e) =>
                      action === 'ADD_WING'
                        ? setFloorsCount(parseInt(e.target.value, 10) || 1)
                        : setFloor(parseInt(e.target.value, 10) || 1)
                    }
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              {action === 'ADD_FLOOR' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Floor Label (Optional)</label>
                  <input
                    type="text"
                    value={floorName}
                    onChange={(e) => setFloorName(e.target.value)}
                    placeholder={`e.g. Floor ${floor} or Terrace`}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Units Per Floor *</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    required
                    value={flatsPerFloor}
                    onChange={(e) => setFlatsPerFloor(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unit Type</label>
                  <select
                    value={flatType}
                    onChange={(e) => setFlatType(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                  >
                    <option value="FLAT">Residential Flat</option>
                    <option value="SHOP">Commercial Shop</option>
                    <option value="OFFICE">Commercial Office</option>
                    <option value="PENTHOUSE">Penthouse</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Numbering Format</label>
                  <select
                    value={numberingFormat}
                    onChange={(e) => setNumberingFormat(e.target.value as any)}
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs"
                  >
                    <option value="FLOOR_BASED">Floor-based (101, 201...)</option>
                    <option value="SEQUENTIAL">Sequential (1, 2, 3...)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Default Fee (₹)</label>
                  <input
                    type="number"
                    value={maintenanceAmount}
                    onChange={(e) => setMaintenanceAmount(e.target.value)}
                    placeholder="e.g. 2500"
                    className="w-full px-3 py-2 border border-[#E0E5E0] rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] text-[11px] text-[#566358] flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#7B8C7E] shrink-0" />
                <span>
                  Will generate <strong>{(action === 'ADD_WING' ? floorsCount : 1) * flatsPerFloor}</strong> new units in Wing <strong>{wingName || '...'}</strong>.
                </span>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#E0E5E0] text-xs font-semibold text-[#6A7785]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Updating...' : 'Apply Structure Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
