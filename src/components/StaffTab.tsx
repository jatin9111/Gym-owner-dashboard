import React, { useMemo, useState } from 'react';
import { Check, Edit2, Plus, Trash2, X } from 'lucide-react';
import { StaffMember } from '../types';
import { formatINR } from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';

interface StaffTabProps {
  staff: StaffMember[];
  onAddStaff: (staffMember: Omit<StaffMember, 'id'>) => void;
  onUpdateStaff: (staffMember: StaffMember) => void;
  onDeleteStaff: (id: string) => void;
  onToggleSalaryPaid: (id: string) => void;
}

export const StaffTab: React.FC<StaffTabProps> = ({
  staff,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onToggleSalaryPaid,
}) => {
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState('Trainer');
  const [phone, setPhone] = useState('');
  const [salary, setSalary] = useState('12000');
  const [salaryPaid, setSalaryPaid] = useState(false);

  const summary = useMemo(() => {
    const totalBill = staff.reduce((sum, s) => sum + (Number(s.salary) || 0), 0);
    const paid = staff.filter((s) => s.salaryPaid).reduce((sum, s) => sum + (Number(s.salary) || 0), 0);
    return {
      count: staff.length,
      totalBill,
      paid,
      toPay: totalBill - paid,
    };
  }, [staff]);

  const openAddModal = () => {
    setEditingStaff(null);
    setName('');
    setRole('Trainer');
    setPhone('');
    setSalary('12000');
    setSalaryPaid(false);
    setShowFormModal(true);
  };

  const openEditModal = (member: StaffMember) => {
    setEditingStaff(member);
    setName(member.name);
    setRole(member.role);
    setPhone(member.phone);
    setSalary(String(member.salary));
    setSalaryPaid(member.salaryPaid);
    setShowFormModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericSalary = Number(salary);
    if (!name.trim() || Number.isNaN(numericSalary) || numericSalary < 0) return;

    if (editingStaff) {
      onUpdateStaff({
        ...editingStaff,
        name: name.trim(),
        role: role.trim() || 'Trainer',
        phone: phone.trim(),
        salary: numericSalary,
        salaryPaid,
      });
    } else {
      onAddStaff({
        name: name.trim(),
        role: role.trim() || 'Trainer',
        phone: phone.trim(),
        salary: numericSalary,
        salaryPaid,
      });
    }
    setShowFormModal(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header & Summary */}
      <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white">
            Staff & Payroll
          </h2>
          <p className="text-xs text-slate-400 tabular-nums mt-0.5">
            {summary.count} staff · Bill {formatINR(summary.totalBill)} · Paid{' '}
            {formatINR(summary.paid)} · To pay {formatINR(summary.toPay)}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Staff</span>
        </button>
      </section>

      {/* Staff Cards */}
      {staff.length === 0 ? (
        <section className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-6 text-center space-y-3">
          <h3 className="font-condensed font-extrabold uppercase text-base tracking-wider text-slate-100">
            No staff added yet
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            Add your trainers, coaches, and front desk team to include their salaries in your cycle net calculation.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d8a24f] hover:bg-[#c79342] text-slate-950 font-condensed font-extrabold uppercase text-sm tracking-wider transition-colors whitespace-nowrap"
          >
            Add First Staff Member
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {staff.map((member) => (
            <article
              key={member.id}
              className="bg-[#161f2b] border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">{member.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {member.role} {member.phone ? `· ${member.phone}` : ''}
                  </p>
                  <p className="text-lg font-bold text-white mt-1.5 tabular-nums">
                    {formatINR(member.salary)}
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

              <div className="pt-2 border-t border-slate-800/70">
                <button
                  type="button"
                  onClick={() => onToggleSalaryPaid(member.id)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold uppercase font-condensed tracking-wider flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    member.salaryPaid
                      ? 'bg-[#0d131a] border border-[#22c55e]/40 text-[#22c55e]'
                      : 'bg-[#d8a24f] hover:bg-[#c79342] text-slate-950'
                  }`}
                >
                  {member.salaryPaid && <Check className="w-3.5 h-3.5" />}
                  <span>{member.salaryPaid ? 'Salary Paid' : 'Mark Salary Paid'}</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Add / Edit Staff Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="staff-form-title"
          onClick={() => setShowFormModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#161f2b] border border-slate-700/80 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id="staff-form-title"
                className="font-condensed font-extrabold uppercase text-lg tracking-wider text-white"
              >
                {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Close staff form"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="s-name" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Staff name
                </label>
                <input
                  id="s-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Trainer or staff name"
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="s-role" className="block text-[11px] text-slate-400 mb-1 font-medium">
                    Role
                  </label>
                  <input
                    id="s-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Head Coach, Reception..."
                    className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                  />
                </div>
                <div>
                  <label htmlFor="s-salary" className="block text-[11px] text-slate-400 mb-1 font-medium">
                    Monthly salary (₹)
                  </label>
                  <input
                    id="s-salary"
                    type="number"
                    min="0"
                    required
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#d8a24f] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="s-phone" className="block text-[11px] text-slate-400 mb-1 font-medium">
                  Phone number (optional)
                </label>
                <input
                  id="s-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full bg-[#0d131a] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#d8a24f]"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={salaryPaid}
                  onChange={(e) => setSalaryPaid(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-700 bg-[#0d131a] text-[#d8a24f] focus:ring-[#d8a24f]"
                />
                <span className="text-xs text-slate-200 font-medium">
                  Salary already paid for current cycle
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
                  {editingStaff ? 'Save Staff' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Staff Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Staff Member?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name} from staff & payroll? Their salary will be excluded from this cycle's bill.`
            : ''
        }
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (deleteTarget) onDeleteStaff(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
