export type SuperAdminRole = 'SUPER_ADMIN' | 'OPS_MANAGER' | 'SUPPORT_STAFF' | 'AUDITOR';

export type PermissionKey =
  | 'MANAGE_BUILDINGS'
  | 'MANAGE_FLATS'
  | 'MANAGE_RESIDENTS'
  | 'VIEW_FINANCIALS'
  | 'OVERRIDE_MAINTENANCE'
  | 'MANAGE_EXPENSES'
  | 'MANAGE_STAFF'
  | 'VIEW_AUDIT_LOGS';

export interface SuperAdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: SuperAdminRole;
  permissions: PermissionKey[];
  assignedSocieties?: number[];
  isActive: boolean;
  lastLogin?: string;
  createdAt?: string;
}

export interface Society {
  id: number;
  name: string;
  address: string;
  city: string;
  pincode: string;
  adminCode: string;
  buildingCode: string;
  totalFlats?: number;
  flatCount?: number;
  occupiedFlats?: number;
  wings?: string[];
  totalBilled?: number;
  totalCollected?: number;
  defaultMaintenanceAmount?: number;
  totalOutstanding?: number;
  createdAt?: string;
}

export interface UserFlatMapping {
  id: number;
  userId: string;
  flatId: string;
  residentType: 'OWNER' | 'TENANT';
  occupancyStatus: 'OCCUPIED' | 'VACANT';
  user?: {
    id: string;
    name: string;
    phone: string;
    email?: string;
    role: string;
  };
}

export interface Flat {
  id: string;
  societyId: number;
  wing: string;
  flatNumber: string;
  type: string; // 'FLAT' | 'SHOP' | 'OFFICE' | 'PENTHOUSE' | 'OTHER'
  floor?: number;
  floorName?: string | null;
  maintenanceAmount?: number | string | null;
  isMaintenanceExempt?: boolean;
  maintenanceNotes?: string | null;
  areaSqFt?: number | null;
  isActive: boolean;
  ownerName?: string;
  ownerPhone?: string;
  residentType: 'OWNER' | 'TENANT';
  isAppRegistered: boolean;
  registrationSource: string;
  maxAccounts: number;
  committeeRole?: string; // 'SOCIETY_MEMBER' | 'CHAIRMAN' | 'SECRETARY' | 'TREASURER' | 'COMMITTEE_MEMBER'
  isBuildingAdmin?: boolean;
  flatUsers?: UserFlatMapping[];
}

export interface MaintenanceBill {
  id: string;
  societyId: number;
  flatId: string;
  month: number;
  year: number;
  baseAmount: string;
  lateFee: string;
  fineAmount: string;
  fineReason?: string | null;
  deductionAmount?: string;
  deductionReason?: string | null;
  totalAmount: string;
  billNo?: string | null;
  dueDate?: string | null;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  statusHistory?: any[];
  flat?: {
    id: string;
    wing: string;
    flatNumber: string;
    ownerName?: string;
    ownerPhone?: string;
  };
  payment?: {
    id: string;
    amount: string;
    method: string;
    transactionId?: string;
    status: string;
    paidAt?: string;
  };
}

export interface AuditLog {
  id: string;
  adminId?: string;
  adminEmail?: string;
  action: string;
  targetSocietyId?: number;
  targetEntity?: string;
  targetId?: string;
  reason?: string;
  diff?: any;
  ipAddress?: string;
  createdAt: string;
  admin?: {
    name: string;
    email: string;
    role: string;
  };
  society?: {
    name: string;
    buildingCode: string;
  };
}

export interface PlatformMetrics {
  totalSocieties: number;
  totalFlats: number;
  totalOccupiedFlats: number;
  totalUsers: number;
  totalStaff: number;
  financials: {
    totalBilled: number;
    totalCollected: number;
    totalOutstanding: number;
    collectionRate: number | string;
    totalPaidBills: number;
    totalPendingBills: number;
  };
}
