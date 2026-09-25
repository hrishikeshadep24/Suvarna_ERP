import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
  ReturnDto,
  ReturnSettlementStatus,
  PaginatedResponse,
} from '@jewellery-erp/shared';
import { CreateReturnModal } from './CreateReturnModal';
import { ReturnDetailsModal } from './ReturnDetailsModal';
import {
  CornerDownLeft,
  Plus,
  Search,
  Filter,
  CreditCard,
  Tag,
  Clock,
  CheckCircle2,
  AlertCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Calendar,
  FileText,
} from 'lucide-react';

export const ReturnsView: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [returns, setReturns] = useState<ReturnDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [settlementFilter, setSettlementFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedReturnId, setSelectedReturnId] = useState<string | null>(null);

  const fetchReturns = async (p = page) => {
    setLoading(true);
    setError(null);
    try {
      const params: any = {
        page: p,
        limit: 15,
      };

      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get('/api/v1/returns', { params });
      if (res.data?.success) {
        const data: PaginatedResponse<ReturnDto> = res.data.data;
        let items = data.items;

        // Apply client-side settlement status filter if not ALL
        if (settlementFilter !== 'ALL') {
          items = items.filter((item) => item.settlementStatus === settlementFilter);
        }

        setReturns(items);
        setTotal(data.total);
        setPage(data.page);
        setTotalPages(data.totalPages);
      } else {
        setError('Failed to load returns');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error fetching returns list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns(1);
  }, [searchQuery, settlementFilter, startDate, endDate]);

  const handleReturnCreated = (createdReturn: ReturnDto) => {
    setCreateModalOpen(false);
    fetchReturns(1);
    setSelectedReturnId(createdReturn.id);
  };

  const getSettlementBadge = (status: string) => {
    switch (status) {
      case ReturnSettlementStatus.REFUNDED:
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <CreditCard className="w-3 h-3" />
            <span>REFUNDED</span>
          </span>
        );
      case ReturnSettlementStatus.CREDITED:
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Tag className="w-3 h-3" />
            <span>STORE CREDIT</span>
          </span>
        );
      case ReturnSettlementStatus.UNSETTLED:
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <Clock className="w-3 h-3" />
            <span>UNSETTLED</span>
          </span>
        );
    }
  };

  // Quick summary counts from current items
  const unsettledCount = returns.filter((r) => r.settlementStatus === ReturnSettlementStatus.UNSETTLED).length;
  const refundedCount = returns.filter((r) => r.settlementStatus === ReturnSettlementStatus.REFUNDED).length;
  const creditedCount = returns.filter((r) => r.settlementStatus === ReturnSettlementStatus.CREDITED).length;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-indigo-950/40 via-slate-900 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
              <CornerDownLeft className="w-3.5 h-3.5" />
              <span>Phases 4.3 &bull; 4.4 &bull; 4.5 Active</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100">Jewellery Returns & Settlement</h1>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Record physical returns against active sales invoices, track item-level conditions and weights, and administer mutually exclusive monetary refunds or customer store credits with zero duplicate ledger entries.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-950/30 flex items-center space-x-2 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Initiate Return</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Total Recorded Returns</span>
          <span className="text-xl font-bold font-mono text-slate-100">{total}</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider block">Unsettled Returns</span>
          <span className="text-xl font-bold font-mono text-amber-400">{unsettledCount}</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
          <span className="text-[10px] text-rose-400 font-semibold uppercase tracking-wider block">Monetary Refunds</span>
          <span className="text-xl font-bold font-mono text-rose-400">{refundedCount}</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
          <span className="text-[10px] text-cyan-400 font-semibold uppercase tracking-wider block">Store Credits</span>
          <span className="text-xl font-bold font-mono text-cyan-400">{creditedCount}</span>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Search Query */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search return #, invoice #, customer name, notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Settlement Status Filter */}
          <div>
            <select
              value={settlementFilter}
              onChange={(e) => setSettlementFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">All Settlement Statuses</option>
              <option value={ReturnSettlementStatus.UNSETTLED}>UNSETTLED (Pending)</option>
              <option value={ReturnSettlementStatus.REFUNDED}>REFUNDED (Monetary Payout)</option>
              <option value={ReturnSettlementStatus.CREDITED}>CREDITED (Store Credit)</option>
            </select>
          </div>

          {/* Refresh Action */}
          <div className="flex items-center justify-end">
            <button
              onClick={() => fetchReturns(page)}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center space-x-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-500' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Date Filter Row */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/60 text-xs">
          <span className="text-slate-500 text-[11px] font-semibold">Date Range:</span>
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-400">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] text-slate-400">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-[11px] text-amber-400 hover:underline"
            >
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="bg-rose-950/40 border border-rose-500/30 text-rose-300 rounded-xl p-4 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Returns Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Return #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3 font-sans">Customer</th>
                <th className="px-4 py-3 text-right">Return Value</th>
                <th className="px-4 py-3 text-center">Settlement</th>
                <th className="px-4 py-3 font-sans">Reason</th>
                <th className="px-4 py-3 font-sans">Created By</th>
                <th className="px-4 py-3 text-center font-sans">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {loading && returns.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-500 font-sans">
                    <RefreshCw className="w-6 h-6 animate-spin text-amber-500 mx-auto mb-2" />
                    <span>Loading jewellery returns...</span>
                  </td>
                </tr>
              ) : returns.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-500 font-sans">
                    <CornerDownLeft className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
                    <p className="font-semibold text-slate-400">No returns found</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Initiate a return against a customer sales invoice or adjust search filters.
                    </p>
                  </td>
                </tr>
              ) : (
                returns.map((ret) => (
                  <tr
                    key={ret.id}
                    onClick={() => setSelectedReturnId(ret.id)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-bold text-amber-400 whitespace-nowrap">
                      #{ret.returnNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {new Date(ret.returnDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                      #{ret.invoiceNumber || ret.invoiceId.slice(0, 8)}
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-100 font-medium whitespace-nowrap">
                      <div>{ret.customerName || 'Customer'}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-indigo-400 whitespace-nowrap">
                      ₹{ret.returnAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      {getSettlementBadge(ret.settlementStatus)}
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-400 text-[11px] whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                        {ret.reason}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-400 text-[11px] whitespace-nowrap">
                      {ret.createdByName || 'Staff'}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap font-sans">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedReturnId(ret.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing Page <strong className="text-slate-200">{page}</strong> of{' '}
              <strong className="text-slate-200">{totalPages}</strong> ({total} total returns)
            </span>

            <div className="flex items-center space-x-1">
              <button
                onClick={() => fetchReturns(page - 1)}
                disabled={page <= 1 || loading}
                className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => fetchReturns(page + 1)}
                disabled={page >= totalPages || loading}
                className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Return Modal */}
      {createModalOpen && (
        <CreateReturnModal
          onClose={() => setCreateModalOpen(false)}
          onReturnCreated={handleReturnCreated}
        />
      )}

      {/* Return Details & Settlement Modal */}
      {selectedReturnId && (
        <ReturnDetailsModal
          returnId={selectedReturnId}
          onClose={() => setSelectedReturnId(null)}
          onSettled={() => fetchReturns(page)}
        />
      )}
    </div>
  );
};
