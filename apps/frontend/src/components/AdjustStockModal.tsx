import React, { useState } from 'react';
import { api } from '../lib/api';
import { InventoryItemDto } from '@jewellery-erp/shared';
import {
  X,
  Sliders,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';

interface AdjustStockModalProps {
  item: InventoryItemDto;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdjustStockModal: React.FC<AdjustStockModalProps> = ({
  item,
  onClose,
  onSuccess,
}) => {
  const [adjustmentType, setAdjustmentType] = useState<
    'ADJUSTMENT_ADD' | 'ADJUSTMENT_REDUCE' | 'DAMAGED' | 'SCRAP_MELT'
  >('DAMAGED');
  const [reason, setReason] = useState('');
  const [quantityChange, setQuantityChange] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Adjustment reason is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.post('/api/v1/inventory/adjust', {
        inventoryItemId: item.id,
        adjustmentType,
        reason: reason.trim(),
        quantityChange: parseInt(quantityChange, 10) || 1,
      });

      if (res.data?.success) {
        onSuccess();
      } else {
        setError(res.data?.message || 'Failed to adjust stock');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || 'Error adjusting stock',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                Stock Adjustment
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Item: <span className="text-amber-400 font-mono">{item.itemCode}</span> ({item.categoryName})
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-red-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Adjustment Type
            </label>
            <select
              value={adjustmentType}
              onChange={(e) => setAdjustmentType(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="DAMAGED">Mark as Damaged</option>
              <option value="SCRAP_MELT">Send to Scrap / Melting</option>
              <option value="ADJUSTMENT_REDUCE">Manual Inventory Deduction</option>
              <option value="ADJUSTMENT_ADD">Manual Stock Addition</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Reason / Explanation *
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Clasp damaged during customer showcase; sent to workshop for repair or melting..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center space-x-2 px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow transition-all disabled:opacity-50"
            >
              {loading ? (
                <span>Adjusting...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Adjustment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
