import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type {
  CustomerDto,
  CustomerLedgerEntryDto,
  CustomerAccountStatementDto,
} from '@jewellery-erp/shared';
import { CreateReturnModal } from './CreateReturnModal';
import { ReturnDetailsModal } from './ReturnDetailsModal';
import { CreateAdjustmentModal } from './CreateAdjustmentModal';
import {
  X,
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowRightLeft,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Search,
  Filter,
  Eye,
  FileText,
  CreditCard,
  CornerDownLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  Tag,
  PlusCircle,
  Download,
} from 'lucide-react';

interface CustomerLedgerModalProps {
  customer: CustomerDto;
  onClose: () => void;
  onCustomerUpdated?: () => void;
}

export const CustomerLedgerModal: React.FC<CustomerLedgerModalProps> = ({
  customer,
  onClose,
  onCustomerUpdated,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  // Statement & Ledger State
  const [statement, setStatement] = useState<CustomerAccountStatementDto | null>(null);
  const [entries, setEntries] = useState<CustomerLedgerEntryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters State (Never alters authoritative running balance)
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Reconcile Action State (Admin only)
  const [reconciling, setReconciling] = useState(false);
  const [reconcileMessage, setReconcileMessage] = useState<string | null>(null);

  // Transaction Detail Modal State
  const [selectedEntry, setSelectedEntry] = useState<CustomerLedgerEntryDto | null>(null);

  // Return & Settlement Modals State
  const [returnInvoiceId, setReturnInvoiceId] = useState<string | null>(null);
  const [inspectReturnId, setInspectReturnId] = useState<string | null>(null);

  // Adjustment Modal State (Admin only)
  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);
  const [adjustmentSuccessMessage, setAdjustmentSuccessMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleExportStatement = async () => {
    setExporting(true);
    try {
      let url = `/api/v1/customers/${customer.id}/statement/export?`;
      if (startDate) url += `startDate=${encodeURIComponent(startDate)}&`;
      if (endDate) url += `endDate=${encodeURIComponent(endDate)}&`;

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `customer_statement_${customer.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      console.error('Failed to export customer statement', err);
    } finally {
      setExporting(false);
    }
  };

  // Fetch Authoritative Statement
  const fetchStatement = async () => {
    try {
      const res = await api.get(`/api/v1/customers/${customer.id}/statement`);
      if (res.data?.success) {
        setStatement(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to load statement', err);
    }
  };

  // Fetch Filtered Ledger Entries
  const fetchEntries = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: any = {};
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      if (selectedType !== 'ALL') params.entryType = selectedType;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await api.get(`/api/v1/customers/${customer.id}/ledger`, { params });
      if (res.data?.success) {
        setEntries(res.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load customer ledger entries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatement();
  }, [customer.id]);

  useEffect(() => {
    fetchEntries();
  }, [customer.id, selectedStatus, selectedType, startDate, endDate, searchQuery]);

  // Handle Admin Balance Recalculation
  const handleRecalculate = async () => {
    if (!isAdmin) return;
    if (
      !window.confirm(
        'Run administrative ledger reconciliation? This will recalculate the customer balance from the complete audit trail of active ledger entries.',
      )
    ) {
      return;
    }

    setReconciling(true);
    setReconcileMessage(null);
    try {
      const res = await api.post(`/api/v1/customers/${customer.id}/recalculate-balance`);
      if (res.data?.success) {
        setReconcileMessage(res.data.message || 'Balance reconciled successfully');
        await fetchStatement();
        await fetchEntries();
        if (onCustomerUpdated) onCustomerUpdated();
        setTimeout(() => setReconcileMessage(null), 4000);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to recalculate balance');
    } finally {
      setReconciling(false);
    }
  };

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    setSelectedType('ALL');
    setSelectedStatus('ALL');
    setSearchQuery('');
  };

  // Human-readable labels & badges for transaction types
  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'OPENING_BALANCE':
        return {
          label: 'Opening Balance',
          bg: 'bg-slate-800 text-slate-300 border-slate-700',
          icon: <Clock className="w-3 h-3" />,
        };
      case 'SALE':
        return {
          label: 'Jewellery Sale',
          bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
          icon: <ArrowUpRight className="w-3 h-3 text-amber-400" />,
        };
      case 'PAYMENT':
        return {
          label: 'Payment Receipt',
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
          icon: <ArrowDownLeft className="w-3 h-3 text-emerald-400" />,
        };
      case 'RETURN':
        return {
          label: 'Jewellery Return',
          bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30',
          icon: <CornerDownLeft className="w-3 h-3 text-indigo-400" />,
        };
      case 'REFUND':
        return {
          label: 'Money Refund',
          bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
          icon: <CreditCard className="w-3 h-3 text-rose-400" />,
        };
      case 'CUSTOMER_CREDIT':
        return {
          label: 'Customer Store Credit',
          bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
          icon: <Tag className="w-3 h-3 text-cyan-400" />,
        };
      case 'ADJUSTMENT':
        return {
          label: 'Adjustment',
          bg: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
          icon: <ArrowRightLeft className="w-3 h-3 text-purple-400" />,
        };
      default:
        return {
          label: type,
          bg: 'bg-slate-800 text-slate-300 border-slate-700',
          icon: <Clock className="w-3 h-3" />,
        };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Active
          </span>
        );
      case 'SUPERSEDED':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            Superseded
          </span>
        );
      case 'INVALIDATED':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-red-950/40 text-red-400 border border-red-500/30">
            Invalidated
          </span>
        );
      default:
        return <span className="text-[10px] text-slate-500">{status}</span>;
    }
  };

  // Authoritative current balance interpretation
  const currentBalance = statement ? statement.currentBalance : customer.currentBalance;
  const isPositive = currentBalance > 0;
  const isNegative = currentBalance < 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-5xl w-full p-5 sm:p-6 shadow-2xl space-y-6 my-6 text-slate-200">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <h2 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <span>Customer Ledger & Statement</span>
              </h2>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                  customer.isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {customer.isActive ? 'Active Customer' : 'Inactive'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Account holder: <strong className="text-slate-200">{customer.name}</strong> • Phone:{' '}
              <span className="font-mono text-slate-300">{customer.phone || 'No phone recorded'}</span>
            </p>
          </div>

          <div className="flex items-center space-x-2 self-end sm:self-auto">
            {isAdmin && (
              <>
                <button
                  onClick={() => setAdjustmentModalOpen(true)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md transition-all active:scale-95"
                  title="Administrator: Record financial DEBIT or CREDIT adjustment"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Create Adjustment</span>
                </button>
                <button
                  onClick={handleRecalculate}
                  disabled={reconciling}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold text-amber-400 transition-colors disabled:opacity-50"
                  title="Administrator diagnostic: Recalculate balance from active ledger entries"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{reconciling ? 'Reconciling...' : 'Reconcile Balance'}</span>
                </button>
              </>
            )}
            <button
              onClick={handleExportStatement}
              disabled={exporting}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-semibold transition-all active:scale-95"
              title="Download customer account statement as CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exporting ? 'Exporting...' : 'Export Statement (CSV)'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Alerts & Messages */}
        {adjustmentSuccessMessage && (
          <div className="flex items-center space-x-2 p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{adjustmentSuccessMessage}</span>
          </div>
        )}
        {reconcileMessage && (
          <div className="flex items-center space-x-2 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{reconcileMessage}</span>
          </div>
        )}
        {error && (
          <div className="flex items-center space-x-2 p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Authoritative Financial Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          {/* Main Balance Card with clear debt vs credit interpretation */}
          <div
            className={`p-4 rounded-xl border sm:col-span-2 space-y-2 ${
              isPositive
                ? 'bg-amber-950/20 border-amber-500/30'
                : isNegative
                ? 'bg-emerald-950/20 border-emerald-500/30'
                : 'bg-slate-950 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Current Financial Balance
              </span>
              {statement?.isReconciled ? (
                <span className="flex items-center space-x-1 text-[11px] text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Ledger Reconciled</span>
                </span>
              ) : statement ? (
                <span className="flex items-center space-x-1 text-[11px] text-rose-400 font-medium bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Discrepancy</span>
                </span>
              ) : null}
            </div>

            <div
              className={`text-2xl font-mono font-bold ${
                isPositive ? 'text-amber-400' : isNegative ? 'text-emerald-400' : 'text-slate-300'
              }`}
            >
              ₹
              {Math.abs(currentBalance).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
              })}
            </div>

            {/* Clear Meaning Interpretation */}
            <div className="text-xs font-medium">
              {isPositive ? (
                <span className="text-amber-300/90 flex items-center space-x-1">
                  <span>Debit Balance — Customer Owes Shop:</span>
                  <strong className="font-mono text-amber-200">
                    ₹{currentBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </strong>
                </span>
              ) : isNegative ? (
                <span className="text-emerald-300/90 flex items-center space-x-1">
                  <span>Customer Credit — Available for Future Purchases:</span>
                  <strong className="font-mono text-emerald-200">
                    ₹{Math.abs(currentBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </strong>
                </span>
              ) : (
                <span className="text-slate-400">All Accounts Settled (Zero Balance)</span>
              )}
            </div>
          </div>

          {/* Total Debits Card */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-500 font-semibold uppercase text-[10px] tracking-wider block">
              Total Active Debits
            </span>
            <div className="text-base font-mono font-bold text-slate-100">
              ₹
              {(statement?.totalDebits ?? 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
              })}
            </div>
            <p className="text-[10px] text-slate-400">Invoices, opening debit, refunds</p>
          </div>

          {/* Total Credits Card */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
            <span className="text-slate-500 font-semibold uppercase text-[10px] tracking-wider block">
              Total Active Credits
            </span>
            <div className="text-base font-mono font-bold text-emerald-400">
              ₹
              {(statement?.totalCredits ?? 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
              })}
            </div>
            <p className="text-[10px] text-slate-400">Payments, returns, customer credit</p>
          </div>
        </div>

        {/* Customer Tax Identifiers & Address Strip */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400 font-mono">
          {customer.gstin && (
            <div>
              <span className="text-slate-500">GSTIN: </span>
              <span className="text-slate-200">{customer.gstin}</span>
            </div>
          )}
          {customer.pan && (
            <div>
              <span className="text-slate-500">PAN: </span>
              <span className="text-slate-200">{customer.pan}</span>
            </div>
          )}
          {customer.city && (
            <div className="font-sans">
              <span className="text-slate-500">Location: </span>
              <span className="text-slate-300">
                {customer.city}
                {customer.state ? `, ${customer.state}` : ''}
              </span>
            </div>
          )}
          {statement && (
            <div className="ml-auto font-sans text-slate-400">
              Transactions Count:{' '}
              <strong className="text-slate-200 font-mono">{statement.entriesCount}</strong>
            </div>
          )}
        </div>

        {/* 2. Filter Controls (Authoritative Running Balances Preserved) */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300 flex items-center space-x-1.5">
              <Filter className="w-3.5 h-3.5 text-amber-400" />
              <span>Filter Ledger Records</span>
            </span>
            <button
              onClick={handleResetFilters}
              className="text-[11px] text-slate-400 hover:text-amber-400 flex items-center space-x-1 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
            {/* Date From */}
            <div>
              <label className="block text-slate-400 text-[10px] mb-1 font-medium">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-slate-400 text-[10px] mb-1 font-medium">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {/* Transaction Type */}
            <div>
              <label className="block text-slate-400 text-[10px] mb-1 font-medium">Transaction Type</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
              >
                <option value="ALL">All Types</option>
                <option value="OPENING_BALANCE">Opening Balance</option>
                <option value="SALE">Jewellery Sale</option>
                <option value="PAYMENT">Payment Receipt</option>
                <option value="RETURN">Jewellery Return</option>
                <option value="REFUND">Money Refund</option>
                <option value="CUSTOMER_CREDIT">Store Credit</option>
                <option value="ADJUSTMENT">Adjustment</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-slate-400 text-[10px] mb-1 font-medium">Entry Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUPERSEDED">Superseded</option>
                <option value="INVALIDATED">Invalidated</option>
              </select>
            </div>

            {/* Search */}
            <div>
              <label className="block text-slate-400 text-[10px] mb-1 font-medium">Reference / Search</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Invoice, receipt, note..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-7 pr-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
                />
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-2" />
              </div>
            </div>
          </div>
        </div>

        {/* 3. Ledger Table & Responsive List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200 flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Financial Ledger Transactions ({entries.length} displayed)</span>
            </span>
            <span className="text-[11px] text-slate-500 italic">
              Click any transaction row to inspect details
            </span>
          </div>

          {/* Desktop Table View */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-3.5 py-2.5">Date</th>
                  <th className="px-3.5 py-2.5">Transaction Type</th>
                  <th className="px-3.5 py-2.5">Reference</th>
                  <th className="px-3.5 py-2.5 text-right">Debit (₹)</th>
                  <th className="px-3.5 py-2.5 text-right">Credit (₹)</th>
                  <th className="px-3.5 py-2.5 text-right">Running Balance (₹)</th>
                  <th className="px-3.5 py-2.5 text-center">Status</th>
                  <th className="px-3.5 py-2.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      Loading customer ledger transactions...
                    </td>
                  </tr>
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      No ledger transactions found matching the selected filters.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const badge = getTypeBadge(entry.entryType);
                    const isVoid =
                      entry.status === 'SUPERSEDED' ||
                      entry.status === 'INVALIDATED';

                    return (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedEntry(entry)}
                        className={`hover:bg-slate-900/60 cursor-pointer transition-colors ${
                          isVoid ? 'opacity-60 bg-slate-950/40' : ''
                        }`}
                      >
                        <td className="px-3.5 py-2.5 text-slate-400 whitespace-nowrap">{entry.date}</td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-sans font-semibold border ${badge.bg}`}
                          >
                            {badge.icon}
                            <span>{badge.label}</span>
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-300 font-sans text-xs max-w-[180px] truncate">
                          {entry.referenceReturnId ? (
                            <span className="text-indigo-400 font-mono text-[11px]">
                              Return #{entry.referenceReturnId.slice(0, 8)}
                            </span>
                          ) : entry.referenceRefundId ? (
                            <span className="text-rose-400 font-mono text-[11px]">
                              Refund #{entry.referenceRefundId.slice(0, 8)}
                            </span>
                          ) : entry.referenceInvoiceId ? (
                            <span className="text-amber-400/90 font-mono text-[11px]">
                              Invoice #{entry.referenceInvoiceId.slice(0, 8)}
                            </span>
                          ) : entry.referencePaymentId ? (
                            <span className="text-emerald-400/90 font-mono text-[11px]">
                              Receipt #{entry.referencePaymentId.slice(0, 8)}
                            </span>
                          ) : (
                            entry.remarks || '—'
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-slate-200">
                          {entry.debitAmount > 0
                            ? `₹${entry.debitAmount.toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                              })}`
                            : '—'}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-emerald-400">
                          {entry.creditAmount > 0
                            ? `₹${entry.creditAmount.toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                              })}`
                            : '—'}
                        </td>
                        <td
                          className={`px-3.5 py-2.5 text-right font-bold ${
                            entry.runningBalance > 0
                              ? 'text-amber-400'
                              : entry.runningBalance < 0
                              ? 'text-emerald-400'
                              : 'text-slate-300'
                          }`}
                        >
                          ₹
                          {entry.runningBalance.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="px-3.5 py-2.5 text-center">{getStatusBadge(entry.status)}</td>
                        <td className="px-3.5 py-2.5 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEntry(entry);
                            }}
                            className="p-1 hover:bg-slate-800 text-slate-400 hover:text-amber-400 rounded transition-colors"
                            title="Inspect transaction details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs text-slate-400">
          <div className="text-[11px] text-slate-500">
            SUVARNA Financial Ledger • Real-time double-entry integrity
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors"
          >
            Close Statement
          </button>
        </div>
      </div>

      {/* 4. Transaction Detail Dialog */}
      {selectedEntry && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-100 flex items-center space-x-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Transaction Audit Detail</span>
              </h3>
              <button
                onClick={() => setSelectedEntry(null)}
                className="text-slate-500 hover:text-slate-300 p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              {/* Type & Status Header */}
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                    Transaction Type
                  </span>
                  <span className="font-semibold text-slate-200">
                    {getTypeBadge(selectedEntry.entryType).label}
                  </span>
                </div>
                <div>{getStatusBadge(selectedEntry.status)}</div>
              </div>

              {/* Financial Numbers */}
              <div className="grid grid-cols-3 gap-2 text-center bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block font-sans">Debit</span>
                  <span className="text-slate-200 font-bold">
                    ₹{selectedEntry.debitAmount.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block font-sans">Credit</span>
                  <span className="text-emerald-400 font-bold">
                    ₹{selectedEntry.creditAmount.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block font-sans">Running</span>
                  <span className="text-amber-400 font-bold">
                    ₹{selectedEntry.runningBalance.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Transaction Properties */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Transaction ID:</span>
                  <span className="font-mono text-slate-300">{selectedEntry.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Recorded Date:</span>
                  <span className="text-slate-200">{selectedEntry.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">System Timestamp:</span>
                  <span className="font-mono text-slate-400 text-[10px]">
                    {selectedEntry.createdAt}
                  </span>
                </div>
                {selectedEntry.referenceInvoiceId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Invoice ID:</span>
                    <span className="font-mono text-amber-400 text-[10px]">
                      {selectedEntry.referenceInvoiceId}
                    </span>
                  </div>
                )}
                {selectedEntry.referencePaymentId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Receipt ID:</span>
                    <span className="font-mono text-emerald-400 text-[10px]">
                      {selectedEntry.referencePaymentId}
                    </span>
                  </div>
                )}
                {selectedEntry.referenceReturnId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Return ID:</span>
                    <span className="font-mono text-indigo-400 text-[10px]">
                      {selectedEntry.referenceReturnId}
                    </span>
                  </div>
                )}
                {selectedEntry.referenceRefundId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Refund ID:</span>
                    <span className="font-mono text-rose-400 text-[10px]">
                      {selectedEntry.referenceRefundId}
                    </span>
                  </div>
                )}
                {selectedEntry.entryType === 'ADJUSTMENT' && (() => {
                  let meta: any = null;
                  try {
                    meta = selectedEntry.metadata ? JSON.parse(selectedEntry.metadata) : null;
                  } catch {
                    meta = null;
                  }
                  return (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Direction:</span>
                        <span
                          className={`font-bold ${
                            selectedEntry.debitAmount > 0 ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {meta?.direction || (selectedEntry.debitAmount > 0 ? 'DEBIT (+)' : 'CREDIT (-)')}
                        </span>
                      </div>
                      {meta?.createdByName && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Created By:</span>
                          <span className="text-slate-200">
                            {meta.createdByName}
                            {meta.createdByEmail ? ` (${meta.createdByEmail})` : ''}
                          </span>
                        </div>
                      )}
                    </>
                  );
                })()}
                <div>
                  <span className="text-slate-500 block mb-0.5">Remarks / Reason:</span>
                  <div className="bg-slate-900/80 p-2 rounded-lg text-slate-300 font-sans">
                    {selectedEntry.remarks || 'No remarks recorded.'}
                  </div>
                </div>

                {selectedEntry.referenceInvoiceId && selectedEntry.entryType === 'SALE' && selectedEntry.status === 'ACTIVE' && (
                  <div className="pt-2 border-t border-slate-800">
                    <button
                      onClick={() => {
                        const invId = selectedEntry.referenceInvoiceId!;
                        setSelectedEntry(null);
                        setReturnInvoiceId(invId);
                      }}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center space-x-1.5 shadow-md shadow-amber-950/20 transition"
                    >
                      <CornerDownLeft className="w-3.5 h-3.5" />
                      <span>Return Items against this Invoice</span>
                    </button>
                  </div>
                )}

                {selectedEntry.referenceReturnId && (
                  <div className="pt-2 border-t border-slate-800">
                    <button
                      onClick={() => {
                        const retId = selectedEntry.referenceReturnId!;
                        setSelectedEntry(null);
                        setInspectReturnId(retId);
                      }}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center space-x-1.5 shadow-md shadow-indigo-950/20 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Return Details & Settlement</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedEntry(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Create Return Modal */}
      {returnInvoiceId && (
        <CreateReturnModal
          initialInvoiceId={returnInvoiceId}
          onClose={() => setReturnInvoiceId(null)}
          onReturnCreated={(created) => {
            setReturnInvoiceId(null);
            fetchStatement();
            fetchEntries();
            if (onCustomerUpdated) onCustomerUpdated();
            setInspectReturnId(created.id);
          }}
        />
      )}

      {/* Contextual Return Details & Settlement Modal */}
      {inspectReturnId && (
        <ReturnDetailsModal
          returnId={inspectReturnId}
          onClose={() => setInspectReturnId(null)}
          onSettled={() => {
            fetchStatement();
            fetchEntries();
            if (onCustomerUpdated) onCustomerUpdated();
          }}
        />
      )}

      {/* Create Adjustment Modal (Admin only) */}
      {adjustmentModalOpen && (
        <CreateAdjustmentModal
          customer={customer}
          currentBalance={currentBalance}
          onClose={() => setAdjustmentModalOpen(false)}
          onAdjustmentCreated={(newEntry) => {
            setAdjustmentModalOpen(false);
            const dirText =
              newEntry.debitAmount > 0
                ? `DEBIT ₹${newEntry.debitAmount.toFixed(2)}`
                : `CREDIT ₹${newEntry.creditAmount.toFixed(2)}`;
            setAdjustmentSuccessMessage(
              `Adjustment recorded successfully: ${dirText}. Customer balance has been updated.`,
            );
            fetchStatement();
            fetchEntries();
            if (onCustomerUpdated) onCustomerUpdated();
            setTimeout(() => setAdjustmentSuccessMessage(null), 5000);
          }}
        />
      )}
    </div>
  );
};
