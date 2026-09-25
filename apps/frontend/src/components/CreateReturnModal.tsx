import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import {
  InvoiceReturnableDto,
  InvoiceReturnableItemDto,
  ReturnDto,
  ReturnReason,
  ReturnItemCondition,
} from '@jewellery-erp/shared';
import {
  X,
  Search,
  CornerDownLeft,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileText,
  User,
  Scale,
  RefreshCw,
} from 'lucide-react';

interface CreateReturnModalProps {
  initialInvoiceId?: string;
  onClose: () => void;
  onReturnCreated: (createdReturn: ReturnDto) => void;
}

interface SelectedItemConfig {
  condition: ReturnItemCondition;
  returnWeight: string; // string for input control, parsed before submission
  reason: string;
}

export const CreateReturnModal: React.FC<CreateReturnModalProps> = ({
  initialInvoiceId = '',
  onClose,
  onReturnCreated,
}) => {
  const [invoiceIdInput, setInvoiceIdInput] = useState(initialInvoiceId);
  const [invoiceData, setInvoiceData] = useState<InvoiceReturnableDto | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  // Return level fields
  const [returnReason, setReturnReason] = useState<ReturnReason>(ReturnReason.DEFECTIVE);
  const [returnRemarks, setReturnRemarks] = useState('');
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);

  // Selected items: map of invoiceItemId -> config
  const [selectedItems, setSelectedItems] = useState<Map<string, SelectedItemConfig>>(new Map());

  // Form submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchInvoiceReturnable = async (id: string) => {
    if (!id.trim()) {
      setInvoiceError('Please enter an Invoice UUID');
      return;
    }

    setLoadingInvoice(true);
    setInvoiceError(null);
    setInvoiceData(null);
    setSelectedItems(new Map());

    try {
      const res = await api.get(`/api/v1/invoices/${id.trim()}/returnable`);
      if (res.data?.success) {
        setInvoiceData(res.data.data);
      } else {
        setInvoiceError('Failed to inspect invoice');
      }
    } catch (err: any) {
      setInvoiceError(
        err.response?.data?.message || 'Invoice not found or invalid. Please provide a valid Invoice UUID.',
      );
    } finally {
      setLoadingInvoice(false);
    }
  };

  useEffect(() => {
    if (initialInvoiceId) {
      fetchInvoiceReturnable(initialInvoiceId);
    }
  }, [initialInvoiceId]);

  const toggleItemSelection = (item: InvoiceReturnableItemDto) => {
    if (item.hasBeenReturned || item.remainingReturnableAmount <= 0) return;

    setSelectedItems((prev) => {
      const next = new Map(prev);
      if (next.has(item.invoiceItemId)) {
        next.delete(item.invoiceItemId);
      } else {
        next.set(item.invoiceItemId, {
          condition: ReturnItemCondition.DAMAGED,
          returnWeight: item.grossWeight ? item.grossWeight.toString() : '',
          reason: '',
        });
      }
      return next;
    });
  };

  const updateItemConfig = (invoiceItemId: string, field: keyof SelectedItemConfig, value: any) => {
    setSelectedItems((prev) => {
      const next = new Map(prev);
      const existing = next.get(invoiceItemId);
      if (existing) {
        next.set(invoiceItemId, { ...existing, [field]: value });
      }
      return next;
    });
  };

  // Authoritative total return amount calculated strictly by summing backend remainingReturnableAmounts
  const totalReturnAmount = invoiceData
    ? invoiceData.items
        .filter((item) => selectedItems.has(item.invoiceItemId))
        .reduce((sum, item) => sum + item.remainingReturnableAmount, 0)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceData) return;

    if (selectedItems.size === 0) {
      setSubmitError('Please select at least one eligible item to return.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const itemsPayload = invoiceData.items
        .filter((item) => selectedItems.has(item.invoiceItemId))
        .map((item) => {
          const cfg = selectedItems.get(item.invoiceItemId)!;
          const parsedWeight = cfg.returnWeight.trim() !== '' ? parseFloat(cfg.returnWeight) : null;

          return {
            invoiceItemId: item.invoiceItemId,
            // CRITICAL: Return amount is authoritative from backend remainingReturnableAmount, not user-typed
            returnAmount: item.remainingReturnableAmount,
            returnWeight: parsedWeight !== null && !isNaN(parsedWeight) && parsedWeight >= 0 ? parsedWeight : undefined,
            condition: cfg.condition,
            reason: cfg.reason.trim() || undefined,
          };
        });

      const payload = {
        invoiceId: invoiceData.invoiceId,
        customerId: invoiceData.customerId!,
        reason: returnReason,
        remarks: returnRemarks.trim() || undefined,
        returnDate: returnDate || undefined,
        items: itemsPayload,
      };

      const res = await api.post('/api/v1/returns', payload);
      if (res.data?.success) {
        onReturnCreated(res.data.data);
      } else {
        setSubmitError(res.data?.message || 'Failed to create return');
      }
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || 'Error creating jewellery return');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl space-y-6 text-slate-200 my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <CornerDownLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Initiate Jewellery Return</h2>
              <p className="text-xs text-slate-400">
                Authoritative physical return against an active customer sales invoice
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

        {/* Step 1: Invoice UUID Lookup Bar */}
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
          <label className="text-xs font-semibold text-slate-300 block">
            Target Sales Invoice UUID <span className="text-amber-500">*</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
              value={invoiceIdInput}
              onChange={(e) => setInvoiceIdInput(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => fetchInvoiceReturnable(invoiceIdInput)}
              disabled={loadingInvoice || !invoiceIdInput.trim()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center space-x-1.5 disabled:opacity-50 transition"
            >
              {loadingInvoice ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              <span>Inspect Invoice</span>
            </button>
          </div>
          <p className="text-[10px] text-slate-500">
            Tip: You can also initiate returns directly from the customer ledger by clicking &quot;Return Items&quot; on any sales invoice entry.
          </p>

          {invoiceError && (
            <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 rounded-xl p-3 text-xs flex items-center space-x-2 mt-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{invoiceError}</span>
            </div>
          )}
        </div>

        {/* Invoice Returnable Inspection Card */}
        {invoiceData && (
          <div className="space-y-5">
            {/* Invoice summary info */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Customer</span>
                  <span className="text-sm font-bold text-slate-100">{invoiceData.customerName}</span>
                  {invoiceData.customerPhone && (
                    <span className="text-xs text-slate-400 font-mono ml-2">({invoiceData.customerPhone})</span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Invoice Number</span>
                  <span className="text-sm font-mono font-bold text-amber-400">#{invoiceData.invoiceNumber}</span>
                  <span className="text-[11px] text-slate-400 block">
                    {new Date(invoiceData.invoiceDate).toLocaleDateString('en-IN')} &bull; v{invoiceData.version}
                  </span>
                </div>
              </div>

              {/* Financial snapshot metrics */}
              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Net Invoice Amount</span>
                  <span className="font-mono font-bold text-slate-200">
                    ₹{invoiceData.invoiceNetAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Already Returned</span>
                  <span className="font-mono font-bold text-slate-400">
                    ₹{invoiceData.totalAlreadyReturned.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Remaining Returnable</span>
                  <span className="font-mono font-bold text-emerald-400">
                    ₹{invoiceData.remainingReturnableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Ineligibility Warning */}
              {!invoiceData.isEligibleForReturn && (
                <div className="bg-rose-950/30 border border-rose-500/30 text-rose-300 rounded-xl p-3.5 text-xs flex items-start space-x-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold">Invoice Ineligible for Return</strong>
                    <span className="text-[11px] text-rose-300/90 leading-relaxed">
                      {invoiceData.ineligibilityReason || 'This invoice version cannot accept returns.'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Item Selection Table */}
            {invoiceData.isEligibleForReturn && (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Select Item(s) to Return ({invoiceData.items.length})
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      Single return policy: One jewellery item may be returned only once
                    </span>
                  </div>

                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                        <tr>
                          <th className="px-3 py-2 w-10 text-center">Select</th>
                          <th className="px-3 py-2">Item Description</th>
                          <th className="px-3 py-2 text-right">Original Value</th>
                          <th className="px-3 py-2 text-right">Returnable Value</th>
                          <th className="px-3 py-2 text-center">Eligibility</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        {invoiceData.items.map((item) => {
                          const isSelected = selectedItems.has(item.invoiceItemId);
                          const isUnavailable = item.hasBeenReturned || item.remainingReturnableAmount <= 0;

                          return (
                            <React.Fragment key={item.invoiceItemId}>
                              <tr
                                className={`transition-colors ${
                                  isUnavailable
                                    ? 'opacity-40 bg-slate-950/60 cursor-not-allowed'
                                    : isSelected
                                    ? 'bg-amber-500/10'
                                    : 'hover:bg-slate-900/40 cursor-pointer'
                                }`}
                                onClick={() => !isUnavailable && toggleItemSelection(item)}
                              >
                                <td className="px-3 py-2.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    disabled={isUnavailable}
                                    onChange={() => !isUnavailable && toggleItemSelection(item)}
                                    className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-amber-500"
                                  />
                                </td>
                                <td className="px-3 py-2.5 font-sans font-medium text-slate-200">
                                  <div>{item.description}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">
                                    Gross: {item.grossWeight}g &bull; Net: {item.netWeight}g
                                    {item.categoryName ? ` &bull; ${item.categoryName}` : ''}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono text-slate-400">
                                  ₹{item.totalItemAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-400">
                                  ₹{item.remainingReturnableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </td>
                                <td className="px-3 py-2.5 text-center">
                                  {item.hasBeenReturned ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-500 border border-slate-700">
                                      Already Returned
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                      Eligible
                                    </span>
                                  )}
                                </td>
                              </tr>

                              {/* Item customization sub-form if selected */}
                              {isSelected && (
                                <tr className="bg-slate-950/80 border-b border-amber-500/30">
                                  <td colSpan={5} className="p-3.5 pl-10 space-y-3 font-sans">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                      {/* Return Value (Authoritative Read-Only) */}
                                      <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-300 block">
                                          Authoritative Return Value (Read-Only)
                                        </label>
                                        <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono font-bold text-amber-400">
                                          ₹{item.remainingReturnableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                        </div>
                                      </div>

                                      {/* Physical Return Weight */}
                                      <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-300 block">
                                          Physical Received Weight (g)
                                        </label>
                                        <input
                                          type="number"
                                          step="0.001"
                                          min="0"
                                          placeholder="e.g. 8.450"
                                          value={selectedItems.get(item.invoiceItemId)?.returnWeight || ''}
                                          onChange={(e) =>
                                            updateItemConfig(item.invoiceItemId, 'returnWeight', e.target.value)
                                          }
                                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                                        />
                                      </div>

                                      {/* Condition */}
                                      <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-300 block">
                                          Physical Condition
                                        </label>
                                        <select
                                          value={selectedItems.get(item.invoiceItemId)?.condition}
                                          onChange={(e) =>
                                            updateItemConfig(item.invoiceItemId, 'condition', e.target.value)
                                          }
                                          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                                        >
                                          <option value={ReturnItemCondition.DAMAGED}>DAMAGED</option>
                                          <option value={ReturnItemCondition.INTACT}>INTACT</option>
                                          <option value={ReturnItemCondition.ALTERED}>ALTERED</option>
                                          <option value={ReturnItemCondition.SCRAP}>SCRAP</option>
                                        </select>
                                      </div>
                                    </div>

                                    {/* Item Note */}
                                    <div className="space-y-1">
                                      <label className="text-[11px] font-semibold text-slate-400 block">
                                        Item Return Reason / Defect Details
                                      </label>
                                      <input
                                        type="text"
                                        placeholder="e.g. Clasp lock broken / Stone missing from setting"
                                        value={selectedItems.get(item.invoiceItemId)?.reason || ''}
                                        onChange={(e) =>
                                          updateItemConfig(item.invoiceItemId, 'reason', e.target.value)
                                        }
                                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                                      />
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Overall Return Parameters */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Return Audit Metadata
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300">
                        Primary Return Reason <span className="text-amber-500">*</span>
                      </label>
                      <select
                        value={returnReason}
                        onChange={(e) => setReturnReason(e.target.value as ReturnReason)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      >
                        <option value={ReturnReason.DEFECTIVE}>DEFECTIVE (Physical flaw / breakage)</option>
                        <option value={ReturnReason.SIZE_FIT}>SIZE_FIT (Incorrect size / fit)</option>
                        <option value={ReturnReason.CHANGED_MIND}>CHANGED_MIND (Customer preference changed)</option>
                        <option value={ReturnReason.DISSATISFIED}>DISSATISFIED (Customer dissatisfied with piece)</option>
                        <option value={ReturnReason.EXCHANGE_INTENT}>EXCHANGE_INTENT (Customer intends to exchange)</option>
                        <option value={ReturnReason.BILLING_CORRECTION}>BILLING_CORRECTION (Billing correction)</option>
                        <option value={ReturnReason.OTHER}>OTHER (Other reason)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300">Return Date</label>
                      <input
                        type="date"
                        value={returnDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">
                      Physical Return Remarks <span className="text-[10px] text-slate-500 font-normal">(Preserved immutably in Return.remarks)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Customer brought gold necklace back; clasp spring defective."
                      value={returnRemarks}
                      onChange={(e) => setReturnRemarks(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500 resize-none"
                    />
                  </div>
                </div>

                {/* Error Banner */}
                {submitError && (
                  <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 rounded-xl p-3 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Submit Action Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
                  <div className="text-xs">
                    <span className="text-slate-400">Total Return Value: </span>
                    <span className="font-mono font-bold text-base text-amber-400">
                      ₹{totalReturnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[11px] text-slate-500 ml-2">({selectedItems.size} items selected)</span>
                  </div>

                  <div className="flex items-center space-x-2.5">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={submitting || selectedItems.size === 0}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-950/30 disabled:opacity-50 flex items-center space-x-1.5 transition"
                    >
                      {submitting ? (
                        <span>Processing Return...</span>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Submit Return (Credit ₹{totalReturnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })})</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
