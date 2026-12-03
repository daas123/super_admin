import React, { useState, useMemo } from 'react';
import {
  Building2,
  Layers,
  Grid,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Store,
  Home,
  AlertCircle,
  Hash,
  DollarSign,
  Shield,
  Briefcase,
  Crown,
  Edit3,
  X,
  HelpCircle,
} from 'lucide-react';
import api from '../services/api';

interface BuildingOnboardingProps {
  onNavigate: (tab: string, societyId?: number) => void;
}

// Independent Wing Architecture Specification
export interface WingConfig {
  id: string;
  name: string; // 'A', 'B', 'Commercial Block'
  floors: number | ''; // e.g. 4, 6, 8
  flatsPerFloor: number | ''; // e.g. 2, 3, 5
  groundFloorIsShops: boolean; // if true, floor 1 is commercial shops
  shopFloorsCount: number; // e.g. 1 or 2 floors of shops
  defaultMaintenance: number | ''; // e.g. 3000
  shopMaintenance: number | ''; // e.g. 5000
}

// Single Flat Unit in the Blueprint
export interface BlueprintUnit {
  id: string;
  wing: string;
  floor: number;
  floorName?: string;
  flatNumber: string;
  type: 'FLAT' | 'SHOP' | 'OFFICE' | 'PENTHOUSE' | 'OTHER';
  maintenanceAmount: number; // 0 if exempt
  isMaintenanceExempt: boolean;
  maintenanceNotes?: string;
  maxAccounts: number;
}

