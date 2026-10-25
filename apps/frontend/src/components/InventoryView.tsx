import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import {
  InventoryItemDto,
  InventorySummaryDto,
  SupplierDto,
  StockMovementDto,
  ExpenseDto,
  ExpenseSummaryDto,
} from '@jewellery-erp/shared';
import {
  Boxes,
  Tag,
  Scale,
  Coins,
  Truck,
  History,
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Sliders,
  Calendar,
  Layers,
  X,
  Download,
} from 'lucide-react';
import { InwardItemModal } from './InwardItemModal';
import { AdjustStockModal } from './AdjustStockModal';
import { CreateExpenseModal } from './CreateExpenseModal';

export const InventoryView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<
    'items' | 'suppliers' | 'movements' | 'expenses'
  >('items');

  // Summary stats
  const [summary, setSummary] = useState<InventorySummaryDto | null>(null);
  const [expenseSummary, setExpenseSummary] = useState<ExpenseSummaryDto | null>(null);

  // Items tab state
  const [items, setItems] = useState<InventoryItemDto[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsPage, setItemsPage] = useState(1);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [itemSearch, setItemSearch] = useState('');
  const [itemStatusFilter, setItemStatusFilter] = useState('IN_STOCK');
  const [metalFilter, setMetalFilter] = useState('');

  // Suppliers tab state
  const [suppliers, setSuppliers] = useState<SupplierDto[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState(false);

  // Movements tab state
  const [movements, setMovements] = useState<StockMovementDto[]>([]);
  const [movementsLoading, setMovementsLoading] = useState(false);

  // Expenses tab state
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(false);

  // Modals state
  const [showInwardModal, setShowInwardModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedItemForAdjust, setSelectedItemForAdjust] = useState<InventoryItemDto | null>(null);
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);

  // Supplier Form state
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');
  const [newSupplierGstin, setNewSupplierGstin] = useState('');
  const [newSupplierAddress, setNewSupplierAddress] = useState('');
  const [supplierSubmitting, setSupplierSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExportValuation = async () => {
    setExporting(true);
    try {
      const response = await api.get('/api/v1/inventory/export/valuation?status=IN_STOCK', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `inventory_valuation_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      console.error('Failed to export inventory valuation', err);
    } finally {
      setExporting(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const [invRes, expRes] = await Promise.all([
        api.get('/api/v1/inventory/summary'),
        api.get('/api/v1/expenses/summary'),
      ]);
      if (invRes.data?.success) setSummary(invRes.data.data);
      if (expRes.data?.success) setExpenseSummary(expRes.data.data);
    } catch (err) {
      console.error('Failed to fetch inventory summaries', err);
    }
  };

  const fetchItems = async () => {
    setItemsLoading(true);
    try {
      const params: any = {
        page: itemsPage,
        limit: 20,
      };
      if (itemStatusFilter && itemStatusFilter !== 'ALL') {
        params.status = itemStatusFilter;
      }
      if (metalFilter) {
        params.metalType = metalFilter;
      }
      if (itemSearch.trim()) {
        params.search = itemSearch.trim();
      }

      const res = await api.get('/api/v1/inventory/items', { params });
      if (res.data?.success) {
        setItems(res.data.data.items);
        setItemsTotal(res.data.data.total);
      }
    } catch (err) {
      console.error('Failed to fetch inventory items', err);
    } finally {
      setItemsLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    setSuppliersLoading(true);
    try {
      const res = await api.get('/api/v1/inventory/suppliers');
      if (res.data?.success) setSuppliers(res.data.data);
    } catch (err) {
      console.error('Failed to fetch suppliers', err);
    } finally {
      setSuppliersLoading(false);
    }
  };

  const fetchMovements = async () => {
    setMovementsLoading(true);
    try {
      const res = await api.get('/api/v1/inventory/movements', {
        params: { limit: 50 },
      });
      if (res.data?.success) setMovements(res.data.data.items);
    } catch (err) {
      console.error('Failed to fetch stock movements', err);
    } finally {
      setMovementsLoading(false);
    }
  };

  const fetchExpenses = async () => {
    setExpensesLoading(true);
    try {
      const res = await api.get('/api/v1/expenses', {
        params: { limit: 50 },
      });
      if (res.data?.success) setExpenses(res.data.data.items);
    } catch (err) {
      console.error('Failed to fetch expenses', err);
    } finally {
      setExpensesLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  useEffect(() => {
    if (activeSubTab === 'items') fetchItems();
    else if (activeSubTab === 'suppliers') fetchSuppliers();
    else if (activeSubTab === 'movements') fetchMovements();
    else if (activeSubTab === 'expenses') fetchExpenses();
  }, [activeSubTab, itemsPage, itemStatusFilter, metalFilter]);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplierName.trim()) return;
    setSupplierSubmitting(true);
    try {
      const res = await api.post('/api/v1/inventory/suppliers', {
        name: newSupplierName.trim(),
        phone: newSupplierPhone.trim() || undefined,
        gstin: newSupplierGstin.trim() || undefined,
        address: newSupplierAddress.trim() || undefined,
      });
      if (res.data?.success) {
        setShowAddSupplierModal(false);
        setNewSupplierName('');
        setNewSupplierPhone('');
        setNewSupplierGstin('');
        setNewSupplierAddress('');
        fetchSuppliers();
      }
    } catch (err) {
      console.error('Failed to create supplier', err);
    } finally {
      setSupplierSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-400">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100 tracking-tight">
              Inventory & Operations
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Specific Identification Costing &bull; Stock Inwarding &bull; Suppliers &bull; Operating Expenses
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowInwardModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-all shadow"
          >
            <Plus className="w-4 h-4" />
            <span>Inward Tagged Item</span>
          </button>

          <button
            onClick={() => setShowExpenseModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-xl transition-all"
          >
            <CreditCard className="w-4 h-4 text-emerald-400" />
            <span>Record Expense</span>
          </button>

          <button
            onClick={() => setShowAddSupplierModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-xl transition-all"
          >
            <Truck className="w-4 h-4 text-blue-400" />
            <span>Add Supplier</span>
          </button>

          <button
            onClick={handleExportValuation}
            disabled={exporting}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold rounded-xl transition-all shadow"
            title="Download Inventory Valuation Register as CSV"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Exporting...' : 'Export Valuation (CSV)'}</span>
          </button>

          <button
            onClick={() => {
              fetchSummary();
              if (activeSubTab === 'items') fetchItems();
              else if (activeSubTab === 'suppliers') fetchSuppliers();
              else if (activeSubTab === 'movements') fetchMovements();
              else if (activeSubTab === 'expenses') fetchExpenses();
            }}
            title="Refresh inventory"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 rounded-xl transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total In Stock */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">In-Stock Pieces</span>
            <Tag className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono">
            {summary?.totalInStockItems ?? 0}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Slow-Moving (&gt;90d):</span>
            <span className={`font-semibold ${summary && summary.slowMovingCount > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
              {summary?.slowMovingCount ?? 0}
            </span>
          </div>
        </div>

        {/* Stock Weights */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Total Net Weight</span>
            <Scale className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono">
            {(summary?.totalInStockNetWeightGrams ?? 0).toFixed(3)} <span className="text-xs text-slate-400 font-normal">g</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Gross Wt:</span>
            <span className="font-semibold text-slate-300">
              {(summary?.totalInStockGrossWeightGrams ?? 0).toFixed(3)} g
            </span>
          </div>
        </div>

        {/* Inventory Valuation */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Stock Valuation (Cost)</span>
            <Coins className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400 font-mono">
            ₹{(summary?.totalValuation ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Method:</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/20">
              Specific Identification
            </span>
          </div>
        </div>

        {/* Operating Expenses */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Operating Expenses</span>
            <CreditCard className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono">
            ₹{(expenseSummary?.totalExpenses ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Vouchers Logged:</span>
            <span className="font-semibold text-slate-300">
              {expenseSummary?.expenseCount ?? 0}
            </span>
          </div>
        </div>
      </div>

      {/* Metal & Purity Breakdown Badges */}
      {summary?.stockByMetal && summary.stockByMetal.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-slate-900/60 border border-slate-800/80 p-3 rounded-2xl">
          <span className="text-xs font-semibold text-slate-400 mr-2 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            Stock On Hand:
          </span>
          {summary.stockByMetal.map((s, idx) => (
            <div
              key={idx}
              className="bg-slate-950 border border-slate-800 px-3 py-1 rounded-xl text-xs flex items-center space-x-2"
            >
              <span className="font-bold text-slate-200">{s.metalType} {s.purity}</span>
              <span className="text-slate-400">&bull;</span>
              <span className="text-amber-400 font-mono">{s.itemsCount} pcs</span>
              <span className="text-slate-400">&bull;</span>
              <span className="text-slate-300 font-mono">{s.totalNetWeight.toFixed(2)}g</span>
            </div>
          ))}
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="border-b border-slate-800 flex items-center space-x-2">
        <button
          onClick={() => setActiveSubTab('items')}
          className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeSubTab === 'items'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Tagged Items ({itemsTotal})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('suppliers')}
          className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeSubTab === 'suppliers'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Suppliers</span>
        </button>

        <button
          onClick={() => setActiveSubTab('movements')}
          className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeSubTab === 'movements'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Audit Movements</span>
        </button>

        <button
          onClick={() => setActiveSubTab('expenses')}
          className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeSubTab === 'expenses'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Operating Expenses</span>
        </button>
      </div>

      {/* Sub-Tab 1: Tagged Items */}
      {activeSubTab === 'items' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center space-x-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search Tag, Item name, Category..."
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchItems()}
                  className="w-full bg-slate-950 border border-slate-800 pl-9 pr-3 py-1.5 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                onClick={() => fetchItems()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl transition-colors"
              >
                Search
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <select
                value={itemStatusFilter}
                onChange={(e) => setItemStatusFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="IN_STOCK">Status: In Stock Only</option>
                <option value="ALL">Status: All Statuses</option>
                <option value="SOLD">Status: Sold</option>
                <option value="DAMAGED">Status: Damaged</option>
                <option value="MELTED">Status: Melted</option>
              </select>

              <select
                value={metalFilter}
                onChange={(e) => setMetalFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="">Metal: All</option>
                <option value="GOLD">Gold</option>
                <option value="SILVER">Silver</option>
                <option value="PLATINUM">Platinum</option>
              </select>
            </div>
          </div>

          {/* Items Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Tag / Item Code</th>
                    <th className="py-3 px-4">Category & Description</th>
                    <th className="py-3 px-4">Metal & Purity</th>
                    <th className="py-3 px-4 text-right">Net Wt (g)</th>
                    <th className="py-3 px-4 text-right">Purchase Cost</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Days In Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {itemsLoading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        Loading inventory items...
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        No inventory items found. Inward items with the button above.
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => {
                      const isSlow = item.status === 'IN_STOCK' && (item.daysInStock ?? 0) > 90;
                      return (
                        <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-amber-400">
                            {item.itemCode}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-200">{item.description}</div>
                            <div className="text-[10px] text-slate-400">{item.categoryName}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-medium text-slate-300">
                              {item.metalType} {item.purity}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-slate-200">
                            {item.netWeight.toFixed(3)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-emerald-400 font-bold">
                            ₹{item.totalPurchaseCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                item.status === 'IN_STOCK'
                                  ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                                  : item.status === 'SOLD'
                                  ? 'bg-slate-800 text-slate-400 border border-slate-700'
                                  : 'bg-red-950/80 text-red-400 border border-red-500/30'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono">
                            {item.status === 'IN_STOCK' ? (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isSlow
                                    ? 'bg-amber-950/80 text-amber-400 border border-amber-500/30'
                                    : 'text-slate-400'
                                }`}
                              >
                                {item.daysInStock ?? 0}d {isSlow && '⚠️'}
                              </span>
                            ) : (
                              <span className="text-slate-500">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {item.status === 'IN_STOCK' && (
                              <button
                                onClick={() => setSelectedItemForAdjust(item)}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold rounded-lg border border-slate-700 transition-colors"
                              >
                                Adjust
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Suppliers */}
      {activeSubTab === 'suppliers' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100">Registered Bullion & Jewellery Suppliers</h3>
            <button
              onClick={() => setShowAddSupplierModal(true)}
              className="flex items-center space-x-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Supplier</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Supplier Name</th>
                  <th className="py-3 px-4">Phone / Contact</th>
                  <th className="py-3 px-4">GSTIN</th>
                  <th className="py-3 px-4">Address / City</th>
                  <th className="py-3 px-4 text-right">Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {suppliersLoading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Loading suppliers...
                    </td>
                  </tr>
                ) : suppliers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No suppliers registered yet.
                    </td>
                  </tr>
                ) : (
                  suppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-amber-400">
                        {sup.supplierCode}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-200">{sup.name}</td>
                      <td className="py-3 px-4 text-slate-400">{sup.phone || '-'}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{sup.gstin || '-'}</td>
                      <td className="py-3 px-4 text-slate-400">{sup.city || sup.address || '-'}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-200">
                        ₹{sup.currentBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Stock Movements Audit Trail */}
      {activeSubTab === 'movements' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-slate-100">Stock Movements & Audit Ledger</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Immutable chronological record of every inward, outward sale, customer return, and adjustment.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Movement #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Movement Type</th>
                  <th className="py-3 px-4">Tag / Item</th>
                  <th className="py-3 px-4 text-right">Net Wt Change</th>
                  <th className="py-3 px-4 text-right">Cost (₹)</th>
                  <th className="py-3 px-4">Performed By</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {movementsLoading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Loading stock movements...
                    </td>
                  </tr>
                ) : movements.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      No stock movements recorded.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-amber-400">{m.movementNumber}</td>
                      <td className="py-3 px-4 text-slate-400">{new Date(m.movementDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                          {m.movementType}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-200">{m.itemCode || '-'}</td>
                      <td className={`py-3 px-4 text-right font-mono font-bold ${
                        m.netWeightChange >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}>
                        {m.netWeightChange > 0 ? `+${m.netWeightChange.toFixed(3)}` : m.netWeightChange.toFixed(3)}g
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        ₹{m.totalCost.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{m.performedByName || 'System'}</td>
                      <td className="py-3 px-4 text-slate-400">{m.remarks || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 4: Operating Expenses */}
      {activeSubTab === 'expenses' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-100">Operating Expenses & Showroom Overhead</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Overhead costs factored into Net Operating Profit calculations.
              </p>
            </div>
            <button
              onClick={() => setShowExpenseModal(true)}
              className="flex items-center space-x-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Expense</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Voucher #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Payee</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {expensesLoading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      Loading operating expenses...
                    </td>
                  </tr>
                ) : expenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No operating expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-amber-400">{exp.expenseNumber}</td>
                      <td className="py-3 px-4 text-slate-400">{new Date(exp.expenseDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-950/80 text-purple-300 border border-purple-500/30">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-200">{exp.description}</td>
                      <td className="py-3 px-4 text-slate-400">{exp.payeeName || '-'}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{exp.paymentMode}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-100">
                        ₹{exp.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      {showInwardModal && (
        <InwardItemModal
          onClose={() => setShowInwardModal(false)}
          onSuccess={() => {
            setShowInwardModal(false);
            fetchSummary();
            fetchItems();
          }}
        />
      )}

      {showExpenseModal && (
        <CreateExpenseModal
          onClose={() => setShowExpenseModal(false)}
          onSuccess={() => {
            setShowExpenseModal(false);
            fetchSummary();
            fetchExpenses();
          }}
        />
      )}

      {selectedItemForAdjust && (
        <AdjustStockModal
          item={selectedItemForAdjust}
          onClose={() => setSelectedItemForAdjust(null)}
          onSuccess={() => {
            setSelectedItemForAdjust(null);
            fetchSummary();
            fetchItems();
          }}
        />
      )}

      {/* Quick Add Supplier Modal */}
      {showAddSupplierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-semibold text-slate-100">Register New Supplier</h3>
              <button onClick={() => setShowAddSupplierModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSupplier} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Supplier / Firm Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Vaidya Bullion Corporation"
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. 9820011223"
                  value={newSupplierPhone}
                  onChange={(e) => setNewSupplierPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">GSTIN</label>
                <input
                  type="text"
                  placeholder="e.g. 27AAAAA0000A1Z5"
                  value={newSupplierGstin}
                  onChange={(e) => setNewSupplierGstin(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Address / City</label>
                <input
                  type="text"
                  placeholder="e.g. Zaveri Bazaar, Mumbai"
                  value={newSupplierAddress}
                  onChange={(e) => setNewSupplierAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddSupplierModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={supplierSubmitting}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow"
                >
                  {supplierSubmitting ? 'Saving...' : 'Register Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
