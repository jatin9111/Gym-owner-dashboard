import { useEffect, useState } from 'react';
import { FeedbackTab } from './components/FeedbackTab';
import { Header } from './components/Header';
import { MembersTab } from './components/MembersTab';
import { OverviewTab } from './components/OverviewTab';
import { StaffTab } from './components/StaffTab';
import {
  ExpenseItem,
  FeedbackItem,
  GymAppState,
  GymProfile,
  Member,
  StaffMember,
  TabId,
} from './types';
import {
  applyNewCycleToMembers,
  createInitialState,
  createSampleState,
  getTodayISO,
  loadState,
  saveState,
  validateAndNormalizeState,
} from './utils/storage';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [state, setState] = useState<GymAppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (message: string) => setToast(message);

  // Profile
  const handleUpdateProfile = (profile: GymProfile) => {
    setState((prev) => ({ ...prev, profile }));
  };

  // Cycle Rollover
  const handleStartNewCycle = () => {
    setState((prev) => ({
      ...prev,
      cycleNumber: prev.cycleNumber + 1,
      cycleStartedAt: new Date().toISOString(),
      members: applyNewCycleToMembers(prev.members),
      staff: prev.staff.map((s) => ({ ...s, salaryPaid: false })),
      expenses: [],
    }));
    notify('New cycle started.');
  };

  // Members
  const handleAddMember = (member: Omit<Member, 'id' | 'checkInDates' | 'joinedDate'>) => {
    const newMember: Member = {
      ...member,
      id: makeId('m'),
      joinedDate: getTodayISO(),
      checkInDates: [],
    };
    setState((prev) => ({
      ...prev,
      members: [newMember, ...prev.members],
    }));
    notify(`${newMember.name} added.`);
  };

  const handleUpdateMember = (updated: Member) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === updated.id ? updated : m)),
    }));
    notify(`${updated.name} updated.`);
  };

  const handleDeleteMember = (id: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
    }));
    notify('Member removed.');
  };

  const handleToggleMemberPaid = (id: string) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id !== id) return m;
        const nextPaid = !m.feePaid;
        let nextCycles = m.cyclesRemaining;
        if (nextPaid && m.cyclesRemaining === 0) {
          if (m.plan === 'quarterly') nextCycles = 2;
          if (m.plan === 'yearly') nextCycles = 11;
        }
        return { ...m, feePaid: nextPaid, cyclesRemaining: nextCycles };
      }),
    }));
  };

  const handleToggleCheckInToday = (id: string) => {
    const today = getTodayISO();
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id !== id) return m;
        const exists = m.checkInDates.includes(today);
        return {
          ...m,
          checkInDates: exists
            ? m.checkInDates.filter((d) => d !== today)
            : [...m.checkInDates, today],
        };
      }),
    }));
  };

  // Staff
  const handleAddStaff = (staffMember: Omit<StaffMember, 'id'>) => {
    const created: StaffMember = { ...staffMember, id: makeId('s') };
    setState((prev) => ({ ...prev, staff: [created, ...prev.staff] }));
    notify(`${created.name} added to staff.`);
  };

  const handleUpdateStaff = (updated: StaffMember) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === updated.id ? updated : s)),
    }));
    notify(`${updated.name} updated.`);
  };

  const handleDeleteStaff = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }));
    notify('Staff member removed.');
  };

  const handleToggleStaffPaid = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, salaryPaid: !s.salaryPaid } : s)),
    }));
  };

  // Expenses
  const handleAddExpense = (expense: Omit<ExpenseItem, 'id'>) => {
    const created: ExpenseItem = { ...expense, id: makeId('e') };
    setState((prev) => ({ ...prev, expenses: [created, ...prev.expenses] }));
    notify('Expense added.');
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  // Feedback
  const handleAddFeedback = (item: Omit<FeedbackItem, 'id' | 'createdAt'>) => {
    const created: FeedbackItem = {
      ...item,
      id: makeId('f'),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, feedback: [created, ...prev.feedback] }));
    notify('Feedback logged.');
  };

  const handleToggleFeedbackStatus = (id: string) => {
    setState((prev) => ({
      ...prev,
      feedback: prev.feedback.map((f) =>
        f.id === id ? { ...f, status: f.status === 'open' ? 'resolved' : 'open' } : f
      ),
    }));
  };

  const handleDeleteFeedback = (id: string) => {
    setState((prev) => ({
      ...prev,
      feedback: prev.feedback.filter((f) => f.id !== id),
    }));
  };

  // Backup & Restore
  const handleCopyBackup = async () => {
    const now = new Date().toISOString();
    const nextState = { ...state, lastBackupAt: now };
    setState(nextState);
    const serialized = JSON.stringify(nextState, null, 2);
    try {
      await navigator.clipboard.writeText(serialized);
      notify('Backup copied to clipboard.');
    } catch {
      notify('Could not copy automatically — use Download Backup instead.');
    }
  };

  const handleDownloadBackup = () => {
    const now = new Date().toISOString();
    const nextState = { ...state, lastBackupAt: now };
    setState(nextState);
    const serialized = JSON.stringify(nextState, null, 2);
    const blob = new Blob([serialized], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = (state.profile.name || 'my-gym')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = `${safeName}-backup-${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Backup file downloaded.');
  };

  const handleRestoreBackup = (jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      const normalized = validateAndNormalizeState(parsed);
      setState(normalized);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid backup JSON.',
      };
    }
  };

  const handleEraseAllData = () => {
    setState(createInitialState());
    notify('All data erased.');
  };

  const handleLoadSampleData = () => {
    setState((prev) => createSampleState(prev.profile.name !== 'My Gym' ? prev.profile : undefined));
    notify('Sample gym data loaded.');
  };

  return (
    <div className="min-h-screen bg-[#0a0f14] text-slate-100 pb-12">
      <div className="max-w-[440px] lg:max-w-5xl mx-auto px-3.5 sm:px-5 py-4 flex flex-col gap-4">
        <Header profile={state.profile} activeTab={activeTab} onSelectTab={setActiveTab} />

        <main>
          {activeTab === 'overview' && (
            <OverviewTab
              state={state}
              onUpdateProfile={handleUpdateProfile}
              onStartNewCycle={handleStartNewCycle}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onCopyBackup={handleCopyBackup}
              onDownloadBackup={handleDownloadBackup}
              onRestoreBackup={handleRestoreBackup}
              onEraseAllData={handleEraseAllData}
              onNavigateTab={setActiveTab}
              onMarkMemberPaid={handleToggleMemberPaid}
              onMarkStaffPaid={handleToggleStaffPaid}
              onLoadSampleData={handleLoadSampleData}
              onNotify={notify}
            />
          )}

          {activeTab === 'members' && (
            <MembersTab
              members={state.members}
              onAddMember={handleAddMember}
              onUpdateMember={handleUpdateMember}
              onDeleteMember={handleDeleteMember}
              onTogglePaid={handleToggleMemberPaid}
              onToggleCheckInToday={handleToggleCheckInToday}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeTab === 'staff' && (
            <StaffTab
              staff={state.staff}
              onAddStaff={handleAddStaff}
              onUpdateStaff={handleUpdateStaff}
              onDeleteStaff={handleDeleteStaff}
              onToggleSalaryPaid={handleToggleStaffPaid}
            />
          )}

          {activeTab === 'feedback' && (
            <FeedbackTab
              profile={state.profile}
              feedback={state.feedback}
              onAddFeedback={handleAddFeedback}
              onToggleStatus={handleToggleFeedbackStatus}
              onDeleteFeedback={handleDeleteFeedback}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#161f2b] border border-[#d8a24f]/60 text-xs font-semibold text-white shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
