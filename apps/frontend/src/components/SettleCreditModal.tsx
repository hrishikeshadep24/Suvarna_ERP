import React, { useState } from 'react';
import { api } from '../lib/api';
import { ReturnDto, ReturnSettlementDto } from '@jewellery-erp/shared';
import {
  X,
  Tag,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Info,
} from 'lucide-react';

interface SettleCreditModalProps {
  returnData: ReturnDto;
  onClose: () => void;
  onCreditSuccess: (settlement: ReturnSettlementDto) => void;
}

export const SettleCreditModal: React.FC<SettleCreditModalProps> = ({
  returnData,
  onClose,
  onCreditSuccess,
}) => {
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        remarks: remarks.trim() || undefined,
      };

      const res = await api.post(`/api/v1/returns/${returnData.id}/credit`, payload);
      if (res.data?.success) {
        onCreditSuccess(res.data.data);
      } else {
        setError(res.data?.message || 'Failed to settle as customer credit');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error settling customer credit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">Settle as Customer Credit</h3>
              <p className="text-[11px] text-slate-400">
                Return #{returnData.returnNumber} &bull; Retain value as store credit
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 rounded-xl p-3 text-xs flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer & Amount summary card */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Customer:</span>
              <span className="font-semibold text-slate-200">{returnData.customerName || 'Customer'}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Retained Credit Value:</span>
              <span className="font-bold font-mono text-base text-cyan-400">
                ₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Critical Financial Rule Advisory Box */}
          <div className="bg-cyan-950/20 border border-cyan-500/30 rounded-xl p-3.5 space-y-1.5 text-xs text-cyan-300/90">
            <div className="flex items-center space-x-2 text-cyan-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Zero Double-Counting Invariant</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              The return amount (₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}) was already credited to the customer&apos;s ledger upon return creation. Settling as Customer Credit marks this return as <strong className="text-cyan-300">CREDITED</strong>.
            </p>
            <p className="text-[10px] text-cyan-400/80 font-medium">
              &bull; No second ledger entry will be posted. The existing ledger credit remains the single source of truth.
            </p>
          </div>

          {/* Credit Settlement Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Settlement Remarks <span className="text-[10px] text-slate-500 font-normal">(Stored in Return.settlementRemarks; preserves original Return.remarks)</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Customer retained store credit for future gold pendant purchase next month"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 resize-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end space-x-2.5 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-slate-950 shadow-md shadow-cyan-900/20 disabled:opacity-50 flex items-center space-x-1.5 transition"
            >
              {loading ? (
                <span>Settling...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm Store Credit (₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })})</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
