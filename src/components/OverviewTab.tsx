import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X, ArrowRight } from 'lucide-react';
import { ExpenseItem, GymAppState, GymProfile, TabId } from '../types';
import {
  computeDashboardMetrics,
  formatINR,
  getTodayISO,
  readImageFileAsDataUrl,
} from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';

interface OverviewTabProps {
  state: GymAppState;
  onUpdateProfile: (profile: GymProfile) => void;
  onStartNewCycle: () => void;
  onAddExpense: (expense: Omit<ExpenseItem, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
  onCopyBackup: () => Promise<void>;
  onDownloadBackup: () => void;
  onRestoreBackup: (jsonText: string) => { ok: boolean; error?: string };
  onEraseAllData: () => void;
  onNavigateTab: (tab: TabId) => void;
  onMarkMemberPaid: (id: string) => void;
  onMarkStaffPaid: (id: string) => void;
  onLoadSampleData: () => void;
  onNotify: (message: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseItem['category'][] = [
  'Rent',
  'Utilities',
  'Equipment',
  'Maintenance',
  'Supplies',
  'Other',
];

export const OverviewTab: React.FC<OverviewTabProps> = ({
  state,
  onUpdateProfile,
  onStartNewCycle,
  onAddExpense,
  onDeleteExpense,
  onCopyBackup,
  onDownloadBackup,
  onRestoreBackup,
  onEraseAllData,
  onNavigateTab,
  onMarkMemberPaid,
  onMarkStaffPaid,
  onLoadSampleData,
  onNotify,
}) => {
  const metrics = computeDashboardMetrics(state);

  const [formProfile, setFormProfile] = useState<GymProfile>(state.profile);
  const [restoreText, setRestoreText] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [showNewCycleModal, setShowNewCycleModal] = useState(false);
  const [showEraseModal, setShowEraseModal] = useState(false);
  const [showExpensesModal, setShowExpensesModal] = useState(false);

  // Expense quick form
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseItem['category']>('Utilities');
  const [expAmount, setExpAmount] = useState('');

  useEffect(() => {
    setFormProfile(state.profile);
  }, [state.profile]);

  const pendingMembers = state.members.filter((m) => m.active && !m.feePaid);
  const unpaidStaff = state.staff.filter((s) => !s.salaryPaid);
  const openComplaintsList = state.feedback.filter((f) => f.type === 'complaint' && f.status === 'open');
  const expiringMembers = state.members.filter(
    (m) => m.active && m.feePaid && (m.plan === 'quarterly' || m.plan === 'yearly') && m.cyclesRemaining === 0
  );

  const hasAnyRecords =
    state.members.length > 0 ||
    state.staff.length > 0 ||
    state.expenses.length > 0 ||
    state.feedback.length > 0;

  const hasAttentionItems =
    pendingMembers.length > 0 ||
    unpaidStaff.length > 0 ||
    openComplaintsList.length > 0 ||
    expiringMembers.length > 0;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...formProfile,
      name: formProfile.name.trim() || 'My Gym',
    });
    onNotify('Gym details saved.');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 320);
      const updated = { ...formProfile, logoDataUrl: dataUrl };
      setFormProfile(updated);
      onUpdateProfile(updated);
      onNotify('Gym logo updated.');
    } catch {
      onNotify('Could not read logo image.');
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 480);
      const updated = { ...formProfile, reviewQrDataUrl: dataUrl };
      setFormProfile(updated);
      onUpdateProfile(updated);
      onNotify('Review QR code uploaded.');
    } catch {
      onNotify('Could not read QR code image.');
    }
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(expAmount);
    if (!expTitle.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) return;
    onAddExpense({
      title: expTitle.trim(),
      category: expCategory,
      amount: numericAmount,
      date: getTodayISO(),
    });
    setExpTitle('');
    setExpAmount('');
  };

  const handleRestoreClick = () => {
    setRestoreError('');
    if (!restoreText.trim()) {
      setRestoreError('Paste your backup JSON text above first.');
      return;
    }
    const res = onRestoreBackup(restoreText);
    if (!res.ok) {
      setRestoreError(res.error || 'Invalid backup format.');
    } else {
      setRestoreText('');
      onNotify('Data restored from backup.');
    }
  };

  const backupStatusText = state.lastBackupAt
    ? `Last backup: ${new Date(state.lastBackupAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })}`
    : 'No backup made yet.';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left / Main Financial & Operations Column */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* PrimaryNetCard */}
        <section className="rounded-xl p-4 sm:p-5 bg-striped-gold text-slate-950 shadow-md relative overflow-hidden">
          <div className="relative z-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-900/80 mb-1">Net after all costs</p>
              <h2 className="text-4xl font-extrabold tracking-tight font-sans text-slate-950 tabular-nums">
                {formatINR(metrics.netAfterAllCosts)}
              </h2>
            </div>
            {state.cycleNumber > 1 && (
              <span className="text-xs font-bold uppercase font-condensed tracking-wider text-slate-950/75 tabular-nums">
                Cycle {state.cycleNumber}
              </span>
            )}
          </div>
        </section>

        {/* MetricsGrid */}
        <section className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-3 flex flex-col justify-between">
            <span className="text-[11px] text-slate-400 font-medium leading-none mb-2">
              Fees collected
            </span>
            <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {formatINR(metrics.feesCollected)}
            </span>
          </div>

          <div className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-3 flex flex-col justify-between">
            <span className="text-[11px] text-slate-400 font-medium leading-none mb-2">
              Fees pending
            </span>
            <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {formatINR(metrics.feesPending)}
            </span>
          </div>

          <div className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-3 flex flex-col justify-between">
            <span className="text-[11px] text-slate-400 font-medium leading-none mb-2">
              Salary bill
            </span>
            <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {formatINR(metrics.salaryBill)}
            </span>
          </div>

          <div className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-3 flex flex-col justify-between">
            <span className="text-[11px] text-slate-400 font-medium leading-none mb-2">
              Collected minus salaries
            </span>
            <span
              className={`text-2xl font-bold tracking-tight tabular-nums ${
                metrics.collectedMinusSalaries < 0 ? 'text-rose-400' : 'text-[#22c55e]'
              }`}
            >
              {formatINR(metrics.collectedMinusSalaries)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowExpensesModal(true)}
            className="bg-[#161f2b] hover:bg-[#1b2635] border border-slate-800/80 hover:border-[#d8a24f]/50 rounded-xl p-3 flex flex-col justify-between text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8a24f]"
          >
            <div className="flex items-center justify-between w-full mb-2 gap-2">
              <span className="text-[11px] text-slate-400 font-medium leading-none">
                Other expenses
              </span>
              <span className="text-[11px] text-[#d8a24f] font-semibold leading-none whitespace-nowrap">
                {state.expenses.length > 0 ? `${state.expenses.length} items` : '+ Log'}
              </span>
            </div>
            <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {formatINR(metrics.otherExpenses)}
            </span>
          </button>

          <div className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-3 flex flex-col justify-between">
            <span className="text-[11px] text-slate-400 font-medium leading-none mb-2">
              Checked in today
            </span>
            <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
              {metrics.checkedInToday}
            </span>
          </div>

          <div className="col-span-2 bg-[#161f2b] border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 font-medium leading-none mb-2 block">
                Active members
              </span>
              <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
                {metrics.activeMemberCount}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('members')}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0d131a] border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* CycleStatusSection */}
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col gap-4">
          <h3 className="font-condensed font-extrabold uppercase text-base tracking-wider text-slate-100">
            Where this cycle stands
          </h3>

          <div className="space-y-1.5">
            <div className="text-xs text-slate-300 font-medium">Member fees</div>
            <div className="w-full bg-[#0d141e] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#d8a24f] h-full rounded-full transition-all duration-300"
                style={{ width: `${metrics.feeProgressPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-xs text-slate-400 pt-0.5 tabular-nums">
              <span>Collected {formatINR(metrics.feesCollected)}</span>
              <span>Pending {formatINR(metrics.feesPending)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs text-slate-300 font-medium">Staff salaries</div>
            <div className="w-full bg-[#0d141e] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#d8a24f] h-full rounded-full transition-all duration-300"
                style={{ width: `${metrics.salaryProgressPct}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-xs text-slate-400 pt-0.5 tabular-nums">
              <span>Paid {formatINR(metrics.salaryPaid)}</span>
              <span>To pay {formatINR(metrics.salaryToPay)}</span>
            </div>
          </div>

          <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-800/60 text-slate-400 tabular-nums">
            <div>
              Average rating{' '}
              <span className="text-slate-200 font-semibold ml-1">
                {metrics.averageRating ? `${metrics.averageRating} / 5` : '- / 5'}
              </span>
            </div>
            <div>
              Open complaints{' '}
              <span className="text-slate-200 font-semibold ml-1">{metrics.openComplaints}</span>
            </div>
          </div>
        </section>

        {/* NeedsAttentionSection */}
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4">
          <h3 className="font-condensed font-extrabold uppercase text-base tracking-wider text-slate-100 mb-2">
            Needs Attention
          </h3>

          {!hasAnyRecords ? (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-slate-400">
                Nothing here yet. Add your first member in the Members tab.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('members')}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-xs tracking-wider transition-colors whitespace-nowrap"
                >
                  Go to Members
                </button>
                <button
                  type="button"
                  onClick={onLoadSampleData}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0d131a] border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  Load sample gym data
                </button>
              </div>
            </div>
          ) : !hasAttentionItems ? (
            <p className="text-xs leading-relaxed text-slate-400">
              All clear for this cycle. Every active member fee and staff salary is settled, and there are no open complaints.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {pendingMembers.slice(0, 4).map((member) => (
                <div key={member.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100 truncate">{member.name}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Fee pending · {formatINR(member.feeAmount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onMarkMemberPaid(member.id)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 text-[11px] font-bold uppercase font-condensed tracking-wider whitespace-nowrap shrink-0 transition-colors"
                  >
                    Mark Paid
                  </button>
                </div>
              ))}

              {unpaidStaff.slice(0, 3).map((staff) => (
                <div key={staff.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100 truncate">{staff.name}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Salary due · {formatINR(staff.salary)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onMarkStaffPaid(staff.id)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0d131a] border border-slate-700 hover:border-[#d8a24f] text-[#d8a24f] text-[11px] font-bold uppercase font-condensed tracking-wider whitespace-nowrap shrink-0 transition-colors"
                  >
                    Pay Salary
                  </button>
                </div>
              ))}

              {openComplaintsList.slice(0, 2).map((item) => (
                <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-rose-400 truncate">
                      Open complaint · {item.authorName || 'Member'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{item.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('feedback')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0d131a] border border-slate-700 hover:border-slate-500 text-slate-200 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    Review
                  </button>
                </div>
              ))}

              {expiringMembers.slice(0, 2).map((member) => (
                <div key={`exp-${member.id}`} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100 truncate">{member.name}</p>
                    <p className="text-[11px] text-amber-400/90">
                      {member.plan === 'quarterly' ? 'Quarterly' : 'Yearly'} plan on final covered cycle
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('members')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0d131a] border border-slate-700 hover:border-slate-500 text-slate-200 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* CycleActionSection */}
        <section className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => setShowNewCycleModal(true)}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold text-base tracking-wider uppercase transition-colors shadow-sm"
          >
            Start New Cycle
          </button>
          <p className="text-[11px] text-slate-400 leading-snug px-0.5">
            A new cycle marks every member fee and salary as unpaid again, except quarterly and yearly members who are still covered by what they paid. Other expenses start again from zero.
          </p>
        </section>
      </div>

      {/* Right Column on Desktop / Stacked Below on Mobile: Gym Setup & Data Safety */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {/* GymSetupSection */}
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col gap-3.5">
          <div>
            <h3 className="font-condensed font-extrabold uppercase text-base tracking-wider text-slate-100">
              Gym Setup
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mt-1">
              Your gym name, logo and links. They show in the app header and on the Feedback tab.
            </p>
          </div>

          <form className="space-y-3" onSubmit={handleSaveProfile}>
            <div>
              <label htmlFor="gym-name" className="block text-[11px] text-slate-400 mb-1 font-medium">
                Gym name
              </label>
              <input
                id="gym-name"
                type="text"
                value={formProfile.name}
                onChange={(e) => setFormProfile({ ...formProfile, name: e.target.value })}
                className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#d8a24f]"
              />
            </div>

            <div>
              <label htmlFor="google-review" className="block text-[11px] text-slate-400 mb-1 font-medium">
                Google review link
              </label>
              <input
                id="google-review"
                type="url"
                value={formProfile.googleReviewLink}
                onChange={(e) => setFormProfile({ ...formProfile, googleReviewLink: e.target.value })}
                placeholder="Google review link (https://...)"
                className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="gym-ig" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Gym Instagram
                </label>
                <input
                  id="gym-ig"
                  type="text"
                  value={formProfile.gymInstagram}
                  onChange={(e) => setFormProfile({ ...formProfile, gymInstagram: e.target.value })}
                  placeholder="Gym Instagram"
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>
              <div>
                <label htmlFor="owner-name" className="block text-[11px] text-slate-400 mb-1 font-medium truncate">
                  Owner or trainer name
                </label>
                <input
                  id="owner-name"
                  type="text"
                  value={formProfile.ownerName}
                  onChange={(e) => setFormProfile({ ...formProfile, ownerName: e.target.value })}
                  placeholder="Owner or trainer name"
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="owner-ig" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Their Instagram
                </label>
                <input
                  id="owner-ig"
                  type="text"
                  value={formProfile.ownerInstagram}
                  onChange={(e) => setFormProfile({ ...formProfile, ownerInstagram: e.target.value })}
                  placeholder="Their Instagram"
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>
              <div>
                <label htmlFor="owner-phone" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Their phone number
                </label>
                <input
                  id="owner-phone"
                  type="tel"
                  value={formProfile.ownerPhone}
                  onChange={(e) => setFormProfile({ ...formProfile, ownerPhone: e.target.value })}
                  placeholder="Their phone number"
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 mt-1 rounded-lg bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold text-sm tracking-wider uppercase transition-colors"
            >
              Save Gym Details
            </button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="logo-upload" className="block text-[11px] text-slate-400 font-medium">
                    Logo
                  </label>
                  {formProfile.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = { ...formProfile, logoDataUrl: '' };
                        setFormProfile(updated);
                        onUpdateProfile(updated);
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg p-1.5 text-[11px] text-slate-400"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="qr-upload" className="block text-[11px] text-slate-400 font-medium truncate">
                    Review QR code
                  </label>
                  {formProfile.reviewQrDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = { ...formProfile, reviewQrDataUrl: '' };
                        setFormProfile(updated);
                        onUpdateProfile(updated);
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 shrink-0"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  id="qr-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleQrUpload}
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg p-1.5 text-[11px] text-slate-400"
                />
              </div>
            </div>
          </form>
        </section>

        {/* DataSafetySection */}
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col gap-3">
          <div>
            <h3 className="font-condensed font-extrabold uppercase text-base tracking-wider text-slate-100">
              Data Safety
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mt-1">
              Your records stay on this device and are never removed by an app update. Only you can delete them. Keep a backup so you can restore them on a new device.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onCopyBackup}
              className="min-h-[44px] py-2.5 px-3 rounded-lg bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold text-xs tracking-wider uppercase text-center leading-tight transition-colors"
            >
              Copy Backup
            </button>
            <button
              type="button"
              onClick={onDownloadBackup}
              className="min-h-[44px] py-2.5 px-3 rounded-lg bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold text-xs tracking-wider uppercase text-center leading-tight transition-colors"
            >
              Download Backup
            </button>
          </div>

          <div className="space-y-2">
            <textarea
              value={restoreText}
              onChange={(e) => {
                setRestoreText(e.target.value);
                setRestoreError('');
              }}
              placeholder="To restore, paste your backup text here"
              rows={3}
              aria-label="Restore backup JSON text"
              className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f] resize-none"
            />
            {restoreError && <p className="text-[11px] text-rose-400">{restoreError}</p>}
            <button
              type="button"
              onClick={handleRestoreClick}
              className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold text-sm tracking-wider uppercase transition-colors"
            >
              Restore From Backup
            </button>
          </div>

          <div className="text-center pt-2 pb-1 space-y-2">
            <button
              type="button"
              onClick={() => setShowEraseModal(true)}
              className="min-h-[40px] px-4 text-xs font-semibold text-rose-500 hover:text-rose-400 transition-colors"
            >
              Erase all data
            </button>
            <div className="text-left text-[11px] text-slate-500 tabular-nums">
              {backupStatusText}
            </div>
          </div>
        </section>

        {/* FooterNote */}
        <footer className="pt-1 pb-4 text-center">
          <p className="text-[11px] text-slate-400 leading-relaxed max-w-xs mx-auto">
            Your records are saved on this device and stay until you delete them. Updating the app does not remove them.
          </p>
        </footer>
      </div>

      {/* Expenses Drawer/Modal */}
      {showExpensesModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="expenses-modal-title"
          onClick={() => setShowExpensesModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#161f2b] border border-slate-700/80 rounded-2xl p-5 shadow-2xl space-y-4 max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3
                  id="expenses-modal-title"
                  className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white"
                >
                  Other Cycle Expenses
                </h3>
                <p className="text-xs text-slate-400 tabular-nums">
                  Total this cycle: {formatINR(metrics.otherExpenses)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExpensesModal(false)}
                aria-label="Close expenses modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExpenseSubmit} className="space-y-2.5 bg-[#0d131a] p-3 rounded-xl border border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Expense item (e.g. Rent, AC repair)"
                  className="w-full bg-[#161f2b] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#d8a24f]"
                />
                <div className="flex gap-2">
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseItem['category'])}
                    className="bg-[#161f2b] border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#d8a24f]"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="₹ Amount"
                    className="w-full bg-[#161f2b] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#d8a24f] tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[40px] py-2 px-3 rounded-lg bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-xs tracking-wider flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Expense</span>
              </button>
            </form>

            <div className="overflow-y-auto flex-1 divide-y divide-slate-800/70 pr-1">
              {state.expenses.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  No other expenses logged for this cycle yet.
                </p>
              ) : (
                state.expenses.map((expense) => (
                  <div key={expense.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100 truncate">{expense.title}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {expense.category} · {expense.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-white tabular-nums">
                        {formatINR(expense.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(expense.id)}
                        aria-label={`Delete ${expense.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/60 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Start New Cycle */}
      <ConfirmModal
        open={showNewCycleModal}
        title="Start New Cycle?"
        description="Every monthly member fee and staff salary will be marked unpaid again. Quarterly and yearly members who still have covered cycles remaining will stay marked paid. Other expenses will reset to zero."
        confirmLabel="Start Cycle"
        onConfirm={() => {
          setShowNewCycleModal(false);
          onStartNewCycle();
        }}
        onCancel={() => setShowNewCycleModal(false)}
      />

      {/* Confirm Erase All Data */}
      <ConfirmModal
        open={showEraseModal}
        title="Erase All Data?"
        description="This permanently clears all members, staff, expenses, feedback, and gym settings stored on this device. Make sure you downloaded or copied a backup first."
        confirmLabel="Erase Everything"
        destructive
        onConfirm={() => {
          setShowEraseModal(false);
          onEraseAllData();
        }}
        onCancel={() => setShowEraseModal(false)}
      />
    </div>
  );
};