export const BuildingOnboarding: React.FC<BuildingOnboardingProps> = ({ onNavigate }) => {
  const [currentStep, setCurrentStep] = useState<number>(1);

  // ─── STEP 1: Building Identity (All Blank) ──────────────────────────────────
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [buildingCode, setBuildingCode] = useState('');
  const [buildingDefaultMaintenance, setBuildingDefaultMaintenance] = useState<number | ''>('');

  // ─── STEP 2: Multi-Wing Architecture (Clean Initial Wing A) ─────────────────
  const [wingsList, setWingsList] = useState<WingConfig[]>([
    {
      id: 'wing-1',
      name: 'A',
      floors: '',
      flatsPerFloor: '',
      groundFloorIsShops: false,
      shopFloorsCount: 1,
      defaultMaintenance: '',
      shopMaintenance: '',
    },
  ]);

  // ─── STEP 3: Blueprint Grid Data & Active Wing Tab ──────────────────────────
  const [blueprintUnits, setBlueprintUnits] = useState<BlueprintUnit[]>([]);
  const [selectedBlueprintWing, setSelectedBlueprintWing] = useState<string>('A');

  // Editing single flat unit modal / popover
  const [editingUnit, setEditingUnit] = useState<BlueprintUnit | null>(null);

  // Floor Rename Modal state
  const [floorRenameModal, setFloorRenameModal] = useState<{
    open: boolean;
    wing: string;
    floor: number;
    currentName: string;
  }>({ open: false, wing: '', floor: 1, currentName: '' });
  const [newFloorNameInput, setNewFloorNameInput] = useState('');

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<any | null>(null);

  // ─── WING CONFIGURATION HELPERS ──────────────────────────────────────────
  const addWing = () => {
    const nextLetter = String.fromCharCode(65 + wingsList.length);
    const newWing: WingConfig = {
      id: `wing-${Date.now()}`,
      name: nextLetter,
      floors: '',
      flatsPerFloor: '',
      groundFloorIsShops: false,
      shopFloorsCount: 1,
      defaultMaintenance: buildingDefaultMaintenance !== '' ? buildingDefaultMaintenance : '',
      shopMaintenance: '',
    };
    setWingsList([...wingsList, newWing]);
  };

  const removeWing = (id: string) => {
    if (wingsList.length <= 1) return;
    setWingsList(wingsList.filter((w) => w.id !== id));
  };

  const updateWing = (id: string, field: keyof WingConfig, value: any) => {
    setWingsList((prev) =>
      prev.map((w) => (w.id === id ? { ...w, [field]: value } : w))
    );
  };

  // ─── GENERATE BLUEPRINT (Step 2 -> Step 3) ──────────────────────────────
  const generateArchitecturalBlueprint = () => {
    // 1. Validation: Verify that every wing has valid floors and flatsPerFloor
    for (const w of wingsList) {
      if (!w.floors || Number(w.floors) <= 0) {
        setErrorMessage(`Please enter the number of floors for Wing ${w.name}.`);
        return;
      }
      if (!w.flatsPerFloor || Number(w.flatsPerFloor) <= 0) {
        setErrorMessage(`Please enter flats per floor for Wing ${w.name}.`);
        return;
      }
    }

    setErrorMessage(null);
    const generated: BlueprintUnit[] = [];
    const bMaint = typeof buildingDefaultMaintenance === 'number' ? buildingDefaultMaintenance : 0;

    wingsList.forEach((wing) => {
      const wingName = wing.name.trim().toUpperCase() || 'A';
      const floorsCount = Math.max(1, Number(wing.floors) || 1);
      const unitsCount = Math.max(1, Number(wing.flatsPerFloor) || 1);
      const shopFloors = wing.groundFloorIsShops ? Math.max(1, Number(wing.shopFloorsCount) || 1) : 0;

      for (let floor = 1; floor <= floorsCount; floor++) {
        const isShopFloor = floor <= shopFloors;

        for (let u = 1; u <= unitsCount; u++) {
          const unitPad = u < 10 ? `0${u}` : `${u}`;
          let unitNumber: string;
          let unitType: 'FLAT' | 'SHOP' | 'PENTHOUSE' | 'OFFICE' = 'FLAT';
          let maint = (typeof wing.defaultMaintenance === 'number' && wing.defaultMaintenance > 0)
            ? wing.defaultMaintenance
            : bMaint;

          if (isShopFloor) {
            // Commercial shop numbering e.g. G-01, G-02 or S1-01, S2-01
            unitNumber = shopFloors === 1 ? `G-${unitPad}` : `S${floor}-${unitPad}`;
            unitType = 'SHOP';
            maint = (typeof wing.shopMaintenance === 'number' && wing.shopMaintenance > 0)
              ? wing.shopMaintenance
              : (maint > 0 ? maint : 0);
          } else if (floor === floorsCount && floorsCount >= 7) {
            // Top floor of tall buildings defaults to PENTHOUSE
            unitNumber = `${floor}${unitPad}`;
            unitType = 'PENTHOUSE';
            maint = maint > 0 ? Math.round(maint * 1.5) : 0;
          } else {
            // Standard residential flat: 101, 102... 201, 202...
            unitNumber = `${floor}${unitPad}`;
          }

          const defaultFloorName = isShopFloor
            ? (shopFloors === 1 ? 'Ground Floor (Shops)' : `Commercial Floor ${floor}`)
            : (floor === floorsCount && floorsCount >= 7 ? 'Penthouse Level' : `Floor ${floor}`);

          generated.push({
            id: `${wingName}-${floor}-${unitNumber}`,
            wing: wingName,
            floor,
            floorName: defaultFloorName,
            flatNumber: unitNumber,
            type: unitType,
            maintenanceAmount: maint,
            isMaintenanceExempt: false,
            maintenanceNotes: isShopFloor ? 'Commercial rate' : undefined,
            maxAccounts: 5,
          });
        }
      }
    });

    setBlueprintUnits(generated);
    if (wingsList.length > 0) {
      setSelectedBlueprintWing(wingsList[0].name.trim().toUpperCase());
    }
    setCurrentStep(3);
  };

  // ─── BLUEPRINT INTERACTIVE ACTIONS ──────────────────────────────────────
  // 1. Delete a specific flat on a floor (e.g. flat doesn't exist)
  const removeUnit = (unitId: string) => {
    setBlueprintUnits((prev) => prev.filter((u) => u.id !== unitId));
  };

  // 2. Add an extra unit to a specific floor
  const addUnitToFloor = (wing: string, floor: number) => {
    const existing = blueprintUnits.filter((u) => u.wing === wing && u.floor === floor);
    const nextIdx = existing.length + 1;
    const unitPad = nextIdx < 10 ? `0${nextIdx}` : `${nextIdx}`;
    const unitNumber = floor === 1 && existing.some((u) => u.type === 'SHOP') ? `G-${unitPad}` : `${floor}${unitPad}`;
    const floorLabel = existing[0]?.floorName || `Floor ${floor}`;
    const bMaint = typeof buildingDefaultMaintenance === 'number' ? buildingDefaultMaintenance : 0;

    const newUnit: BlueprintUnit = {
      id: `${wing}-${floor}-${unitNumber}-${Date.now()}`,
      wing,
      floor,
      floorName: floorLabel,
      flatNumber: unitNumber,
      type: existing.length > 0 ? existing[0].type : 'FLAT',
      maintenanceAmount: existing.length > 0 ? existing[0].maintenanceAmount : bMaint,
      isMaintenanceExempt: false,
      maxAccounts: 5,
    };
    setBlueprintUnits((prev) => [...prev, newUnit]);
  };

  // 3. Floor-level bulk action: Convert all units on this floor to SHOP
  const setFloorToShops = (wing: string, floor: number) => {
    setBlueprintUnits((prev) =>
      prev.map((u) => {
        if (u.wing === wing && u.floor === floor) {
          return {
            ...u,
            type: 'SHOP',
            flatNumber: u.flatNumber.startsWith('G-') || u.flatNumber.startsWith('S') ? u.flatNumber : `S-${u.flatNumber}`,
            maintenanceAmount: u.maintenanceAmount > 0 ? u.maintenanceAmount : 0,
            maintenanceNotes: 'Commercial Shop',
          };
        }
        return u;
      })
    );
  };

  // 4. Floor-level bulk action: Set custom maintenance fee for entire floor
  const setFloorMaintenanceFee = (wing: string, floor: number) => {
    const currentMaint = blueprintUnits.find((u) => u.wing === wing && u.floor === floor)?.maintenanceAmount || 0;
    const input = prompt(`Enter monthly maintenance amount (₹) for ALL units on Floor ${floor}:`, String(currentMaint));
    if (!input || isNaN(Number(input))) return;
    const amount = parseFloat(input);

    setBlueprintUnits((prev) =>
      prev.map((u) => {
        if (u.wing === wing && u.floor === floor) {
          return { ...u, maintenanceAmount: amount, isMaintenanceExempt: false };
        }
        return u;
      })
    );
  };

  // 5. Floor-level bulk action: Mark entire floor Exempt (e.g. 8th floor penthouses or builder floor)
  const setFloorExempt = (wing: string, floor: number) => {
    const note = prompt(`Enter reason for exempting Floor ${floor} (Maintenance = ₹0):`, 'Builder Floor / Special Exemption');
    if (note === null) return;

    setBlueprintUnits((prev) =>
      prev.map((u) => {
        if (u.wing === wing && u.floor === floor) {
          return { ...u, isMaintenanceExempt: true, maintenanceAmount: 0, maintenanceNotes: note || 'Exempted' };
        }
        return u;
      })
    );
  };

  // 6. Floor-level bulk action: Rename Floor Modal Trigger
  const openFloorRenameModal = (wing: string, floor: number, currentName: string) => {
    setFloorRenameModal({ open: true, wing, floor, currentName });
    setNewFloorNameInput(currentName);
  };

  const handleSaveFloorName = (customName?: string) => {
    const finalName = (customName !== undefined ? customName : newFloorNameInput).trim();
    if (!finalName) return;

    setBlueprintUnits((prev) =>
      prev.map((u) => {
        if (u.wing === floorRenameModal.wing && u.floor === floorRenameModal.floor) {
          return { ...u, floorName: finalName };
        }
        return u;
      })
    );
    setFloorRenameModal({ open: false, wing: '', floor: 1, currentName: '' });
  };

  // 7. Save changes from unit edit modal
  const saveEditedUnit = (updated: BlueprintUnit) => {
    setBlueprintUnits((prev) =>
      prev.map((u) => (u.id === updated.id ? updated : u))
    );
    setEditingUnit(null);
  };

  // ─── FINAL SUBMISSION ──────────────────────────────────────────────────
  const handleOnboardSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload = {
        name,
        address,
        city,
        pincode,
        adminCode,
        buildingCode: buildingCode || undefined,
        defaultMaintenanceAmount: typeof buildingDefaultMaintenance === 'number' ? buildingDefaultMaintenance : 0,
        wings: Array.from(new Set(blueprintUnits.map((u) => u.wing))),
        customFlats: blueprintUnits.map((u) => ({
          wing: u.wing,
          flatNumber: u.flatNumber,
          floor: u.floor,
          floorName: u.floorName || `Floor ${u.floor}`,
          type: u.type,
          maintenanceAmount: u.isMaintenanceExempt ? 0 : u.maintenanceAmount,
          isMaintenanceExempt: u.isMaintenanceExempt,
          maintenanceNotes: u.maintenanceNotes || null,
          maxAccounts: u.maxAccounts || 5,
        })),
        wingsConfig: wingsList.map((w) => ({
          name: w.name,
          floors: Number(w.floors) || 1,
          flatsPerFloor: Number(w.flatsPerFloor) || 1,
          groundFloorIsShops: w.groundFloorIsShops,
          shopFloorsCount: w.shopFloorsCount,
          defaultMaintenance: Number(w.defaultMaintenance) || 0,
          shopMaintenance: Number(w.shopMaintenance) || 0,
        })),
      };

      const res = await api.post('/societies/onboard', payload);
      if (res.data.success) {
        setSuccessResult(res.data);
        setCurrentStep(4);
      } else {
        setErrorMessage(res.data.message || 'Onboarding failed.');
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || 'Failed to onboard society. Please check your inputs.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── BLUEPRINT METRICS & GROUPINGS ──────────────────────────────────────
  const currentWingFlatsByFloor = useMemo(() => {
    const wingUnits = blueprintUnits.filter((u) => u.wing === selectedBlueprintWing);
    const floorsMap = new Map<number, BlueprintUnit[]>();

    wingUnits.forEach((unit) => {
      if (!floorsMap.has(unit.floor)) {
        floorsMap.set(unit.floor, []);
      }
      floorsMap.get(unit.floor)!.push(unit);
    });

    // Sort floors descending (top floor -> ground floor)
    return Array.from(floorsMap.entries()).sort((a, b) => b[0] - a[0]);
  }, [blueprintUnits, selectedBlueprintWing]);

  const blueprintStats = useMemo(() => {
    let totalUnits = blueprintUnits.length;
    let shopCount = 0;
    let exemptCount = 0;
    let residentialCount = 0;
    let totalMonthlyProjected = 0;

    blueprintUnits.forEach((u) => {
      if (u.type === 'SHOP') shopCount++;
      else residentialCount++;

      if (u.isMaintenanceExempt) exemptCount++;
      else totalMonthlyProjected += Number(u.maintenanceAmount || 0);
    });

    return { totalUnits, shopCount, exemptCount, residentialCount, totalMonthlyProjected };
  }, [blueprintUnits]);

  return (
    <div className="space-y-6">
      {/* ─── Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => onNavigate('buildings')}
            className="flex items-center gap-1.5 text-xs text-[#6A7785] hover:text-[#1E242C] transition-colors mb-2 font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Managed Buildings</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E242C] flex items-center gap-2.5">
            <Building2 className="h-6 w-6 text-[#7B8C7E]" />
            <span>Onboard New Building / Society</span>
          </h1>
          <p className="text-sm text-[#6A7785] mt-0.5">
            Architectural Multi-Wing Builder with independent floor layouts & custom maintenance fees.
          </p>
        </div>
      </div>

      {/* ─── Stepper Progress Bar (MaintainX Theme) ─────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { num: 1, title: 'Society Identity', desc: 'Name, location & passcode' },
          { num: 2, title: 'Multi-Wing Specs', desc: 'Floors & wings architecture' },
          { num: 3, title: 'Architectural Blueprint', desc: 'Interactive floor grid' },
          { num: 4, title: 'Provision & Live', desc: 'Atomic DB execution' },
        ].map((s) => {
          const isDone = currentStep > s.num;
          const isCurrent = currentStep === s.num;
          return (
            <div
              key={s.num}
              className={`p-3.5 rounded-2xl border transition-all ${
                isCurrent
                  ? 'bg-[#E4E9E0] border-[#7B8C7E] shadow-sm'
                  : isDone
                  ? 'bg-white border-[#E0E5E0] text-[#1E242C]'
                  : 'bg-white/60 border-[#E0E5E0] text-[#A0AAB2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`h-7 w-7 rounded-xl flex items-center justify-center text-xs font-bold ${
                    isDone
                      ? 'bg-[#7B8C7E] text-white'
                      : isCurrent
                      ? 'bg-[#7B8C7E] text-white shadow-md shadow-[#7B8C7E]/30'
                      : 'bg-[#EDF0E6] text-[#6A7785]'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="h-4 w-4" /> : s.num}
                </div>
                <span className={`text-xs font-bold ${isCurrent || isDone ? 'text-[#1E242C]' : 'text-[#A0AAB2]'}`}>
                  {s.title}
                </span>
              </div>
              <p className="text-[11px] text-[#6A7785] mt-1.5 hidden sm:block">{s.desc}</p>
            </div>
          );
        })}
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-[#FBEFEF] border border-[#E65C5C]/30 text-[#E65C5C] text-xs flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0 text-[#E65C5C]" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          STEP 1: BUILDING IDENTITY & BASE FEES
         ═══════════════════════════════════════════════════════════════════════ */}
      {currentStep === 1 && (
        <div className="p-7 rounded-2xl bg-white border border-[#E0E5E0] shadow-sm space-y-6">
          <div className="border-b border-[#E0E5E0] pb-4">
            <h2 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#7B8C7E]" />
              <span>Step 1: Society Identity & Passcode</span>
            </h2>
            <p className="text-xs text-[#6A7785] mt-1">
              Provide society name, location, admin passcode, and optional base maintenance rate.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Society / Building Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Palm Residency"
                className="w-full px-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Admin Onboarding Passcode (8 chars) *
              </label>
              <input
                type="text"
                required
                maxLength={8}
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value.toUpperCase())}
                placeholder="e.g. ADM77889"
                className="w-full px-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] font-mono placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Street Address *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Plot 102, Sector 18, Kharghar"
                className="w-full px-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Navi Mumbai"
                className="w-full px-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Pincode *
              </label>
              <input
                type="text"
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 410210"
                className="w-full px-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Standard Base Maintenance (₹/month)
              </label>
              <input
                type="number"
                value={buildingDefaultMaintenance}
                onChange={(e) => setBuildingDefaultMaintenance(e.target.value === '' ? '' : parseFloat(e.target.value))}
                placeholder="e.g. 2500 (Optional)"
                className="w-full px-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] font-mono placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E]"
              />
              <p className="text-[11px] text-[#6A7785] mt-1">
                Optional default fallback rate; can also be configured per wing or floor.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E242C] uppercase tracking-wider mb-1.5">
                Building Short Code (Optional, max 6 chars)
              </label>
              <input
                type="text"
                maxLength={6}
                value={buildingCode}
                onChange={(e) => setBuildingCode(e.target.value.toUpperCase())}
                placeholder="e.g. PR01 (Leave empty to auto-generate)"
                className="w-full px-4 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] font-mono placeholder-[#A0AAB2] focus:outline-none focus:border-[#7B8C7E] focus:ring-1 focus:ring-[#7B8C7E]"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end border-t border-[#E0E5E0]">
            <button
              onClick={() => {
                if (!name || !address || !city || !pincode || !adminCode) {
                  setErrorMessage('Please fill in all required fields before proceeding.');
                  return;
                }
                setErrorMessage(null);
                setCurrentStep(2);
              }}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-sm font-semibold transition-all shadow-md shadow-[#7B8C7E]/25"
            >
              <span>Continue to Multi-Wing Architecture</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          STEP 2: MULTI-WING INDEPENDENT SPECIFICATIONS
         ═══════════════════════════════════════════════════════════════════════ */}
      {currentStep === 2 && (
        <div className="p-7 rounded-2xl bg-white border border-[#E0E5E0] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E0E5E0] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#7B8C7E]" />
                <span>Step 2: Multi-Wing Architecture Specifications</span>
              </h2>
              <p className="text-xs text-[#6A7785] mt-1">
                Configure each wing independently with its own floors, flats count, commercial shops, and maintenance rates.
              </p>
            </div>

            <button
              onClick={addWing}
              className="px-3.5 py-2 rounded-xl bg-[#E4E9E0] hover:bg-[#CBD4C7] text-[#1E242C] border border-[#CBD4C7] text-xs font-semibold flex items-center gap-1.5 transition-colors self-start sm:self-auto"
            >
              <Plus className="h-4 w-4 text-[#7B8C7E]" />
              <span>Add Another Wing</span>
            </button>
          </div>

          {/* Wings Cards List */}
          <div className="space-y-4">
            {wingsList.map((wing, index) => (
              <div
                key={wing.id}
                className="p-5 rounded-2xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-4 relative"
              >
                <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
                  <div className="flex items-center gap-3">
                    <span className="h-7 w-7 rounded-xl bg-[#7B8C7E] text-white flex items-center justify-center font-extrabold text-sm shadow-xs">
                      {index + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase font-bold text-[#6A7785]">Wing Name:</span>
                      <input
                        type="text"
                        value={wing.name}
                        onChange={(e) => updateWing(wing.id, 'name', e.target.value.toUpperCase())}
                        placeholder="A"
                        className="w-20 px-2.5 py-1 bg-white border border-[#E0E5E0] rounded-lg text-sm text-[#1E242C] font-mono font-bold focus:outline-none focus:border-[#7B8C7E]"
                      />
                    </div>
                  </div>

                  {wingsList.length > 1 && (
                    <button
                      onClick={() => removeWing(wing.id)}
                      className="text-rose-500 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Remove Wing"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Floors in this wing */}
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6A7785] uppercase mb-1">
                      Floors in this Wing *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={80}
                      required
                      value={wing.floors}
                      onChange={(e) => updateWing(wing.id, 'floors', e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                      placeholder="e.g. 4"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    />
                    <span className="text-[10px] text-[#A0AAB2]">Total levels in this wing</span>
                  </div>

                  {/* Flats per floor */}
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6A7785] uppercase mb-1">
                      Flats per Floor *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      required
                      value={wing.flatsPerFloor}
                      onChange={(e) => updateWing(wing.id, 'flatsPerFloor', e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                      placeholder="e.g. 2"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                    />
                    <span className="text-[10px] text-[#A0AAB2]">Units per floor strip</span>
                  </div>

                  {/* Wing Maintenance Fee */}
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6A7785] uppercase mb-1">
                      Wing Maintenance (₹/mo)
                    </label>
                    <input
                      type="number"
                      value={wing.defaultMaintenance}
                      onChange={(e) => updateWing(wing.id, 'defaultMaintenance', e.target.value === '' ? '' : parseFloat(e.target.value))}
                      placeholder="e.g. 2500"
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-sm text-[#1E242C] font-mono focus:outline-none focus:border-[#7B8C7E]"
                    />
                    <span className="text-[10px] text-[#A0AAB2]">Standard fee for this wing</span>
                  </div>

                  {/* Commercial Shops Toggle */}
                  <div className="flex flex-col justify-center">
                    <label className="flex items-center gap-2 cursor-pointer pt-2">
                      <input
                        type="checkbox"
                        checked={wing.groundFloorIsShops}
                        onChange={(e) => updateWing(wing.id, 'groundFloorIsShops', e.target.checked)}
                        className="h-4 w-4 rounded border-[#CBD4C7] text-[#7B8C7E] focus:ring-0"
                      />
                      <span className="text-xs font-semibold text-[#1E242C]">
                        Has Commercial Shops
                      </span>
                    </label>
                    <span className="text-[10px] text-[#A0AAB2] mt-1">Ground/lower floors are shops</span>
                  </div>
                </div>

                {/* If Commercial shops are enabled in this wing */}
                {wing.groundFloorIsShops && (
                  <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#F0B429]/40 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-800 uppercase mb-1">
                        How many floors are Commercial Shops? (e.g. 1 or 2 male shops)
                      </label>
                      <select
                        value={wing.shopFloorsCount}
                        onChange={(e) => updateWing(wing.id, 'shopFloorsCount', parseInt(e.target.value, 10))}
                        className="w-full px-3 py-2 bg-white border border-[#F0B429]/50 rounded-lg text-xs text-[#1E242C] focus:outline-none focus:border-amber-500"
                      >
                        <option value={1}>1 Floor (Ground Floor is Shops)</option>
                        <option value={2}>2 Floors (Ground + 1st Floor are Commercial Shops)</option>
                        <option value={3}>3 Floors (Ground + 1st + 2nd Commercial Plaza)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-amber-800 uppercase mb-1">
                        Commercial Shop Maintenance Fee (₹/month)
                      </label>
                      <input
                        type="number"
                        value={wing.shopMaintenance}
                        onChange={(e) => updateWing(wing.id, 'shopMaintenance', e.target.value === '' ? '' : parseFloat(e.target.value))}
                        placeholder="e.g. 4500"
                        className="w-full px-3 py-2 bg-white border border-[#F0B429]/50 rounded-lg text-xs text-[#1E242C] font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-[#E0E5E0]">
            <button
              onClick={() => setCurrentStep(1)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F4F6F2] text-[#6A7785] text-sm font-semibold border border-[#E0E5E0] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <button
              onClick={generateArchitecturalBlueprint}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-sm font-semibold transition-all shadow-md shadow-[#7B8C7E]/25"
            >
              <span>Build Architectural Blueprint Studio</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          STEP 3: INTERACTIVE ARCHITECTURAL BLUEPRINT STUDIO
         ═══════════════════════════════════════════════════════════════════════ */}
      {currentStep === 3 && (
        <div className="space-y-6">
          {/* Top Architectural Live Metrics Projection Bar */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-5 rounded-2xl bg-white border border-[#E0E5E0] shadow-sm">
            <div className="border-r border-[#E0E5E0] pr-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6A7785]">Total Units</span>
              <div className="text-2xl font-extrabold text-[#1E242C] mt-0.5">{blueprintStats.totalUnits} Units</div>
            </div>

            <div className="border-r border-[#E0E5E0] pr-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-600">Residential Flats</span>
              <div className="text-2xl font-extrabold text-sky-700 mt-0.5">{blueprintStats.residentialCount}</div>
            </div>

            <div className="border-r border-[#E0E5E0] pr-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">Commercial Shops</span>
              <div className="text-2xl font-extrabold text-amber-700 mt-0.5">{blueprintStats.shopCount}</div>
            </div>

            <div className="border-r border-[#E0E5E0] pr-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-600">Exempt Units (₹0)</span>
              <div className="text-2xl font-extrabold text-rose-700 mt-0.5">{blueprintStats.exemptCount}</div>
            </div>

            <div className="col-span-2 md:col-span-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600">Monthly Projection</span>
              <div className="text-xl font-extrabold text-emerald-700 mt-0.5 truncate">
                ₹{blueprintStats.totalMonthlyProjected.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Main Blueprint Studio Card */}
          <div className="p-7 rounded-2xl bg-white border border-[#E0E5E0] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E0E5E0] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                  <Grid className="h-5 w-5 text-[#7B8C7E]" />
                  <span>Interactive Floor-by-Floor Architectural Blueprint</span>
                </h2>
                <p className="text-xs text-[#6A7785] mt-1">
                  Click any unit to adjust maintenance amount or toggle exemption. Rename floors, remove missing units, or add shops.
                </p>
              </div>

              {/* Wing Selector Tabs */}
              <div className="flex items-center gap-2">
                {Array.from(new Set(blueprintUnits.map((u) => u.wing))).map((wing) => {
                  const wingUnitsCount = blueprintUnits.filter((u) => u.wing === wing).length;
                  const isActive = selectedBlueprintWing === wing;
                  return (
                    <button
                      key={wing}
                      onClick={() => setSelectedBlueprintWing(wing)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        isActive
                          ? 'bg-[#7B8C7E] text-white shadow-md shadow-[#7B8C7E]/25'
                          : 'bg-[#F4F6F2] text-[#6A7785] hover:text-[#1E242C] hover:bg-[#E4E9E0]'
                      }`}
                    >
                      <span>Wing {wing}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-black/20 text-white' : 'bg-[#E0E5E0] text-[#6A7785]'}`}>
                        {wingUnitsCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vertical Floor Strips (Top Floor -> Ground Floor) */}
            <div className="space-y-4 max-h-[560px] overflow-y-auto pr-2">
              {currentWingFlatsByFloor.length === 0 ? (
                <div className="py-12 text-center text-[#6A7785] text-sm">
                  No units generated in Wing {selectedBlueprintWing}.
                </div>
              ) : (
                currentWingFlatsByFloor.map(([floor, units]) => {
                  const isGroundOrShopFloor = units.some((u) => u.type === 'SHOP');

                  return (
                    <div
                      key={floor}
                      className={`p-4 rounded-2xl border transition-all ${
                        isGroundOrShopFloor
                          ? 'bg-[#FFFBEB] border-[#F0B429]/40'
                          : 'bg-[#F8FAF7] border-[#E0E5E0]'
                      }`}
                    >
                      {/* Floor Header & Quick Bulk Actions */}
                      {(() => {
                        const currentFloorName =
                          units[0]?.floorName ||
                          (isGroundOrShopFloor ? 'Ground Floor (Shops)' : `Floor ${floor}`);

                        return (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E0E5E0] pb-3 mb-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase flex items-center gap-1.5 ${
                                  isGroundOrShopFloor
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                    : 'bg-[#E4E9E0] text-[#1E242C] border border-[#CBD4C7]'
                                }`}
                              >
                                <span>{currentFloorName}</span>
                                {currentFloorName !== `Floor ${floor}` && (
                                  <span className="text-[10px] font-mono opacity-70 font-normal">
                                    (Lvl {floor})
                                  </span>
                                )}
                              </span>

                              <button
                                type="button"
                                onClick={() => openFloorRenameModal(selectedBlueprintWing, floor, currentFloorName)}
                                className="p-1 rounded-md text-[#6A7785] hover:text-[#1E242C] hover:bg-white transition-colors"
                                title="Rename floor label"
                              >
                                <Edit3 className="h-3.5 w-3.5 text-[#7B8C7E]" />
                              </button>

                              <span className="text-xs text-[#6A7785] font-mono font-medium">
                                {units.length} Units
                              </span>
                            </div>

                            {/* Floor-Level Actions */}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openFloorRenameModal(selectedBlueprintWing, floor, currentFloorName)}
                                className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#F4F6F2] text-[#1E242C] border border-[#E0E5E0] text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-xs"
                                title="Edit display name for this entire floor"
                              >
                                <Edit3 className="h-3 w-3 text-[#7B8C7E]" />
                                <span>Rename Floor</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => addUnitToFloor(selectedBlueprintWing, floor)}
                                className="px-2.5 py-1 rounded-lg bg-[#E4E9E0] hover:bg-[#CBD4C7] text-[#1E242C] border border-[#CBD4C7] text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                title="Add missing flat to this floor"
                              >
                                <Plus className="h-3 w-3 text-[#7B8C7E]" />
                                <span>Add Unit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setFloorMaintenanceFee(selectedBlueprintWing, floor)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                title="Set custom fee for all units on this floor"
                              >
                                <DollarSign className="h-3 w-3 text-emerald-600" />
                                <span>Set Floor Fee</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setFloorToShops(selectedBlueprintWing, floor)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                title="Convert entire floor to Commercial Shops"
                              >
                                <Store className="h-3 w-3 text-amber-600" />
                                <span>Mark Shops</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setFloorExempt(selectedBlueprintWing, floor)}
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                title="Exempt entire floor (Maintenance = ₹0)"
                              >
                                <Shield className="h-3 w-3 text-rose-600" />
                                <span>Exempt Floor</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Units Tiles Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {units.map((unit) => {
                          const isShop = unit.type === 'SHOP';
                          const isPenthouse = unit.type === 'PENTHOUSE';
                          const isExempt = unit.isMaintenanceExempt;

                          return (
                            <div
                              key={unit.id}
                              onClick={() => setEditingUnit({ ...unit })}
                              className={`group relative p-3 rounded-xl border transition-all cursor-pointer hover:scale-[1.02] shadow-xs ${
                                isExempt
                                  ? 'bg-[#FDF2F2] border-rose-300 text-rose-900'
                                  : isShop
                                  ? 'bg-[#FFFBEB] border-amber-300 text-amber-900'
                                  : isPenthouse
                                  ? 'bg-purple-50 border-purple-200 text-purple-900'
                                  : 'bg-white border-[#E0E5E0] hover:border-[#7B8C7E] text-[#1E242C]'
                              }`}
                              title="Click to edit unit details & maintenance fee"
                            >
                              <div className="flex items-center justify-between mb-1.5">
                                <div className="flex items-center gap-1.5">
                                  {isShop ? (
                                    <Store className="h-3.5 w-3.5 text-amber-600" />
                                  ) : isPenthouse ? (
                                    <Crown className="h-3.5 w-3.5 text-purple-600" />
                                  ) : (
                                    <Home className="h-3.5 w-3.5 text-[#7B8C7E]" />
                                  )}
                                  <span className="font-mono font-extrabold text-sm text-[#1E242C]">
                                    {unit.flatNumber}
                                  </span>
                                </div>

                                {/* Delete button */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeUnit(unit.id);
                                  }}
                                  className="opacity-0 group-hover:opacity-100 p-1 text-[#6A7785] hover:text-rose-600 rounded transition-opacity"
                                  title="Remove this flat"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-mono font-semibold">
                                  {isExempt ? (
                                    <span className="text-rose-600 font-bold">₹0 (EXEMPT)</span>
                                  ) : unit.maintenanceAmount > 0 ? (
                                    <span className="text-[#1E242C]">₹{unit.maintenanceAmount}/mo</span>
                                  ) : (
                                    <span className="text-[#6A7785]">Standard</span>
                                  )}
                                </span>
                                <span className="text-[10px] text-[#6A7785] uppercase">
                                  {unit.type}
                                </span>
                              </div>

                              {unit.maintenanceNotes && (
                                <p className="text-[10px] text-[#6A7785] truncate mt-1 italic">
                                  {unit.maintenanceNotes}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Step 3 Footer Actions */}
            <div className="pt-4 flex items-center justify-between border-t border-[#E0E5E0]">
              <button
                onClick={() => setCurrentStep(2)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F4F6F2] text-[#6A7785] text-sm font-semibold border border-[#E0E5E0] transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Wing Specs</span>
              </button>

              <button
                onClick={handleOnboardSubmit}
                disabled={isSubmitting || blueprintUnits.length === 0}
                className="flex items-center gap-2 px-7 py-3 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] disabled:opacity-50 text-white text-sm font-bold shadow-md shadow-[#7B8C7E]/25 transition-all"
              >
                {isSubmitting ? (
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Provision Architectural Blueprint ({blueprintUnits.length} Units)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: EDIT INDIVIDUAL FLAT / UNIT DETAILS
         ═══════════════════════════════════════════════════════════════════════ */}
      {editingUnit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-[#7B8C7E]" />
                <span>Configure Unit: Wing {editingUnit.wing} - {editingUnit.flatNumber}</span>
              </h3>
              <button onClick={() => setEditingUnit(null)} className="text-[#6A7785] hover:text-[#1E242C]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[#6A7785] font-semibold mb-1">Unit Number</label>
                <input
                  type="text"
                  value={editingUnit.flatNumber}
                  onChange={(e) => setEditingUnit({ ...editingUnit, flatNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-[#1E242C] font-mono focus:outline-none focus:border-[#7B8C7E]"
                />
              </div>

              <div>
                <label className="block text-[#6A7785] font-semibold mb-1">Unit Type</label>
                <select
                  value={editingUnit.type}
                  onChange={(e: any) => setEditingUnit({ ...editingUnit, type: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                >
                  <option value="FLAT">Residential Flat</option>
                  <option value="SHOP">Commercial Shop</option>
                  <option value="PENTHOUSE">Penthouse / Terrace Suite</option>
                  <option value="OFFICE">Commercial Office</option>
                  <option value="OTHER">Other / Storage</option>
                </select>
              </div>

              <div>
                <label className="block text-[#6A7785] font-semibold mb-1">
                  Floor Name / Level Label
                </label>
                <input
                  type="text"
                  value={editingUnit.floorName || ''}
                  onChange={(e) => setEditingUnit({ ...editingUnit, floorName: e.target.value })}
                  placeholder={`e.g. Ground Floor, Mezzanine, Podium 1, Floor ${editingUnit.floor}`}
                  className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                />
                <p className="text-[10px] text-[#A0AAB2] mt-1">
                  Custom label for this unit's floor (e.g. Ground Floor, Lower Ground, Penthouse Level).
                </p>
              </div>

              {/* Maintenance Fee or Exemption */}
              <div className="p-3.5 rounded-xl bg-[#F8FAF7] border border-[#E0E5E0] space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-[#1E242C]">
                    Maintenance Fee Exempt (₹0)?
                  </span>
                  <input
                    type="checkbox"
                    checked={editingUnit.isMaintenanceExempt}
                    onChange={(e) =>
                      setEditingUnit({
                        ...editingUnit,
                        isMaintenanceExempt: e.target.checked,
                        maintenanceAmount: e.target.checked ? 0 : editingUnit.maintenanceAmount || 0,
                      })
                    }
                    className="h-4 w-4 rounded border-[#CBD4C7] text-rose-600 focus:ring-0"
                  />
                </label>

                {!editingUnit.isMaintenanceExempt ? (
                  <div>
                    <label className="block text-[#6A7785] font-semibold mb-1">
                      Monthly Maintenance Fee (₹)
                    </label>
                    <input
                      type="number"
                      value={editingUnit.maintenanceAmount}
                      onChange={(e) =>
                        setEditingUnit({
                          ...editingUnit,
                          maintenanceAmount: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-[#1E242C] font-mono focus:outline-none focus:border-[#7B8C7E]"
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-rose-600 font-medium">
                    This unit will be billed ₹0/month (e.g. Builder unit, Society Office, or waiver).
                  </p>
                )}

                <div>
                  <label className="block text-[#6A7785] font-semibold mb-1">
                    Special Note / Reason
                  </label>
                  <input
                    type="text"
                    value={editingUnit.maintenanceNotes || ''}
                    onChange={(e) => setEditingUnit({ ...editingUnit, maintenanceNotes: e.target.value })}
                    placeholder="e.g. Builder unit / Penthouse terrace premium / Ground shop"
                    className="w-full px-3 py-2 bg-white border border-[#E0E5E0] rounded-xl text-[#1E242C] focus:outline-none focus:border-[#7B8C7E]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => saveEditedUnit(editingUnit)}
                  className="px-5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white font-semibold shadow-md shadow-[#7B8C7E]/20"
                >
                  Save Unit Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: RENAME FLOOR / CUSTOM LEVEL LABEL
         ═══════════════════════════════════════════════════════════════════════ */}
      {floorRenameModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E0E5E0] shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#E0E5E0] pb-3">
              <h3 className="text-base font-bold text-[#1E242C] flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-[#7B8C7E]" />
                <span>Rename Floor {floorRenameModal.floor} (Wing {floorRenameModal.wing})</span>
              </h3>
              <button
                onClick={() => setFloorRenameModal({ open: false, wing: '', floor: 1, currentName: '' })}
                className="text-[#6A7785] hover:text-[#1E242C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[#1E242C] font-semibold mb-1.5">
                  Floor Name / Custom Display Label *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newFloorNameInput}
                  onChange={(e) => setNewFloorNameInput(e.target.value)}
                  placeholder="e.g. Ground Floor, Lower Ground, Mezzanine, Podium 1"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E0E5E0] rounded-xl text-[#1E242C] text-sm focus:outline-none focus:border-[#7B8C7E] font-medium"
                />
              </div>

              {/* Quick Preset Badges */}
              <div>
                <label className="block text-[#6A7785] font-semibold mb-2">
                  Quick Architecture Presets:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Ground Floor (Shops)',
                    'Ground Floor',
                    'Lower Ground',
                    'Basement 1',
                    'Mezzanine Floor',
                    'Podium 1',
                    'Podium 2',
                    `Floor ${floorRenameModal.floor}`,
                    'Penthouse Level',
                    'Terrace Level',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setNewFloorNameInput(preset)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                        newFloorNameInput === preset
                          ? 'bg-[#7B8C7E] border-[#7B8C7E] text-white'
                          : 'bg-[#F4F6F2] border-[#E0E5E0] text-[#1E242C] hover:border-[#CBD4C7]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-[#6A7785] bg-[#F8FAF7] p-3 rounded-xl border border-[#E0E5E0]">
                This custom name will be saved for all units on Level {floorRenameModal.floor} of Wing {floorRenameModal.wing} and reflected across the Super Admin portal and resident statements.
              </p>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E0E5E0]">
                <button
                  type="button"
                  onClick={() => setFloorRenameModal({ open: false, wing: '', floor: 1, currentName: '' })}
                  className="px-4 py-2 rounded-xl bg-white text-[#6A7785] font-semibold hover:bg-[#F4F6F2] border border-[#E0E5E0]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveFloorName()}
                  disabled={!newFloorNameInput.trim()}
                  className="px-5 py-2 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] disabled:opacity-50 text-white font-semibold shadow-md shadow-[#7B8C7E]/20"
                >
                  Apply Floor Name
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          STEP 4: CELEBRATION & PROVISIONED SUMMARY
         ═══════════════════════════════════════════════════════════════════════ */}
      {currentStep === 4 && successResult && (
        <div className="p-8 rounded-3xl bg-white border border-[#E0E5E0] shadow-sm text-center max-w-2xl mx-auto space-y-6">
          <div className="inline-flex items-center justify-center h-20 w-20 rounded-3xl bg-[#E4E9E0] text-[#7B8C7E] shadow-sm">
            <CheckCircle2 className="h-10 w-10 text-[#7B8C7E]" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-[#1E242C]">
              Building Architecture Successfully Provisioned!
            </h2>
            <p className="text-sm text-[#6A7785]">
              Society <strong className="text-[#1E242C]">{successResult.society.name}</strong> and{' '}
              <strong className="text-[#7B8C7E]">{successResult.totalFlatsCreated} custom units</strong>{' '}
              are now live in Neon Cloud PostgreSQL.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F8FAF7] border border-[#E0E5E0] text-left space-y-3 font-mono text-xs">
            <div className="flex justify-between items-center py-1 border-b border-[#E0E5E0]">
              <span className="text-[#6A7785]">Society ID:</span>
              <span className="text-[#1E242C] font-bold">{successResult.society.id}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[#E0E5E0]">
              <span className="text-[#6A7785]">Building Code:</span>
              <span className="text-[#7B8C7E] font-bold px-2 py-0.5 rounded bg-[#E4E9E0] border border-[#CBD4C7]">
                {successResult.society.buildingCode}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[#E0E5E0]">
              <span className="text-[#6A7785]">Admin Onboarding Code:</span>
              <span className="text-amber-800 font-bold px-2 py-0.5 rounded bg-amber-50 border border-amber-300">
                {successResult.society.adminCode}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-[#6A7785]">Total Provisioned Units:</span>
              <span className="text-[#7B8C7E] font-bold">
                {successResult.totalFlatsCreated} Units (Residential + Commercial)
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onNavigate('building-details', successResult.society.id)}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#7B8C7E] hover:bg-[#68776B] text-white text-sm font-semibold shadow-md shadow-[#7B8C7E]/25 transition-all flex items-center justify-center gap-2"
            >
              <span>Open Omni-Control Discrepancy Hub</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                setName('');
                setAddress('');
                setCity('');
                setPincode('');
                setAdminCode('');
                setBuildingCode('');
                setBuildingDefaultMaintenance('');
                setWingsList([
                  {
                    id: 'wing-1',
                    name: 'A',
                    floors: '',
                    flatsPerFloor: '',
                    groundFloorIsShops: false,
                    shopFloorsCount: 1,
                    defaultMaintenance: '',
                    shopMaintenance: '',
                  },
                ]);
                setCurrentStep(1);
              }}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white hover:bg-[#F4F6F2] text-[#6A7785] text-sm font-semibold border border-[#E0E5E0] transition-colors"
            >
              <span>Onboard Another Society</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
