import { GymAppState, Member, PlanType } from '../types';

const STORAGE_KEY = 'my_gym_owner_dashboard_v1';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatHeaderDate(date = new Date()): string {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const day = date.getDate();
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  return `${weekday}, ${day} ${month}`;
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function getMonogram(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'MG';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function getDefaultCyclesForPlan(plan: PlanType): number {
  if (plan === 'quarterly') return 2;
  if (plan === 'yearly') return 11;
  return 0;
}

export function createInitialState(): GymAppState {
  return {
    version: 1,
    cycleNumber: 1,
    cycleStartedAt: new Date().toISOString(),
    lastBackupAt: null,
    profile: {
      name: 'My Gym',
      googleReviewLink: '',
      gymInstagram: '',
      ownerName: '',
      ownerInstagram: '',
      ownerPhone: '',
      logoDataUrl: '',
      reviewQrDataUrl: '',
    },
    members: [],
    staff: [],
    expenses: [],
    feedback: [],
  };
}

export function createSampleState(currentProfile?: GymAppState['profile']): GymAppState {
  const today = getTodayISO();
  const base = createInitialState();
  return {
    ...base,
    profile: currentProfile ?? {
      ...base.profile,
      name: 'My Gym',
      gymInstagram: '@mygym.fitness',
      ownerName: 'Vikram Mehta',
      ownerInstagram: '@vikram.lifts',
      ownerPhone: '+91 98201 44510',
      googleReviewLink: 'https://g.page/r/my-gym-review',
    },
    members: [
      {
        id: 'm-1',
        name: 'Aarav Sharma',
        phone: '+91 98112 34011',
        plan: 'monthly',
        feeAmount: 2000,
        feePaid: true,
        cyclesRemaining: 0,
        active: true,
        joinedDate: today,
        checkInDates: [today],
        notes: 'Morning strength batch',
      },
      {
        id: 'm-2',
        name: 'Priya Nair',
        phone: '+91 98450 21890',
        plan: 'quarterly',
        feeAmount: 5400,
        feePaid: true,
        cyclesRemaining: 2,
        active: true,
        joinedDate: today,
        checkInDates: [today],
        notes: 'Paid 3 months upfront',
      },
      {
        id: 'm-3',
        name: 'Rohan Kulkarni',
        phone: '+91 97654 10922',
        plan: 'monthly',
        feeAmount: 2000,
        feePaid: false,
        cyclesRemaining: 0,
        active: true,
        joinedDate: today,
        checkInDates: [],
        notes: 'Due this week',
      },
      {
        id: 'm-4',
        name: 'Sneha Verma',
        phone: '+91 99100 55412',
        plan: 'yearly',
        feeAmount: 18000,
        feePaid: true,
        cyclesRemaining: 10,
        active: true,
        joinedDate: today,
        checkInDates: [today],
      },
    ],
    staff: [
      {
        id: 's-1',
        name: 'Kabir Gill',
        role: 'Head Strength Coach',
        phone: '+91 98765 11223',
        salary: 12000,
        salaryPaid: true,
      },
      {
        id: 's-2',
        name: 'Deepak Yadav',
        role: 'Floor Trainer',
        phone: '+91 98220 33445',
        salary: 8000,
        salaryPaid: false,
      },
    ],
    expenses: [
      {
        id: 'e-1',
        title: 'Electricity & AC Bill',
        category: 'Utilities',
        amount: 3200,
        date: today,
      },
      {
        id: 'e-2',
        title: 'Cleaning & Sanitizing Supplies',
        category: 'Supplies',
        amount: 1100,
        date: today,
      },
    ],
    feedback: [
      {
        id: 'f-1',
        authorName: 'Aarav Sharma',
        type: 'review',
        rating: 5,
        message: 'Great squat racks and clean floor every morning.',
        status: 'resolved',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'f-2',
        authorName: 'Rohan Kulkarni',
        type: 'complaint',
        rating: 3,
        message: 'Cable crossover pulley #2 feels slightly loose and needs lubrication.',
        status: 'open',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

export function loadState(): GymAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return validateAndNormalizeState(parsed);
  } catch {
    return createInitialState();
  }
}

export function saveState(state: GymAppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function validateAndNormalizeState(input: unknown): GymAppState {
  if (!input || typeof input !== 'object') {
    throw new Error('Backup text is not a valid JSON object.');
  }
  const obj = input as Partial<GymAppState>;
  const defaults = createInitialState();

  if (!obj.profile || typeof obj.profile !== 'object') {
    throw new Error('Backup is missing gym profile details.');
  }

  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    cycleNumber: typeof obj.cycleNumber === 'number' ? obj.cycleNumber : 1,
    cycleStartedAt: typeof obj.cycleStartedAt === 'string' ? obj.cycleStartedAt : defaults.cycleStartedAt,
    lastBackupAt: typeof obj.lastBackupAt === 'string' ? obj.lastBackupAt : null,
    profile: {
      name: typeof obj.profile.name === 'string' ? obj.profile.name : 'My Gym',
      googleReviewLink: typeof obj.profile.googleReviewLink === 'string' ? obj.profile.googleReviewLink : '',
      gymInstagram: typeof obj.profile.gymInstagram === 'string' ? obj.profile.gymInstagram : '',
      ownerName: typeof obj.profile.ownerName === 'string' ? obj.profile.ownerName : '',
      ownerInstagram: typeof obj.profile.ownerInstagram === 'string' ? obj.profile.ownerInstagram : '',
      ownerPhone: typeof obj.profile.ownerPhone === 'string' ? obj.profile.ownerPhone : '',
      logoDataUrl: typeof obj.profile.logoDataUrl === 'string' ? obj.profile.logoDataUrl : '',
      reviewQrDataUrl: typeof obj.profile.reviewQrDataUrl === 'string' ? obj.profile.reviewQrDataUrl : '',
    },
    members: Array.isArray(obj.members) ? obj.members : [],
    staff: Array.isArray(obj.staff) ? obj.staff : [],
    expenses: Array.isArray(obj.expenses) ? obj.expenses : [],
    feedback: Array.isArray(obj.feedback) ? obj.feedback : [],
  };
}

export function computeDashboardMetrics(state: GymAppState) {
  const today = getTodayISO();
  const activeMembers = state.members.filter((m) => m.active);

  const feesCollected = activeMembers
    .filter((m) => m.feePaid)
    .reduce((sum, m) => sum + (Number(m.feeAmount) || 0), 0);

  const feesPending = activeMembers
    .filter((m) => !m.feePaid)
    .reduce((sum, m) => sum + (Number(m.feeAmount) || 0), 0);

  const totalFees = feesCollected + feesPending;

  const salaryBill = state.staff.reduce((sum, s) => sum + (Number(s.salary) || 0), 0);
  const salaryPaid = state.staff
    .filter((s) => s.salaryPaid)
    .reduce((sum, s) => sum + (Number(s.salary) || 0), 0);
  const salaryToPay = salaryBill - salaryPaid;

  const otherExpenses = state.expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const collectedMinusSalaries = feesCollected - salaryPaid;
  const netAfterAllCosts = feesCollected - salaryPaid - otherExpenses;

  const checkedInToday = activeMembers.filter((m) => m.checkInDates.includes(today)).length;

  const ratedFeedback = state.feedback.filter((f) => typeof f.rating === 'number' && f.rating >= 1 && f.rating <= 5);
  const averageRating =
    ratedFeedback.length > 0
      ? (ratedFeedback.reduce((sum, f) => sum + (f.rating || 0), 0) / ratedFeedback.length).toFixed(1)
      : null;

  const openComplaints = state.feedback.filter((f) => f.type === 'complaint' && f.status === 'open').length;

  const feeProgressPct = totalFees > 0 ? Math.min(100, Math.round((feesCollected / totalFees) * 100)) : 0;
  const salaryProgressPct = salaryBill > 0 ? Math.min(100, Math.round((salaryPaid / salaryBill) * 100)) : 0;

  return {
    today,
    activeMemberCount: activeMembers.length,
    feesCollected,
    feesPending,
    totalFees,
    salaryBill,
    salaryPaid,
    salaryToPay,
    otherExpenses,
    collectedMinusSalaries,
    netAfterAllCosts,
    checkedInToday,
    averageRating,
    ratingCount: ratedFeedback.length,
    openComplaints,
    feeProgressPct,
    salaryProgressPct,
  };
}

export function applyNewCycleToMembers(members: Member[]): Member[] {
  return members.map((member) => {
    if (!member.active) return member;
    if ((member.plan === 'quarterly' || member.plan === 'yearly') && member.feePaid && member.cyclesRemaining > 0) {
      return {
        ...member,
        cyclesRemaining: member.cyclesRemaining - 1,
        feePaid: true,
      };
    }
    return {
      ...member,
      feePaid: false,
      cyclesRemaining: 0,
    };
  });
}

export async function readImageFileAsDataUrl(file: File, maxSize = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png', 0.9));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
