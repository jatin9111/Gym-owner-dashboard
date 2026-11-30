export type TabId = 'overview' | 'members' | 'staff' | 'feedback';

export type PlanType = 'monthly' | 'quarterly' | 'yearly';

export interface Member {
  id: string;
  name: string;
  phone: string;
  plan: PlanType;
  feeAmount: number;
  feePaid: boolean;
  /** Number of future cycles still covered after current cycle (quarterly starts at 2 remaining when paid, yearly at 11) */
  cyclesRemaining: number;
  active: boolean;
  joinedDate: string; // YYYY-MM-DD
  checkInDates: string[]; // Array of YYYY-MM-DD
  notes?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  phone: string;
  salary: number;
  salaryPaid: boolean;
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: 'Rent' | 'Utilities' | 'Equipment' | 'Maintenance' | 'Supplies' | 'Other';
  amount: number;
  date: string; // YYYY-MM-DD
}

export interface FeedbackItem {
  id: string;
  authorName: string;
  type: 'review' | 'complaint';
  rating?: number; // 1 to 5 for reviews or general feedback
  message: string;
  status: 'open' | 'resolved';
  createdAt: string; // ISO string
}

export interface GymProfile {
  name: string;
  googleReviewLink: string;
  gymInstagram: string;
  ownerName: string;
  ownerInstagram: string;
  ownerPhone: string;
  logoDataUrl: string;
  reviewQrDataUrl: string;
}

export interface GymAppState {
  version: number;
  cycleNumber: number;
  cycleStartedAt: string; // ISO string
  lastBackupAt: string | null;
  profile: GymProfile;
  members: Member[];
  staff: StaffMember[];
  expenses: ExpenseItem[];
  feedback: FeedbackItem[];
}
