import React, { useState } from 'react';
import { api } from '../lib/api';
import { CustomerDto, CustomerLedgerEntryDto, CreateAdjustmentInput } from '@jewellery-erp/shared';
import { X, ArrowRightLeft, AlertTriangle, AlertCircle, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface CreateAdjustmentModalProps {
  customer: CustomerDto;
  currentBalance: number;
  onClose: () => void;
  onAdjustmentCreated: (entry: CustomerLedgerEntryDto) => void;
}

export const CreateAdjustmentModal: React.FC<CreateAdjustmentModalProps> = ({
  customer,
  currentBalance,
  onClose,
  onAdjustmentCreated,
}) => {
  const [type, setType] = useState<'DEBIT' | 'CREDIT'>('DEBIT');
  const [amount, setAmount] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = parseFloat(amount);
  const isValidAmount = !isNaN(parsedAmount) && parsedAmount > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidAmount) {
      setError('Adjustment amount must be a positive numeric value strictly greater than zero.');
      return;
    }

    if (!reason.trim()) {
      setError('Adjustment reason is mandatory.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateAdjustmentInput = {
        type,
        amount: parsedAmount,
        reason: reason.trim(),
        remarks: remarks.trim() ? remarks.trim() : undefined,
      };

      const res = await api.post(`/api/v1/customers/${customer.id}/adjustments`, payload);
      if (res.data?.success) {
        onAdjustmentCreated(res.data.data);
      } else {
        setError(res.data?.message || 'Failed to record adjustment');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Server error occurred while creating financial adjustment',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 my-6 text-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Create Financial Adjustment</h2>
              <p className="text-xs text-slate-400">
                Customer: <strong className="text-slate-200">{customer.name}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Balance Snapshot Card */}
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500 uppercase tracking-wider text-[10px] block font-semibold">
              Current Authoritative Balance
            </span>
            <span
              className={`text-base font-mono font-bold ${
                currentBalance > 0
                  ? 'text-amber-400'
                  : currentBalance < 0
                  ? 'text-emerald-400'
                  : 'text-slate-300'
              }`}
            >
              ₹{Math.abs(currentBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
              currentBalance > 0
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : currentBalance < 0
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {currentBalance > 0
              ? 'Customer Owes Shop'
              : currentBalance < 0
              ? 'Customer Has Credit'
              : 'Zero Balance (Settled)'}
          </span>
        </div>

        {error && (
          <div className="flex items-center space-x-2 p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Direction Selector */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">
              Adjustment Direction <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex flex-col p-3 rounded-xl border cursor-pointer transition-all ${
                  type === 'DEBIT'
                    ? 'bg-amber-500/10 border-amber-500/50 text-slate-100 ring-1 ring-amber-500/30'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="adjustmentType"
                    value="DEBIT"
                    checked={type === 'DEBIT'}
                    onChange={() => setType('DEBIT')}
                    className="accent-amber-500"
                  />
                  <span className="font-bold text-amber-400 flex items-center gap-1">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    DEBIT (+)
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 pl-5">
                  Customer owes more / reduces store credit
                </span>
              </label>

              <label
                className={`flex flex-col p-3 rounded-xl border cursor-pointer transition-all ${
                  type === 'CREDIT'
                    ? 'bg-emerald-500/10 border-emerald-500/50 text-slate-100 ring-1 ring-emerald-500/30'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    name="adjustmentType"
                    value="CREDIT"
                    checked={type === 'CREDIT'}
                    onChange={() => setType('CREDIT')}
                    className="accent-emerald-500"
                  />
                  <span className="font-bold text-emerald-400 flex items-center gap-1">
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    CREDIT (-)
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 pl-5">
                  Reduces customer receivable / increases store credit
                </span>
              </label>
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Adjustment Amount (₹) <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-500 font-mono font-bold">₹</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                className="w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 font-mono focus:outline-none focus:border-purple-500/60"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Must be strictly greater than zero. Direction is controlled by DEBIT / CREDIT above.
            </p>
          </div>

          {/* Reason (Mandatory free-text) */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Reason <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Making charge discrepancy, Rounding correction, Goodwill waiver"
              required
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-purple-500/60"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Mandatory audit explanation. This will be recorded directly on the ledger entry.
            </p>
          </div>

          {/* Remarks (Optional) */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Additional Remarks <span className="text-slate-500">(Optional)</span>
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional supporting notes or reference details..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-purple-500/60 resize-none"
            />
          </div>

          {/* Dynamic Financial Impact Preview (No React-calculated fake balance) */}
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex items-center space-x-1.5 text-purple-400 font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Financial Impact Preview</span>
            </div>
            <div className="text-slate-300">
              {isValidAmount ? (
                type === 'DEBIT' ? (
                  <p>
                    Posting a <strong className="text-amber-400">DEBIT</strong> of{' '}
                    <strong className="text-slate-100 font-mono">
                      ₹{parsedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </strong>
                    : Customer balance will <span className="text-amber-400 font-semibold">increase</span> by ₹
                    {parsedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}.
                  </p>
                ) : (
                  <p>
                    Posting a <strong className="text-emerald-400">CREDIT</strong> of{' '}
                    <strong className="text-slate-100 font-mono">
                      ₹{parsedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </strong>
                    : Customer balance will <span className="text-emerald-400 font-semibold">decrease</span> by ₹
                    {parsedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                    (or customer store credit will increase).
                  </p>
                )
              ) : (
                <p className="text-slate-500 italic">Enter a valid amount to see financial effect.</p>
              )}
            </div>
            <p className="text-[10px] text-slate-500">
              * The resulting chronological running balance is calculated authoritatively by the backend upon posting.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !isValidAmount || !reason.trim()}
              className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 flex items-center space-x-1.5"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>{submitting ? 'Recording Adjustment...' : 'Confirm & Post Adjustment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
