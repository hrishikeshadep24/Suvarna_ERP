import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  ReturnDto,
  RefundDto,
  ReturnSettlementDto,
  ReturnSettlementStatus,
} from '@jewellery-erp/shared';
import { ProcessRefundModal } from './ProcessRefundModal';
import { SettleCreditModal } from './SettleCreditModal';
import {
  X,
  FileText,
  CornerDownLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Tag,
  ShieldAlert,
  ShieldCheck,
  User,
  Calendar,
  AlertCircle,
  Hash,
  Scale,
  RefreshCw,
} from 'lucide-react';

interface ReturnDetailsModalProps {
  returnId: string;
  onClose: () => void;
  onSettled?: () => void;
}

export const ReturnDetailsModal: React.FC<ReturnDetailsModalProps> = ({
  returnId,
  onClose,
  onSettled,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [returnData, setReturnData] = useState<ReturnDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Settlement child modals
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [creditModalOpen, setCreditModalOpen] = useState(false);

  const fetchReturnDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/v1/returns/${returnId}`);
      if (res.data?.success) {
        setReturnData(res.data.data);
      } else {
        setError('Failed to load return details');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error fetching return details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturnDetails();
  }, [returnId]);

  const handleRefundSuccess = (refund: RefundDto) => {
    setRefundModalOpen(false);
    fetchReturnDetails();
    if (onSettled) onSettled();
  };

  const handleCreditSuccess = (settlement: ReturnSettlementDto) => {
    setCreditModalOpen(false);
    fetchReturnDetails();
    if (onSettled) onSettled();
  };

  const getSettlementBadge = (status: string) => {
    switch (status) {
      case ReturnSettlementStatus.REFUNDED:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <CreditCard className="w-3 h-3" />
            <span>REFUNDED</span>
          </span>
        );
      case ReturnSettlementStatus.CREDITED:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Tag className="w-3 h-3" />
            <span>STORE CREDIT</span>
          </span>
        );
      case ReturnSettlementStatus.UNSETTLED:
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <Clock className="w-3 h-3" />
            <span>UNSETTLED</span>
          </span>
        );
    }
  };

  const getConditionBadge = (condition?: string | null) => {
    switch (condition) {
      case 'INTACT':
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">INTACT</span>;
      case 'DAMAGED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">DAMAGED</span>;
      case 'ALTERED':
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">ALTERED</span>;
      case 'SCRAP':
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">SCRAP</span>;
      default:
        return <span className="text-[10px] text-slate-500">{condition || '—'}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl space-y-6 text-slate-200 my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <CornerDownLeft className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-slate-100">
                  {returnData ? `Return #${returnData.returnNumber}` : 'Return Details'}
                </h2>
                {returnData && getSettlementBadge(returnData.settlementStatus)}
              </div>
              <p className="text-xs text-slate-400">
                Authoritative physical jewellery return audit snapshot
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

        {/* Loading / Error state */}
        {loading && (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin text-amber-500" />
            <span className="text-xs">Loading return audit details...</span>
          </div>
        )}

        {error && (
          <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 rounded-xl p-4 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Loaded Content */}
        {!loading && returnData && (
          <div className="space-y-5">
            {/* Top Cards: Customer & Invoice & Total */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Customer</span>
                <p className="text-sm font-bold text-slate-100">{returnData.customerName || 'Registered Customer'}</p>
                <p className="text-[10px] text-slate-500 font-mono truncate" title={returnData.customerId}>
                  ID: {returnData.customerId}
                </p>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Original Invoice</span>
                <p className="text-sm font-bold text-slate-100 font-mono">
                  #{returnData.invoiceNumber || returnData.invoiceId.slice(0, 8)}
                </p>
                <p className="text-[10px] text-slate-500 font-mono truncate" title={returnData.invoiceId}>
                  UUID: {returnData.invoiceId}
                </p>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Return Value</span>
                <p className="text-base font-bold font-mono text-indigo-400">
                  ₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-slate-500">
                  Credited to ledger on {new Date(returnData.returnDate).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>

            {/* Returned Items Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Returned Physical Jewellery Pieces ({returnData.items?.length || 0})
              </h4>
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-3.5 py-2">Item Description</th>
                      <th className="px-3.5 py-2 text-center">Condition</th>
                      <th className="px-3.5 py-2 text-right">Physical Weight</th>
                      <th className="px-3.5 py-2 text-right">Returned Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {returnData.items && returnData.items.length > 0 ? (
                      returnData.items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-900/40">
                          <td className="px-3.5 py-2.5 font-sans font-medium text-slate-200">
                            <div>{item.description}</div>
                            {item.reason && <div className="text-[10px] text-slate-500 italic mt-0.5">{item.reason}</div>}
                          </td>
                          <td className="px-3.5 py-2.5 text-center">{getConditionBadge(item.condition)}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono text-slate-300">
                            {item.returnWeight !== null && item.returnWeight !== undefined
                              ? `${item.returnWeight.toFixed(3)}g`
                              : '—'}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-bold text-slate-100">
                            ₹{item.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-3.5 py-4 text-center text-slate-500 font-sans text-xs">
                          No item records attached
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Audit Notes & Reason */}
            <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-slate-400">Return Reason:</span>
                  <span className="font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700">
                    {returnData.reason}
                  </span>
                </div>
                <div className="text-slate-500 text-[11px]">
                  Created by <strong className="text-slate-400">{returnData.createdByName || 'Staff/Admin'}</strong> on{' '}
                  {new Date(returnData.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Physical Return Remarks (Immutable Audit):</span>
                <p className="text-slate-300 italic bg-slate-900/60 p-2.5 rounded-lg border border-slate-800 text-[11px] leading-relaxed">
                  {returnData.remarks || 'No remarks provided during return creation.'}
                </p>
              </div>
            </div>

            {/* Settlement Status & Action Section */}
            <div className="border-t border-slate-800 pt-4">
              {returnData.settlementStatus === ReturnSettlementStatus.UNSETTLED && (
                <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2 text-amber-400 font-semibold text-xs">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>Settlement Pending</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        The returned value of <strong className="text-amber-300">₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong> is currently credited to the customer&apos;s ledger account. Settle this return either by paying out a monetary refund or locking it as customer store credit.
                      </p>
                    </div>
                  </div>

                  {/* Role-based action controls */}
                  {isAdmin ? (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-500/20">
                      <button
                        onClick={() => setRefundModalOpen(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-900/20 flex items-center space-x-1.5 transition"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Issue Monetary Refund</span>
                      </button>

                      <button
                        onClick={() => setCreditModalOpen(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-slate-950 shadow-md shadow-cyan-900/20 flex items-center space-x-1.5 transition"
                      >
                        <Tag className="w-3.5 h-3.5" />
                        <span>Settle as Customer Store Credit</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 flex items-center space-x-1.5 pt-2 border-t border-amber-500/20">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Settlement actions (Refund / Store Credit) require ADMIN credentials.</span>
                    </div>
                  )}
                </div>
              )}

              {returnData.settlementStatus === ReturnSettlementStatus.REFUNDED && (
                <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-rose-400 font-bold">
                      <CreditCard className="w-4 h-4" />
                      <span>Monetary Refund Paid</span>
                    </div>
                    {returnData.refund?.refundNumber && (
                      <span className="font-mono font-bold text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
                        {returnData.refund.refundNumber}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-rose-500/20">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Amount</span>
                      <span className="font-mono font-bold text-slate-100">
                        ₹{(returnData.refund?.amount ?? returnData.returnAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Payment Method</span>
                      <span className="font-semibold text-rose-300">{returnData.refund?.paymentMethod || 'CASH'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Reference No</span>
                      <span className="font-mono text-slate-300">{returnData.refund?.referenceNo || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Settled By</span>
                      <span className="text-slate-300">{returnData.settledByName || 'Admin'}</span>
                    </div>
                  </div>

                  {returnData.refund?.remarks && (
                    <div className="pt-2 border-t border-rose-500/10">
                      <span className="text-[10px] text-slate-400 block">Refund Remarks:</span>
                      <p className="text-slate-300 italic">{returnData.refund.remarks}</p>
                    </div>
                  )}

                  <p className="text-[10px] text-slate-500 pt-1">
                    &bull; Posted a REFUND DEBIT ledger entry on the customer&apos;s account.
                  </p>
                </div>
              )}

              {returnData.settlementStatus === ReturnSettlementStatus.CREDITED && (
                <div className="bg-cyan-950/20 border border-cyan-500/30 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-cyan-400 font-bold">
                      <Tag className="w-4 h-4" />
                      <span>Settled as Customer Store Credit</span>
                    </div>
                    <span className="text-[10px] text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30 font-semibold">
                      Authoritative Ledger Credit
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-cyan-500/20">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Credit Value</span>
                      <span className="font-mono font-bold text-cyan-300">
                        ₹{returnData.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Settled Date</span>
                      <span className="text-slate-300">
                        {returnData.settledAt ? new Date(returnData.settledAt).toLocaleDateString('en-IN') : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Settled By</span>
                      <span className="text-slate-300">{returnData.settledByName || 'Admin'}</span>
                    </div>
                  </div>

                  {returnData.settlementRemarks && (
                    <div className="pt-2 border-t border-cyan-500/10">
                      <span className="text-[10px] text-slate-400 block">Credit Settlement Remarks:</span>
                      <p className="text-slate-300 italic">{returnData.settlementRemarks}</p>
                    </div>
                  )}

                  <p className="text-[10px] text-slate-500 pt-1">
                    &bull; Zero double-counting invariant: The return value remains active on the customer&apos;s ledger for future purchases. No duplicate entry was created.
                  </p>
                </div>
              )}
            </div>

            {/* Footer close */}
            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Child settlement modals */}
        {refundModalOpen && returnData && (
          <ProcessRefundModal
            returnData={returnData}
            onClose={() => setRefundModalOpen(false)}
            onRefundSuccess={handleRefundSuccess}
          />
        )}

        {creditModalOpen && returnData && (
          <SettleCreditModal
            returnData={returnData}
            onClose={() => setCreditModalOpen(false)}
            onCreditSuccess={handleCreditSuccess}
          />
        )}
      </div>
    </div>
  );
};
