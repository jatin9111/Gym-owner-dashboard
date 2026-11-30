import React, { useMemo, useState } from 'react';
import { Check, Edit2, Plus, Search, Trash2, UserCheck, X } from 'lucide-react';
import { Member, PlanType } from '../types';
import { formatINR, getDefaultCyclesForPlan, getTodayISO } from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';

interface MembersTabProps {
  members: Member[];
  onAddMember: (member: Omit<Member, 'id' | 'checkInDates' | 'joinedDate'>) => void;
  onUpdateMember: (member: Member) => void;
  onDeleteMember: (id: string) => void;
  onTogglePaid: (id: string) => void;
  onToggleCheckInToday: (id: string) => void;
  onLoadSampleData: () => void;
}

type MemberFilter = 'all' | 'pending' | 'paid' | 'checked_in';

export const MembersTab: React.FC<MembersTabProps> = ({
  members,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onTogglePaid,
  onToggleCheckInToday,
  onLoadSampleData,
}) => {
  const today = getTodayISO();
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<MemberFilter>('all');
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [plan, setPlan] = useState<PlanType>('monthly');
  const [feeAmount, setFeeAmount] = useState('2000');
  const [feePaid, setFeePaid] = useState(true);
  const [notes, setNotes] = useState('');

  const openAddModal = () => {
    setEditingMember(null);
    setName('');
    setPhone('');
    setPlan('monthly');
    setFeeAmount('2000');
    setFeePaid(true);
    setNotes('');
    setShowFormModal(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setName(member.name);
    setPhone(member.phone);
    setPlan(member.plan);
    setFeeAmount(String(member.feeAmount));
    setFeePaid(member.feePaid);
    setNotes(member.notes || '');
    setShowFormModal(true);
  };

  const handlePlanChange = (nextPlan: PlanType) => {
    setPlan(nextPlan);
    if (!editingMember) {
      if (nextPlan === 'monthly') setFeeAmount('2000');
      if (nextPlan === 'quarterly') setFeeAmount('5400');
      if (nextPlan === 'yearly') setFeeAmount('18000');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericFee = Number(feeAmount);
    if (!name.trim() || Number.isNaN(numericFee) || numericFee < 0) return;

    if (editingMember) {
      const cyclesRemaining =
        editingMember.plan !== plan
          ? feePaid
            ? getDefaultCyclesForPlan(plan)
            : 0
          : editingMember.cyclesRemaining;

      onUpdateMember({
        ...editingMember,
        name: name.trim(),
        phone: phone.trim(),
        plan,
        feeAmount: numericFee,
        feePaid,
        cyclesRemaining,
        notes: notes.trim() || undefined,
      });
    } else {
      onAddMember({
        name: name.trim(),
        phone: phone.trim(),
        plan,
        feeAmount: numericFee,
        feePaid,
        cyclesRemaining: feePaid ? getDefaultCyclesForPlan(plan) : 0,
        active: true,
        notes: notes.trim() || undefined,
      });
    }
    setShowFormModal(false);
  };

  const summary = useMemo(() => {
    const active = members.filter((m) => m.active);
    const paidCount = active.filter((m) => m.feePaid).length;
    const pendingCount = active.filter((m) => !m.feePaid).length;
    const checkedInCount = active.filter((m) => m.checkInDates.includes(today)).length;
    return { total: active.length, paidCount, pendingCount, checkedInCount };
  }, [members, today]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (filter === 'pending' && m.feePaid) return false;
      if (filter === 'paid' && !m.feePaid) return false;
      if (filter === 'checked_in' && !m.checkInDates.includes(today)) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.plan.toLowerCase().includes(q)
      );
    });
  }, [members, filter, searchQuery, today]);

  const planLabel = (member: Member) => {
    if (member.plan === 'monthly') return 'Monthly';
    if (member.plan === 'quarterly') {
      return member.cyclesRemaining > 0
        ? `Quarterly (${member.cyclesRemaining} cycles left)`
        : 'Quarterly';
    }
    return member.cyclesRemaining > 0
      ? `Yearly (${member.cyclesRemaining} cycles left)`
      : 'Yearly';
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Action + Summary Row */}
      <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white">
            Members Directory
          </h2>
          <p className="text-xs text-slate-400 tabular-nums mt-0.5">
            {summary.total} active · {summary.paidCount} paid · {summary.pendingCount} pending ·{' '}
            {summary.checkedInCount} checked in today
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Member</span>
        </button>
      </section>

      {/* Search & Filter Controls */}
      {members.length > 0 && (
        <section className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member by name or phone..."
              aria-label="Search members"
              className="w-full min-h-[44px] bg-[#161f2b] border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#d8a24f]"
            />
          </div>

          <div className="grid grid-cols-4 bg-[#141b24] p-1 rounded-xl border border-slate-800/80 gap-1 shrink-0">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending' },
                { id: 'paid', label: 'Paid' },
                { id: 'checked_in', label: 'Today' },
              ] as { id: MemberFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === item.id
                    ? 'bg-[#d8a24f] text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Members List */}
      {members.length === 0 ? (
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-6 text-center space-y-3">
          <h3 className="font-condensed font-extrabold uppercase text-base tracking-wider text-slate-100">
            No members yet
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            Add your gym members to track monthly, quarterly, or yearly fees and daily check-ins.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider transition-colors whitespace-nowrap"
            >
              Add First Member
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0d131a] border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              Load sample gym data
            </button>
          </div>
        </section>
      ) : filteredMembers.length === 0 ? (
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-6 text-center">
          <p className="text-xs text-slate-400">No members match your current search or filter.</p>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredMembers.map((member) => {
            const isCheckedInToday = member.checkInDates.includes(today);
            return (
              <article
                key={member.id}
                className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">{member.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      {formatINR(member.feeAmount)} · {planLabel(member)}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate tabular-nums">
                      {member.phone || 'No phone'}
                      {member.notes ? ` · ${member.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(member)}
                      aria-label={`Edit ${member.name}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(member)}
                      aria-label={`Delete ${member.name}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/70 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/70">
                  <button
                    type="button"
                    onClick={() => onToggleCheckInToday(member.id)}
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isCheckedInToday
                        ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-400'
                        : 'bg-[#0d131a] border border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{isCheckedInToday ? 'Checked In' : 'Check In'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onTogglePaid(member.id)}
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold uppercase font-condensed tracking-wider flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      member.feePaid
                        ? 'bg-[#0d131a] border border-[#22c55e]/40 text-[#22c55e]'
                        : 'bg-[#d8a24f] hover:bg-[#c79342] text-slate-950'
                    }`}
                  >
                    {member.feePaid && <Check className="w-3.5 h-3.5" />}
                    <span>{member.feePaid ? 'Fee Paid' : 'Mark Paid'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Add / Edit Member Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-form-title"
          onClick={() => setShowFormModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#161f2b] border border-slate-700/80 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id="member-form-title"
                className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white"
              >
                {editingMember ? 'Edit Member' : 'Add New Member'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Close member form"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="m-name" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Full name
                </label>
                <input
                  id="m-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Member full name"
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="m-phone" className="block text-[11px] text-slate-400 mb-1 font-medium">
                    Phone number
                  </label>
                  <input
                    id="m-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                  />
                </div>
                <div>
                  <label htmlFor="m-fee" className="block text-[11px] text-slate-400 mb-1 font-medium">
                    Fee amount (₹)
                  </label>
                  <input
                    id="m-fee"
                    type="number"
                    min="0"
                    required
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(e.target.value)}
                    className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#d8a24f] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <span className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Membership plan
                </span>
                <div className="grid grid-cols-3 gap-1.5 bg-[#0d131a] p-1 rounded-lg border border-slate-800">
                  {(['monthly', 'quarterly', 'yearly'] as PlanType[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handlePlanChange(p)}
                      className={`min-h-[36px] py-1.5 px-2 rounded-md text-xs font-medium capitalize transition-colors ${
                        plan === p
                          ? 'bg-[#d8a24f] text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="m-notes" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Notes (optional)
                </label>
                <input
                  id="m-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Batch timing, trainer notes..."
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={feePaid}
                  onChange={(e) => setFeePaid(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-700 bg-[#0d131a] text-[#d8a24f] focus:ring-[#d8a24f]"
                />
                <span className="text-xs text-slate-200 font-medium">
                  Fee collected for current cycle
                </span>
              </label>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0d131a] border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider transition-colors"
                >
                  {editingMember ? 'Save Member' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Member Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Member?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name} from your active gym roster? Their fee record will also be removed from this cycle.`
            : ''
        }
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (deleteTarget) onDeleteMember(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
