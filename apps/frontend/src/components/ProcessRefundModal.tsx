import React, { useState } from 'react';
import { api } from '../lib/api';
import {
  ReturnDto,
  RefundDto,
  RefundPaymentMethod,
} from '@jewellery-erp/shared';
import {
  X,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Calendar,
  FileText,
} from 'lucide-react';

interface ProcessRefundModalProps {
  returnData: ReturnDto;
  onClose: () => void;
  onRefundSuccess: (refund: RefundDto) => void;
}

export const ProcessRefundModal: React.FC<ProcessRefundModalProps> = ({
  returnData,
  onClose,
  onRefundSuccess,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<RefundPaymentMethod>(RefundPaymentMethod.CASH);
  const [referenceNo, setReferenceNo] = useState('');
  const [remarks, setRemarks] = useState('');
  const [refundDate, setRefundDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        paymentMethod,
        referenceNo: referenceNo.trim() || undefined,
        remarks: remarks.trim() || undefined,
        refundDate: refundDate || undefined,
        amount: returnData.returnAmount,
      };

      const res = await api.post(`/api/v1/returns/${returnData.id}/refund`, payload);
      if (res.data?.success) {
        onRefundSuccess(res.data.data);
      } else {
        setError(res.data?.message || 'Failed to process refund');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error processing monetary refund');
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
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">Issue Monetary Refund</h3>
              <p className="text-[11px] text-slate-400">
                Return #{returnData.returnNumber} &bull; Invoice #{returnData.invoiceNumber || returnData.invoiceId.slice(0, 8)}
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
              <span className="text-slate-400">Authoritative Refund Amount:</span>
              <span className="font-bold font-mono text-base text-rose-400">
                ₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-800/80">
              Full settlement policy: exactly matches the authoritative returned goods value. Posts a REFUND DEBIT to customer ledger.
            </p>
          </div>

          {/* Payment Method */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Payment Method <span className="text-rose-400">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: RefundPaymentMethod.CASH, label: 'CASH' },
                { value: RefundPaymentMethod.CARD, label: 'CARD' },
                { value: RefundPaymentMethod.UPI, label: 'UPI' },
              ].map((method) => (
                <button
                  type="button"
                  key={method.value}
                  onClick={() => setPaymentMethod(method.value)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                    paymentMethod === method.value
                      ? 'bg-rose-500/10 border-rose-500/50 text-rose-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Refund Date</label>
              <input
                type="date"
                value={refundDate}
                onChange={(e) => setRefundDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Reference / Txn ID</label>
              <input
                type="text"
                placeholder={paymentMethod === 'CASH' ? 'Optional (voucher / note)' : 'e.g. UPI-TXN-123456'}
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          {/* Refund Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Refund Remarks <span className="text-[10px] text-slate-500 font-normal">(Stored in Refund.remarks; preserves original Return.remarks)</span>
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Paid in cash across the counter / GPay refund"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-500 resize-none"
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
              className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-900/20 disabled:opacity-50 flex items-center space-x-1.5 transition"
            >
              {loading ? (
                <span>Processing...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm Refund (₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })})</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
