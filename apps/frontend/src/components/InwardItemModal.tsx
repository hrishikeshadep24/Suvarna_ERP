import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import {
  SupplierDto,
  InventoryItemDto,
  CategoryDto,
} from '@jewellery-erp/shared';
import {
  X,
  Boxes,
  Tag,
  Scale,
  Coins,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface InwardItemModalProps {
  onClose: () => void;
  onSuccess: (item: InventoryItemDto) => void;
}

export const InwardItemModal: React.FC<InwardItemModalProps> = ({
  onClose,
  onSuccess,
}) => {
  const [itemCode, setItemCode] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [metalType, setMetalType] = useState('GOLD');
  const [purity, setPurity] = useState('22K');
  const [hsnCode, setHsnCode] = useState('7113');
  const [description, setDescription] = useState('');
  const [designStyle, setDesignStyle] = useState('');

  // Weights
  const [grossWeight, setGrossWeight] = useState<string>('');
  const [stoneWeight, setStoneWeight] = useState<string>('0');
  const [stoneCarat, setStoneCarat] = useState<string>('0');
  const [netWeight, setNetWeight] = useState<string>('');

  // Costs (Specific Identification)
  const [metalCostPerGram, setMetalCostPerGram] = useState<string>('');
  const [makingChargeCost, setMakingChargeCost] = useState<string>('0');
  const [stoneCost, setStoneCost] = useState<string>('0');
  const [supplierId, setSupplierId] = useState<string>('');

  // Dropdown data
  const [suppliers, setSuppliers] = useState<SupplierDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load suppliers and categories
    api.get('/api/v1/inventory/suppliers')
      .then((res) => {
        if (res.data?.success) setSuppliers(res.data.data);
      })
      .catch(() => {});

    api.get('/api/v1/categories')
      .then((res) => {
        if (res.data?.success) setCategories(res.data.data);
      })
      .catch(() => {});
  }, []);

  // Auto-calculate Net Weight when Gross or Stone Weight changes
  const handleGrossWeightChange = (val: string) => {
    setGrossWeight(val);
    const g = parseFloat(val) || 0;
    const s = parseFloat(stoneWeight) || 0;
    const computedNet = Math.max(0, g - s);
    setNetWeight(computedNet ? computedNet.toFixed(3) : '');
  };

  const handleStoneWeightChange = (val: string) => {
    setStoneWeight(val);
    const g = parseFloat(grossWeight) || 0;
    const s = parseFloat(val) || 0;
    const computedNet = Math.max(0, g - s);
    setNetWeight(computedNet ? computedNet.toFixed(3) : '');
  };

  // Compute Total Cost preview
  const estimatedCost = (() => {
    const net = parseFloat(netWeight) || 0;
    const rate = parseFloat(metalCostPerGram) || 0;
    const labor = parseFloat(makingChargeCost) || 0;
    const stone = parseFloat(stoneCost) || 0;
    return (net * rate) + labor + stone;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Description is required');
      return;
    }
    if (!categoryName.trim()) {
      setError('Category name is required');
      return;
    }
    const parsedGross = parseFloat(grossWeight);
    const parsedNet = parseFloat(netWeight);
    if (isNaN(parsedGross) || parsedGross <= 0) {
      setError('Valid gross weight is required');
      return;
    }
    if (isNaN(parsedNet) || parsedNet <= 0) {
      setError('Valid net weight is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: any = {
        itemCode: itemCode.trim() || undefined,
        categoryName: categoryName.trim(),
        metalType,
        purity,
        hsnCode: hsnCode.trim() || '7113',
        description: description.trim(),
        designStyle: designStyle.trim() || undefined,
        grossWeight: parsedGross,
        stoneWeight: parseFloat(stoneWeight) || 0,
        stoneCarat: parseFloat(stoneCarat) || 0,
        netWeight: parsedNet,
        quantity: 1,
        metalCostPerGram: parseFloat(metalCostPerGram) || 0,
        makingChargeCost: parseFloat(makingChargeCost) || 0,
        stoneCost: parseFloat(stoneCost) || 0,
        supplierId: supplierId || undefined,
      };

      const matchedCat = categories.find((c) => c.name.toLowerCase() === categoryName.trim().toLowerCase());
      if (matchedCat) {
        payload.categoryId = matchedCat.id;
      }

      const res = await api.post('/api/v1/inventory/items', payload);
      if (res.data?.success) {
        onSuccess(res.data.data);
      } else {
        setError(res.data?.message || 'Failed to inward inventory item');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Error inwarding inventory item');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                Inward New Jewellery Item
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Generate tag and record supplier purchase cost for Specific Identification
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-red-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Tag & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tag Number (Optional)
              </label>
              <input
                type="text"
                placeholder="Auto: TAG-YYYY-NNNN"
                value={itemCode}
                onChange={(e) => setItemCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Category *
              </label>
              <input
                type="text"
                list="category-suggestions"
                placeholder="e.g. Gold Bangles 22K"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
              <datalist id="category-suggestions">
                {categories.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Supplier
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="">-- Direct Purchase / Untracked --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.supplierCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description & Style */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Item Description *
              </label>
              <input
                type="text"
                placeholder="e.g. Traditional Temple Design Kada Bangle"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Design / Style
              </label>
              <input
                type="text"
                placeholder="e.g. Antique / Handcrafted"
                value={designStyle}
                onChange={(e) => setDesignStyle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Metal & Purity */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Metal
              </label>
              <select
                value={metalType}
                onChange={(e) => setMetalType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="GOLD">Gold</option>
                <option value="SILVER">Silver</option>
                <option value="PLATINUM">Platinum</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Purity
              </label>
              <select
                value={purity}
                onChange={(e) => setPurity(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="22K">22K (916)</option>
                <option value="24K">24K (999)</option>
                <option value="18K">18K (750)</option>
                <option value="14K">14K (585)</option>
                <option value="925">925 Silver</option>
                <option value="999">999 Silver</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Gross Wt (g) *
              </label>
              <input
                type="number"
                step="0.001"
                placeholder="0.000"
                value={grossWeight}
                onChange={(e) => handleGrossWeightChange(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Net Wt (g) *
              </label>
              <input
                type="number"
                step="0.001"
                placeholder="0.000"
                value={netWeight}
                onChange={(e) => setNetWeight(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-400 font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Supplier Costing Attributes (Specific Identification) */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Purchase Costing (Specific Identification)
              </span>
              <span className="text-xs text-slate-400">
                Recorded for accurate Gross Profit & COGS
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Metal Cost Rate (₹/g)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 6200"
                  value={metalCostPerGram}
                  onChange={(e) => setMetalCostPerGram(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Making / Labor Cost (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 2500"
                  value={makingChargeCost}
                  onChange={(e) => setMakingChargeCost(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Stone / Gem Cost (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 0"
                  value={stoneCost}
                  onChange={(e) => setStoneCost(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Estimated Total Purchase Cost Preview */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-800 text-xs">
              <span className="text-slate-400">Calculated Inward Cost (COGS):</span>
              <span className="text-sm font-bold text-emerald-400 font-mono">
                ₹{estimatedCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Footer Buttons */}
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
                <span>Generating Tag & Saving...</span>
              ) : (
                <>
                  <Tag className="w-4 h-4" />
                  <span>Inward Item</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
