import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  Coins,
  Percent,
  Calendar,
  RefreshCw,
  TrendingUp,
  Receipt,
  Layers,
  Scale,
  RotateCcw,
  AlertCircle,
  CreditCard,
  Wallet,
  ArrowUpRight,
  Info,
  Users,
  Target,
  Sparkles,
  Clock,
  Award,
  AlertTriangle,
  UserCheck,
  ChevronRight,
  HelpCircle,
  ShieldCheck,
  Boxes,
  PhoneCall,
  Tag,
  Download,
} from 'lucide-react';
import {
  SalesAnalyticsSummaryDto,
  CategorySalesAnalyticsDto,
  RevenueTrendsDto,
  PaymentMethodsAnalyticsDto,
  MonthlyPerformanceDto,
  CustomerRetentionDto,
  BusinessActionCentreDto,
  ProfitabilitySummaryDto,
  CategoryProfitabilityItemDto,
  InventorySummaryDto,
  ReactivationCampaignMetricsDto,
} from '@jewellery-erp/shared';
import { RecordFollowUpModal } from './RecordFollowUpModal';

interface DashboardStats {
  shopName: string;
  defaultGstRate: number;
  gold22kRate: number;
  gold24kRate: number;
  silverRate: number;
}

type DatePreset = 'today' | 'yesterday' | 'last7days' | 'thisMonth' | 'custom';
type DashboardTab = 'overview' | 'profitability' | 'action_centre' | 'monthly' | 'categories' | 'retention';

export const DashboardView: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { user } = useAuth();

  // Settings & Metal Rates State
  const [shopSettings, setShopSettings] = useState<DashboardStats | null>(null);

  // Active Dashboard Tab
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  // Date Filtering State
  const [datePreset, setDatePreset] = useState<DatePreset>('thisMonth');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [dateError, setDateError] = useState<string | null>(null);

  // Trends grouping
  const [trendGrouping, setTrendGrouping] = useState<'day' | 'month'>('day');

  // Retention threshold
  const [retentionThresholdDays, setRetentionThresholdDays] = useState<number>(60);

  // Analytics Data States
  const [summary, setSummary] = useState<SalesAnalyticsSummaryDto | null>(null);
  const [categoriesData, setCategoriesData] = useState<CategorySalesAnalyticsDto | null>(null);
  const [trendsData, setTrendsData] = useState<RevenueTrendsDto | null>(null);
  const [paymentData, setPaymentData] = useState<PaymentMethodsAnalyticsDto | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyPerformanceDto | null>(null);
  const [retentionData, setRetentionData] = useState<CustomerRetentionDto | null>(null);
  const [actionCentreData, setActionCentreData] = useState<BusinessActionCentreDto | null>(null);
  const [profitabilitySummary, setProfitabilitySummary] = useState<ProfitabilitySummaryDto | null>(null);
  const [profitabilityCategories, setProfitabilityCategories] = useState<CategoryProfitabilityItemDto[]>([]);
  const [inventorySummary, setInventorySummary] = useState<InventorySummaryDto | null>(null);
  const [campaignPerformance, setCampaignPerformance] = useState<ReactivationCampaignMetricsDto | null>(null);
  const [followUpCustomer, setFollowUpCustomer] = useState<{ id: string; name: string } | null>(null);

  // UI States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number | null>(null);

  // Helper to compute preset dates
  const activeDateRange = useMemo(() => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const formatDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const now = new Date();
    const todayStr = formatDate(now);

    if (datePreset === 'today') {
      return { startDate: todayStr, endDate: todayStr };
    }
    if (datePreset === 'yesterday') {
      const yest = new Date(now);
      yest.setDate(now.getDate() - 1);
      const yestStr = formatDate(yest);
      return { startDate: yestStr, endDate: yestStr };
    }
    if (datePreset === 'last7days') {
      const past = new Date(now);
      past.setDate(now.getDate() - 6);
      return { startDate: formatDate(past), endDate: todayStr };
    }
    if (datePreset === 'thisMonth') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startDate: formatDate(firstDay), endDate: todayStr };
    }
    if (datePreset === 'custom') {
      return {
        startDate: customStartDate || todayStr,
        endDate: customEndDate || todayStr,
      };
    }
    return { startDate: todayStr, endDate: todayStr };
  }, [datePreset, customStartDate, customEndDate]);

  // Initial load of shop settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await api.get('/api/v1/settings');
        const s = res.data?.data;
        if (s) {
          setShopSettings({
            shopName: s.shopName || 'Jewellery ERP',
            defaultGstRate: Number(s.defaultGstRate || 3.0),
            gold22kRate: Number(s.todayGold22kRate || 0),
            gold24kRate: Number(s.todayGold24kRate || 0),
            silverRate: Number(s.todaySilverRate || 0),
          });
        }
      } catch (err) {
        console.error('Failed to load shop settings', err);
      }
    };
    loadSettings();
  }, []);

  // Fetch all analytics endpoints synchronized with active date range
  const fetchAnalytics = async (isManualRefresh = false) => {
    setDateError(null);
    setFetchError(null);

    if (datePreset === 'custom') {
      if (customStartDate && customEndDate && customStartDate > customEndDate) {
        setDateError('Start date cannot be after End date');
        return;
      }
    }

    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const params = {
        startDate: activeDateRange.startDate,
        endDate: activeDateRange.endDate,
      };

      const [
        summaryRes,
        categoriesRes,
        trendsRes,
        paymentRes,
        monthlyRes,
        retentionRes,
        actionCentreRes,
        profSummaryRes,
        profCatRes,
        invSummaryRes,
        campaignRes,
      ] = await Promise.all([
        api.get('/api/v1/analytics/summary', { params }),
        api.get('/api/v1/analytics/categories', { params }),
        api.get('/api/v1/analytics/revenue-trends', {
          params: { ...params, groupBy: trendGrouping },
        }),
        api.get('/api/v1/analytics/payment-methods', { params }),
        api.get('/api/v1/analytics/monthly-performance', { params }),
        api.get('/api/v1/analytics/customer-retention', {
          params: { ...params, inactivityThresholdDays: retentionThresholdDays },
        }),
        api.get('/api/v1/analytics/action-centre', { params }),
        api.get('/api/v1/profitability/summary', { params }).catch(() => ({ data: { data: null } })),
        api.get('/api/v1/profitability/categories', { params }).catch(() => ({ data: { data: [] } })),
        api.get('/api/v1/inventory/summary').catch(() => ({ data: { data: null } })),
        api.get('/api/v1/retention/campaign-performance', { params }).catch(() => ({ data: { data: null } })),
      ]);

      setSummary(summaryRes.data?.data || null);
      setCategoriesData(categoriesRes.data?.data || null);
      setTrendsData(trendsRes.data?.data || null);
      setPaymentData(paymentRes.data?.data || null);
      setMonthlyData(monthlyRes.data?.data || null);
      setRetentionData(retentionRes.data?.data || null);
      setActionCentreData(actionCentreRes.data?.data || null);
      setProfitabilitySummary(profSummaryRes.data?.data || null);
      setProfitabilityCategories(profCatRes.data?.data || []);
      setInventorySummary(invSummaryRes.data?.data || null);
      setCampaignPerformance(campaignRes.data?.data || null);
    } catch (err: any) {
      console.error('Failed to fetch analytics data', err);
      const msg = err.response?.data?.message || 'Failed to load analytics dashboard data';
      setFetchError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleExportSalesRegister = async () => {
    setExporting(true);
    try {
      let url = '/api/v1/analytics/export/sales-register?';
      if (activeDateRange.startDate) url += `startDate=${encodeURIComponent(activeDateRange.startDate)}&`;
      if (activeDateRange.endDate) url += `endDate=${encodeURIComponent(activeDateRange.endDate)}&`;

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `sales_register_${activeDateRange.startDate || 'all'}_to_${activeDateRange.endDate || 'now'}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      console.error('Failed to export sales register CSV', err);
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [activeDateRange, trendGrouping, retentionThresholdDays]);

  // Currency & Weight formatters
  const formatCurrency = (val?: number) => {
    const num = Number(val || 0);
    return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatWeight = (val?: number) => {
    const num = Number(val || 0);
    return num.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' g';
  };

  // SVG Chart Dimensions & Helpers
  const chartPoints = trendsData?.trends || [];
  const maxNetSales = useMemo(() => {
    if (chartPoints.length === 0) return 1000;
    return Math.max(...chartPoints.map((p) => Math.max(p.netSales, p.returnsAmount, 100)));
  }, [chartPoints]);

  return (
    <div className="space-y-6 pb-12">
      {/* Welcome Banner & Live Rates */}
      <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/30 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2.5">
              <span>Business Overview</span>
              {shopSettings?.shopName && (
                <span className="text-xs font-normal text-slate-400 px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700">
                  {shopSettings.shopName}
                </span>
              )}
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Sales performance, inventory insights, customer relationships, and business profitability.
            </p>
          </div>

          {/* Metal Rates Badges */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-slate-900/90 border border-amber-500/20 px-3 py-2 rounded-xl text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Gold 22K (10g)</span>
              <span className="text-amber-400 font-bold font-mono">
                {shopSettings?.gold22kRate ? formatCurrency(shopSettings.gold22kRate * 10) : '₹0.00'}
              </span>
            </div>
            <div className="bg-slate-900/90 border border-amber-500/20 px-3 py-2 rounded-xl text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Gold 24K (10g)</span>
              <span className="text-amber-400 font-bold font-mono">
                {shopSettings?.gold24kRate ? formatCurrency(shopSettings.gold24kRate * 10) : '₹0.00'}
              </span>
            </div>
            <div className="bg-slate-900/90 border border-slate-700 px-3 py-2 rounded-xl text-xs">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Silver (1kg)</span>
              <span className="text-slate-200 font-bold font-mono">
                {shopSettings?.silverRate ? formatCurrency(shopSettings.silverRate * 1000) : '₹0.00'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Date Filter & Control Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-lg flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Preset Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'today', label: 'Today' },
              { key: 'yesterday', label: 'Yesterday' },
              { key: 'last7days', label: 'Last 7 Days' },
              { key: 'thisMonth', label: 'This Month' },
              { key: 'custom', label: 'Custom Range' },
            ] as const
          ).map((preset) => (
            <button
              key={preset.key}
              onClick={() => setDatePreset(preset.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                datePreset === preset.key
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow-md'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Custom Date Inputs & Refresh Button */}
        <div className="flex items-center space-x-3">
          {datePreset === 'custom' && (
            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:border-amber-500 focus:outline-none"
              />
              <span className="text-slate-500 text-xs">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:border-amber-500 focus:outline-none"
              />
            </div>
          )}

          <button
            onClick={() => fetchAnalytics(true)}
            disabled={loading || refreshing}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700 rounded-lg text-xs font-medium transition-all"
            title="Refresh analytics data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-amber-400' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          <button
            onClick={handleExportSalesRegister}
            disabled={exporting}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-semibold transition-all active:scale-95"
            title="Export Sales Register CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export Sales Register (CSV)'}</span>
          </button>
        </div>
      </div>

      {dateError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{dateError}</span>
        </div>
      )}

      {fetchError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* BI Navigation Tabs */}
      <div className="flex border-b border-slate-800 overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Sales & Financial Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('profitability')}
          className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'profitability'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>Profitability & COGS</span>
        </button>

        <button
          onClick={() => setActiveTab('action_centre')}
          className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'action_centre'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Business Action Centre</span>
          {actionCentreData?.insights && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px]">
              {actionCentreData.insights.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('monthly')}
          className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'monthly'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Monthly Performance & MoM</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'categories'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Category & Metal Intelligence</span>
        </button>

        <button
          onClick={() => setActiveTab('retention')}
          className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'retention'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Customer Retention & Follow-up</span>
          {retentionData?.potentialLapsedOpportunities && retentionData.potentialLapsedOpportunities.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px]">
              {retentionData.potentialLapsedOpportunities.length}
            </span>
          )}
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: EXECUTIVE SALES OVERVIEW */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Main KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Net Sales Card */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Net Sales Revenue</span>
                <Coins className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {summary ? formatCurrency(summary.netSalesRevenue) : '—'}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
                <span>Gross: {summary ? formatCurrency(summary.grossSalesRevenue) : '—'}</span>
                <span className="text-slate-500">
                  {summary ? `${summary.totalValidBills} bill(s)` : ''}
                </span>
              </div>
            </div>

            {/* Net Revenue After Returns */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Revenue After Returns</span>
                <RotateCcw className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-amber-400">
                {summary ? formatCurrency(summary.netRevenueAfterReturns) : '—'}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
                <span className="text-red-400">
                  Returns: -{summary ? formatCurrency(summary.totalReturnsAmount) : '—'}
                </span>
                <span className="text-slate-500">
                  {summary ? `${summary.totalReturnsCount} return(s)` : ''}
                </span>
              </div>
            </div>

            {/* Metal Weight Sold */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Net Metal Sold</span>
                <Scale className="w-4 h-4 text-amber-300" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-100">
                {summary ? formatWeight(summary.totalNetWeightGrams) : '—'}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
                <span>Gross Wt: {summary ? formatWeight(summary.totalGrossWeightGrams) : '—'}</span>
                <span className="text-slate-500">
                  {summary ? `${summary.totalItemsCount} item(s)` : ''}
                </span>
              </div>
            </div>

            {/* Total GST & Discounts */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>GST Tax & Discounts</span>
                <Percent className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-blue-400">
                {summary ? formatCurrency(summary.totalTaxAmount) : '—'}
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
                <span>Taxable: {summary ? formatCurrency(summary.taxableAmount) : '—'}</span>
                <span className="text-slate-500">
                  Disc: {summary ? formatCurrency(summary.totalDiscount) : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Revenue Trends Chart Section */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-100 flex items-center space-x-2">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <span>Sales Revenue & Returns Trend</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Chronological progression of net bill sales and customer returns
                </p>
              </div>

              {/* Day / Month Grouping Toggle */}
              <div className="inline-flex bg-slate-800 p-1 rounded-lg border border-slate-700">
                <button
                  onClick={() => setTrendGrouping('day')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                    trendGrouping === 'day'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Daily
                </button>
                <button
                  onClick={() => setTrendGrouping('month')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                    trendGrouping === 'month'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>

            {/* SVG Visual Trend Display */}
            {chartPoints.length === 0 ? (
              <div className="py-16 text-center text-slate-500 text-xs">
                No eligible sales transactions recorded in this period.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-64 w-full flex items-end gap-2 pt-6 pb-2 px-2 border-b border-slate-800 overflow-x-auto">
                  {chartPoints.map((pt, idx) => {
                    const salesHeightPct = Math.min(100, Math.max(4, (pt.netSales / maxNetSales) * 100));
                    const returnsHeightPct = Math.min(100, Math.max(2, (pt.returnsAmount / maxNetSales) * 100));
                    const isHovered = hoveredTrendIndex === idx;

                    return (
                      <div
                        key={pt.date}
                        className="flex-1 min-w-[36px] flex flex-col items-center h-full justify-end group relative cursor-pointer"
                        onMouseEnter={() => setHoveredTrendIndex(idx)}
                        onMouseLeave={() => setHoveredTrendIndex(null)}
                      >
                        {/* Tooltip */}
                        {isHovered && (
                          <div className="absolute -top-24 z-20 bg-slate-950 border border-slate-700 rounded-lg p-2.5 shadow-2xl text-[11px] whitespace-nowrap pointer-events-none">
                            <div className="font-semibold text-slate-200 mb-1">{pt.date}</div>
                            <div className="text-emerald-400">Net Sales: {formatCurrency(pt.netSales)}</div>
                            <div className="text-red-400">Returns: {formatCurrency(pt.returnsAmount)}</div>
                            <div className="text-slate-400">{pt.billsCount} bill(s) • {formatWeight(pt.netWeightGrams)}</div>
                          </div>
                        )}

                        {/* Stacked / Dual Bar */}
                        <div className="w-full flex items-end justify-center space-x-1 h-full">
                          {/* Sales Bar */}
                          <div
                            style={{ height: `${salesHeightPct}%` }}
                            className={`w-3.5 rounded-t transition-all ${
                              isHovered ? 'bg-amber-400 shadow-lg shadow-amber-500/20' : 'bg-amber-500/80'
                            }`}
                          />
                          {/* Returns Bar (if > 0) */}
                          {pt.returnsAmount > 0 && (
                            <div
                              style={{ height: `${returnsHeightPct}%` }}
                              className="w-2 bg-red-400/80 rounded-t"
                            />
                          )}
                        </div>

                        {/* Label */}
                        <span className="text-[10px] text-slate-500 mt-2 truncate max-w-full">
                          {trendGrouping === 'day' ? pt.date.slice(5) : pt.date}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 px-2">
                  <div className="flex items-center space-x-4">
                    <span className="flex items-center space-x-1.5">
                      <span className="w-3 h-3 rounded bg-amber-500 inline-block" />
                      <span>Net Sales</span>
                    </span>
                    <span className="flex items-center space-x-1.5">
                      <span className="w-3 h-3 rounded bg-red-400 inline-block" />
                      <span>Active Returns</span>
                    </span>
                  </div>
                  <span>Total Net Sales: {formatCurrency(trendsData?.totalNetSales)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Payment Methods & Credit Collections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monetary Collections Card */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-200 text-sm flex items-center space-x-2">
                  <Wallet className="w-4 h-4 text-emerald-400" />
                  <span>Monetary Collections by Mode</span>
                </h3>
                <span className="text-xs font-mono font-bold text-emerald-400">
                  {formatCurrency(paymentData?.netCollected)} Net
                </span>
              </div>

              <div className="space-y-3">
                {paymentData?.methods && paymentData.methods.length > 0 ? (
                  paymentData.methods.map((m) => (
                    <div key={m.method} className="bg-slate-850 p-3 rounded-lg border border-slate-800">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-200 flex items-center space-x-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                          <span>{m.method}</span>
                          <span className="text-slate-500 font-normal">({m.transactionsCount} txns)</span>
                        </span>
                        <span className="font-mono font-bold text-slate-100">{formatCurrency(m.netAmount)}</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-500 h-full rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, m.percentageOfTotal))}%` }}
                        />
                      </div>
                      {m.refundedAmount > 0 && (
                        <div className="mt-1 text-[10px] text-red-400 text-right">
                          Refunds: -{formatCurrency(m.refundedAmount)}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-slate-500 text-xs">No payment receipts in period.</div>
                )}
              </div>
            </div>

            {/* Customer Credit & Store Credits */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-200 text-sm flex items-center space-x-2">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span>Customer Ledger & Store Credit</span>
                </h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  Non-Monetary Receivables
                </span>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-slate-850 border border-slate-800 rounded-xl">
                  <div className="text-xs text-slate-400 mb-1">Unpaid Invoice Balance (Customer Credit)</div>
                  <div className="text-xl font-bold font-mono text-amber-400">
                    {formatCurrency(paymentData?.creditSummary.unpaidInvoiceBalance)}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Pending payment from {paymentData?.creditSummary.unpaidInvoicesCount ?? 0} invoice(s)
                  </p>
                </div>

                <div className="p-4 bg-slate-850 border border-slate-800 rounded-xl">
                  <div className="text-xs text-slate-400 mb-1">Store Credit Settled From Returns</div>
                  <div className="text-xl font-bold font-mono text-blue-400">
                    {formatCurrency(paymentData?.creditSummary.storeCreditSettledFromReturns)}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Credited toward customer ledger from {paymentData?.creditSummary.storeCreditReturnsCount ?? 0} return memo(s)
                  </p>
                </div>

                <div className="p-3 bg-blue-950/20 border border-blue-500/20 rounded-xl text-blue-300 text-[11px] leading-relaxed flex items-start space-x-2">
                  <Info className="w-4 h-4 shrink-0 text-blue-400 mt-0.5" />
                  <span>
                    Customer credit represents deferred receivables and store returns. It is tracked separately in customer ledgers and never counted as cash collections.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: PROFITABILITY & COGS INTELLIGENCE */}
      {/* ========================================================= */}
      {activeTab === 'profitability' && (
        <div className="space-y-6">
          {/* Specific Identification Costing & Untracked Sales Banner */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100 text-sm">
                    Specific Identification Costing Method Active
                  </h3>
                  <p className="text-xs text-slate-400">
                    Precious jewellery margins are calculated using actual inward supplier metal, making charge, and stone costs.
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-xl border border-slate-700">
                  Tracked Sales Share:{' '}
                  <strong className="text-emerald-400 font-mono">
                    {profitabilitySummary?.trackedSalesSharePercentage ?? 0}%
                  </strong>
                </span>
              </div>
            </div>

            {profitabilitySummary && profitabilitySummary.untrackedSalesRevenue > 0 && (
              <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex items-start space-x-2">
                <Info className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                <span>
                  <strong>Untracked Sales Isolation:</strong> ₹{profitabilitySummary.untrackedSalesRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })} ({profitabilitySummary.untrackedItemsCount} items) was generated from un-tagged or legacy sales. To preserve mathematical integrity, untracked sales are excluded from COGS rather than assuming ₹0 cost.
                </span>
              </div>
            )}
          </div>

          {/* Profitability Main KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Gross Profit */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Gross Profit (Tracked)</span>
                <Coins className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {formatCurrency(profitabilitySummary?.grossProfit)}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Gross Margin:</span>
                <span className="font-bold text-emerald-400 font-mono">
                  {profitabilitySummary?.grossMarginPercentage ?? 0}%
                </span>
              </div>
            </div>

            {/* Cost of Goods Sold */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Cost of Goods Sold (COGS)</span>
                <Tag className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-amber-400">
                {formatCurrency(profitabilitySummary?.costOfGoodsSold)}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Tracked Sales:</span>
                <span className="font-semibold text-slate-200 font-mono">
                  {formatCurrency(profitabilitySummary?.trackedSalesRevenue)}
                </span>
              </div>
            </div>

            {/* Operating Expenses */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Operating Overhead</span>
                <CreditCard className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-100">
                {formatCurrency(profitabilitySummary?.totalOperatingExpenses)}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Expense Category:</span>
                <span className="text-[10px] text-purple-400 uppercase font-bold">
                  Rent &bull; Wages &bull; Bills
                </span>
              </div>
            </div>

            {/* Net Operating Result */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Net Operating Result</span>
                <Scale className="w-4 h-4 text-blue-400" />
              </div>
              <div className={`text-2xl font-bold font-mono ${
                (profitabilitySummary?.netOperatingResult ?? 0) >= 0 ? 'text-blue-400' : 'text-red-400'
              }`}>
                {formatCurrency(profitabilitySummary?.netOperatingResult)}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Net Operating Margin:</span>
                <span className="font-bold font-mono text-slate-200">
                  {profitabilitySummary?.netMarginPercentage ?? 0}%
                </span>
              </div>
            </div>
          </div>

          {/* Category-wise Profitability Breakdown Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-semibold text-slate-200 text-sm flex items-center space-x-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Category Margins & Profitability</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Costing and margin breakdown by jewellery category and metal type.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Metal</th>
                    <th className="py-3 px-4 text-center">Items Sold</th>
                    <th className="py-3 px-4 text-right">Total Revenue</th>
                    <th className="py-3 px-4 text-right">Tracked Revenue</th>
                    <th className="py-3 px-4 text-right">COGS</th>
                    <th className="py-3 px-4 text-right">Gross Profit</th>
                    <th className="py-3 px-4 text-right">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {profitabilityCategories.length > 0 ? (
                    profitabilityCategories.map((c, idx) => (
                      <tr key={idx} className="hover:bg-slate-850/50 transition-colors">
                        <td className="py-3 px-4 font-sans font-semibold text-slate-200">
                          {c.categoryName}
                        </td>
                        <td className="py-3 px-4 font-sans">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                            {c.metalType}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center text-slate-300">{c.itemsCount}</td>
                        <td className="py-3 px-4 text-right text-slate-100">{formatCurrency(c.totalRevenue)}</td>
                        <td className="py-3 px-4 text-right text-emerald-400">{formatCurrency(c.trackedRevenue)}</td>
                        <td className="py-3 px-4 text-right text-amber-400">{formatCurrency(c.cogs)}</td>
                        <td className="py-3 px-4 text-right text-emerald-400 font-bold">
                          {formatCurrency(c.grossProfit)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-amber-400">
                          {c.grossMarginPercentage}%
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 font-sans">
                        No category sales data for selected period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: BUSINESS ACTION CENTRE */}
      {/* ========================================================= */}
      {activeTab === 'action_centre' && (
        <div className="space-y-6">
          {/* Safeguard & Scope Disclaimers Banner */}
          <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-4 text-xs space-y-2">
            <div className="flex items-center space-x-2 text-amber-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Profit & Inventory Model Safeguards (Read-Only BI)</span>
            </div>
            <p className="text-slate-300 leading-relaxed text-[11px]">
              <strong>Profit Disclaimer:</strong> {actionCentreData?.disclaimers.profitDisclaimer}
            </p>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              <strong>Inventory Scope:</strong> {actionCentreData?.disclaimers.inventoryDisclaimer}
            </p>
          </div>

          {/* Action Insights Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {actionCentreData?.insights.map((ins) => (
              <div
                key={ins.id}
                className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        ins.type === 'CATEGORY'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : ins.type === 'RETENTION'
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                          : ins.type === 'ALERT'
                          ? 'bg-red-500/10 text-red-400 border-red-500/30'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      }`}
                    >
                      {ins.type}
                    </span>

                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                        ins.isRecommendation
                          ? 'bg-purple-950/40 text-purple-300 border border-purple-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {ins.isRecommendation ? 'Recommendation' : 'Observed Fact'}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-100 mb-1">{ins.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed mb-3">{ins.description}</p>

                  <div className="p-3 bg-slate-850 rounded-lg border border-slate-800 text-[11px] space-y-1 mb-3">
                    <div className="flex justify-between text-slate-400">
                      <span>Comparison Window:</span>
                      <span className="text-slate-200 font-medium">{ins.comparisonPeriod}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Supporting Metric:</span>
                      <span className="text-amber-400 font-mono font-medium">{ins.supportingMetric}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <div className="text-[11px] text-slate-400">
                    <strong className="text-emerald-400 font-semibold">Suggested Action: </strong>
                    <span>{ins.suggestedAction}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Suggested Measurable Targets */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
            <div className="flex items-center space-x-2 text-slate-100 font-semibold text-sm mb-4">
              <Target className="w-4 h-4 text-amber-400" />
              <span>Suggested Measurable Targets for Next Month</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {actionCentreData?.suggestedTargets.map((tgt, idx) => (
                <div key={idx} className="bg-slate-850 p-4 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400 mb-1 font-medium">{tgt.metric}</div>
                  <div className="flex items-baseline space-x-2 mb-2">
                    <span className="text-xs text-slate-500 line-through">{tgt.currentValue}</span>
                    <span className="text-base font-bold font-mono text-emerald-400">{tgt.targetValue}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{tgt.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: MONTHLY BUSINESS PERFORMANCE & MOM */}
      {/* ========================================================= */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          {/* High / Low Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Highest Revenue Month</span>
              </div>
              <div className="text-xl font-bold font-mono text-amber-400">
                {monthlyData?.highestRevenueMonth
                  ? formatCurrency(monthlyData.highestRevenueMonth.netSales)
                  : '—'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Month: {monthlyData?.highestRevenueMonth?.month || '—'}
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Lowest Revenue Month</span>
              </div>
              <div className="text-xl font-bold font-mono text-slate-300">
                {monthlyData?.lowestRevenueMonth
                  ? formatCurrency(monthlyData.lowestRevenueMonth.netSales)
                  : '—'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Month: {monthlyData?.lowestRevenueMonth?.month || '—'}
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Average Monthly Net Revenue</span>
              </div>
              <div className="text-xl font-bold font-mono text-emerald-400">
                {monthlyData ? formatCurrency(monthlyData.averageMonthlyRevenue) : '—'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Overall Growth:{' '}
                {monthlyData?.overallMoMGrowth !== null && monthlyData?.overallMoMGrowth !== undefined
                  ? `${monthlyData.overallMoMGrowth > 0 ? '+' : ''}${monthlyData.overallMoMGrowth}%`
                  : 'N/A'}
              </p>
            </div>
          </div>

          {/* Monthly Comparison Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl shadow-lg overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Monthly Performance Trajectory</h3>
                <p className="text-xs text-slate-400">
                  Aggregated from eligible current sales bills with verified line items
                </p>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                {monthlyData?.months.length ?? 0} month(s) recorded
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-850 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Month</th>
                    <th className="py-3 px-4">Net Sales</th>
                    <th className="py-3 px-4">MoM Growth</th>
                    <th className="py-3 px-4">Bills (ABV)</th>
                    <th className="py-3 px-4">Net Metal Sold</th>
                    <th className="py-3 px-4">Customers (New / Repeat)</th>
                    <th className="py-3 px-4">Return Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {monthlyData?.months.map((m) => (
                    <tr key={m.month} className="hover:bg-slate-850/50 transition-colors">
                      <td className="py-3 px-4 text-slate-200 font-semibold">{m.month}</td>
                      <td className="py-3 px-4 text-emerald-400 font-bold">{formatCurrency(m.netSales)}</td>
                      <td className="py-3 px-4">
                        {m.momGrowthPercentage !== null ? (
                          <span
                            className={`font-semibold ${
                              m.momGrowthPercentage >= 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {m.momGrowthPercentage > 0 ? '+' : ''}
                            {m.momGrowthPercentage}%
                          </span>
                        ) : (
                          <span className="text-slate-500 font-sans text-[11px]">Baseline</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {m.billsCount} bills • {formatCurrency(m.averageBillValue)}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {formatWeight(m.totalNetWeightGrams)}{' '}
                        <span className="text-slate-500 text-[10px]">
                          ({formatWeight(m.averageNetWeightPerBill)}/bill)
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        <span className="text-slate-200 font-bold">{m.uniqueCustomersCount} total</span>{' '}
                        <span className="text-emerald-400 text-[11px]">({m.newCustomersCount} new</span> /{' '}
                        <span className="text-blue-400 text-[11px]">{m.repeatCustomersCount} repeat)</span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold ${
                            m.returnRatePercentage > 5 ? 'text-red-400' : 'text-slate-300'
                          }`}
                        >
                          {m.returnRatePercentage}%
                        </span>
                        <span className="block text-[10px] text-slate-500">
                          {formatCurrency(m.returnsAmount)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-850/50 border-t border-slate-800 text-[11px] text-slate-400 flex items-center space-x-2">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                Documented Return Rate Denominator: (Total Active Return Amount / Gross Sales Revenue) × 100
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: CATEGORY & METAL INTELLIGENCE */}
      {/* ========================================================= */}
      {activeTab === 'categories' && (
        <div className="space-y-6">
          {/* Best Sellers Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Best Seller by Revenue</span>
              </div>
              <div className="text-lg font-bold text-amber-400 truncate">
                {categoriesData?.bestSellingByRevenue?.categoryName || '—'}
              </div>
              <p className="text-[11px] font-mono text-slate-400 mt-1">
                {formatCurrency(categoriesData?.bestSellingByRevenue?.revenue)}
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <Scale className="w-3.5 h-3.5 text-amber-300" />
                <span>Best Seller by Net Metal Weight</span>
              </div>
              <div className="text-lg font-bold text-slate-200 truncate">
                {categoriesData?.bestSellingByWeight?.categoryName || '—'}
              </div>
              <p className="text-[11px] font-mono text-slate-400 mt-1">
                {formatWeight(categoriesData?.bestSellingByWeight?.netWeight)}
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>Best Seller by Quantity</span>
              </div>
              <div className="text-lg font-bold text-blue-400 truncate">
                {categoriesData?.bestSellingByQuantity?.categoryName || '—'}
              </div>
              <p className="text-[11px] font-mono text-slate-400 mt-1">
                {categoriesData?.bestSellingByQuantity?.itemsCount ?? 0} item(s) sold
              </p>
            </div>
          </div>

          {/* Metal & Purity Breakdown */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl shadow-lg overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Metal & Purity Breakdown</h3>
                <p className="text-xs text-slate-400">
                  Physical weight and revenue contribution segregated by precious metal and purity grade
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-850 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Metal Type</th>
                    <th className="py-3 px-4">Purity</th>
                    <th className="py-3 px-4">Items</th>
                    <th className="py-3 px-4">Net Metal Weight</th>
                    <th className="py-3 px-4">Gross Weight</th>
                    <th className="py-3 px-4">Revenue</th>
                    <th className="py-3 px-4">Revenue Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {categoriesData?.metalBreakdown?.map((m, idx) => (
                    <tr key={idx} className="hover:bg-slate-850/50 transition-colors">
                      <td className="py-3 px-4 text-amber-400 font-semibold">{m.metalType}</td>
                      <td className="py-3 px-4 text-slate-200">{m.purity}</td>
                      <td className="py-3 px-4 text-slate-300">{m.itemsCount}</td>
                      <td className="py-3 px-4 text-slate-200">{formatWeight(m.netWeightGrams)}</td>
                      <td className="py-3 px-4 text-slate-400">{formatWeight(m.grossWeightGrams)}</td>
                      <td className="py-3 px-4 text-emerald-400 font-bold">{formatCurrency(m.revenue)}</td>
                      <td className="py-3 px-4 text-slate-300">{m.revenuePercentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Category Details Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl shadow-lg overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Category Sales & Returns</h3>
                <p className="text-xs text-slate-400">
                  Item counts, gross vs net weights, returns, and net revenue after returns
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-850 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Items Sold</th>
                    <th className="py-3 px-4">Net Weight</th>
                    <th className="py-3 px-4">Gross Revenue</th>
                    <th className="py-3 px-4">Share</th>
                    <th className="py-3 px-4">Returns (Value / Wt)</th>
                    <th className="py-3 px-4">Net Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {categoriesData?.categories.map((c) => (
                    <tr key={c.categoryName} className="hover:bg-slate-850/50 transition-colors">
                      <td className="py-3 px-4 text-slate-200 font-semibold">{c.categoryName}</td>
                      <td className="py-3 px-4 text-slate-300">{c.itemsCount}</td>
                      <td className="py-3 px-4 text-slate-200">{formatWeight(c.totalNetWeight)}</td>
                      <td className="py-3 px-4 text-slate-200">{formatCurrency(c.totalRevenue)}</td>
                      <td className="py-3 px-4 text-amber-400 font-bold">{c.revenuePercentage}%</td>
                      <td className="py-3 px-4">
                        {c.returnedAmount > 0 ? (
                          <span className="text-red-400">
                            -{formatCurrency(c.returnedAmount)}{' '}
                            <span className="text-slate-500 text-[10px]">
                              ({formatWeight(c.returnedWeight)})
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">None</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-emerald-400 font-bold">{formatCurrency(c.netRevenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: CUSTOMER RETENTION & FOLLOW-UP OPPORTUNITIES */}
      {/* ========================================================= */}
      {activeTab === 'retention' && (
        <div className="space-y-6">
          {/* Retention KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <Users className="w-3.5 h-3.5 text-blue-400" />
                <span>Repeat Purchase Rate</span>
              </div>
              <div className="text-2xl font-bold font-mono text-blue-400">
                {retentionData ? `${retentionData.repeatPurchaseRate}%` : '—'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {retentionData?.repeatCustomersCount ?? 0} repeat of {retentionData?.purchasingCustomersCount ?? 0} buyers
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Purchase Frequency</span>
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {retentionData ? `${retentionData.purchaseFrequency}x` : '—'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Average sales bills per purchasing customer
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-300" />
                <span>Average Purchase Interval</span>
              </div>
              <div className="text-2xl font-bold font-mono text-amber-300">
                {retentionData?.averagePurchaseIntervalDays !== null && retentionData?.averagePurchaseIntervalDays !== undefined
                  ? `${retentionData.averagePurchaseIntervalDays} days`
                  : 'N/A'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Typical gap between repeat jewellery purchases
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
              <div className="text-xs text-slate-400 mb-1 flex items-center space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Potential Lapsed Accounts</span>
              </div>
              <div className="text-2xl font-bold font-mono text-amber-400">
                {retentionData?.potentialLapsedOpportunities.length ?? 0}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Inactive for &gt;{retentionThresholdDays} days
              </p>
            </div>
          </div>

          {/* Customer Reactivation Campaign Performance */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100 text-sm">
                    Reactivation Outreach Campaign Metrics
                  </h3>
                  <p className="text-xs text-slate-400">
                    Track staff outreach calls, visit invitations, and attributed sales conversion.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                <span className="text-[10px] uppercase font-semibold text-slate-400">Total Outreach</span>
                <div className="text-xl font-bold font-mono text-slate-200 mt-0.5">
                  {campaignPerformance?.totalOutreachCount ?? 0}
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                <span className="text-[10px] uppercase font-semibold text-slate-400">Interested / Scheduled</span>
                <div className="text-xl font-bold font-mono text-blue-400 mt-0.5">
                  {campaignPerformance?.interestedCount ?? 0}
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                <span className="text-[10px] uppercase font-semibold text-slate-400">Converted Purchases</span>
                <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
                  {campaignPerformance?.convertedCount ?? 0}
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80">
                <span className="text-[10px] uppercase font-semibold text-slate-400">Attributed Sales (₹)</span>
                <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
                  ₹{(campaignPerformance?.attributedSalesRevenue ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
              </div>
            </div>
          </div>

          {/* Potential Lapsed Customers Follow-up List */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl shadow-lg overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm flex items-center space-x-2">
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  <span>Potential Lapsed Customer Follow-Up Opportunities</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Accounts that have exceeded their regular purchasing cycle. Categorized as follow-up opportunities, not permanent churn.
                </p>
              </div>

              {/* Threshold Selector */}
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-400">Inactivity Threshold:</span>
                <select
                  value={retentionThresholdDays}
                  onChange={(e) => setRetentionThresholdDays(Number(e.target.value))}
                  className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none"
                >
                  <option value={30}>30 Days</option>
                  <option value={60}>60 Days</option>
                  <option value={90}>90 Days</option>
                  <option value={120}>120 Days</option>
                </select>
              </div>
            </div>

            {/* Privacy Safeguard Alert */}
            <div className="p-3 bg-blue-950/20 border-b border-blue-500/20 text-blue-300 text-[11px] leading-relaxed flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                <strong>Privacy Protected:</strong> Phone numbers and residential addresses are restricted to authenticated customer ledger views.
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-850 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Customer ID / Name</th>
                    <th className="py-3 px-4">Last Purchase</th>
                    <th className="py-3 px-4">Inactivity</th>
                    <th className="py-3 px-4">Total Orders</th>
                    <th className="py-3 px-4">Historical Sales Value</th>
                    <th className="py-3 px-4">Average Order</th>
                    <th className="py-3 px-4">Follow-Up Rationale</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {retentionData?.potentialLapsedOpportunities &&
                  retentionData.potentialLapsedOpportunities.length > 0 ? (
                    retentionData.potentialLapsedOpportunities.map((c) => (
                      <tr key={c.customerId} className="hover:bg-slate-850/50 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-200 font-sans block">{c.customerName}</span>
                          <span className="text-[10px] text-slate-500">{c.customerId.slice(0, 8)}...</span>
                        </td>
                        <td className="py-3 px-4 text-slate-300">
                          {c.lastPurchaseDate ? c.lastPurchaseDate.slice(0, 10) : '—'}
                        </td>
                        <td className="py-3 px-4 text-amber-400 font-bold">{c.daysSinceLastPurchase} days</td>
                        <td className="py-3 px-4 text-slate-300">{c.totalPurchasesCount} order(s)</td>
                        <td className="py-3 px-4 text-emerald-400 font-bold">
                          {formatCurrency(c.lifetimeSalesValue)}
                        </td>
                        <td className="py-3 px-4 text-slate-300">{formatCurrency(c.averageOrderValue)}</td>
                        <td className="py-3 px-4 text-slate-400 font-sans text-[11px]">
                          {c.suggestedFollowUpReason}
                        </td>
                        <td className="py-3 px-4 text-right font-sans">
                          <button
                            onClick={() =>
                              setFollowUpCustomer({
                                id: c.customerId,
                                name: c.customerName,
                              })
                            }
                            className="inline-flex items-center space-x-1 px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 rounded-lg text-[11px] font-semibold transition-all border border-amber-500/30"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>Outreach</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                        No customer accounts exceed the {retentionThresholdDays}-day inactivity threshold.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-850/50 border-t border-slate-800 text-[11px] text-slate-400 flex items-center space-x-2">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                Historical Sales Value: Gross invoice sales value attributed to this account over time. Does not represent net profit or margin.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        <div
          onClick={() => onNavigate('billing')}
          className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-amber-500/40 rounded-xl p-5 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 text-amber-400">
              <Receipt className="w-5 h-5" />
              <h3 className="font-semibold text-slate-200 text-sm">Sales & Billing POS</h3>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Create high-speed sales bills with dynamic categories, precision weights, old-gold exchanges, and instant receipt printing.
          </p>
        </div>

        <div
          onClick={() => onNavigate('inventory')}
          className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-amber-500/40 rounded-xl p-5 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 text-amber-400">
              <Boxes className="w-5 h-5" />
              <h3 className="font-semibold text-slate-200 text-sm">Inventory & Stock</h3>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Inward tagged jewellery, manage suppliers, log stock movements, and track operating expenses.
          </p>
        </div>

        <div
          onClick={() => onNavigate('customers')}
          className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-amber-500/40 rounded-xl p-5 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 text-amber-400">
              <Users className="w-5 h-5" />
              <h3 className="font-semibold text-slate-200 text-sm">Customer Ledger</h3>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Inspect individual customer account statements, view debit/credit running balances, and record payments or adjustments.
          </p>
        </div>

        <div
          onClick={() => onNavigate('returns')}
          className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-amber-500/40 rounded-xl p-5 cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 text-amber-400">
              <RotateCcw className="w-5 h-5" />
              <h3 className="font-semibold text-slate-200 text-sm">Returns & Refunds</h3>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Create item-level sales return memos, issue Cash/UPI/Card refunds, or settle credits to customer ledgers.
          </p>
        </div>
      </div>

      {/* Record Follow-up Outreach Modal */}
      {followUpCustomer && (
        <RecordFollowUpModal
          customerId={followUpCustomer.id}
          customerName={followUpCustomer.name}
          onClose={() => setFollowUpCustomer(null)}
          onSuccess={() => {
            setFollowUpCustomer(null);
            fetchAnalytics();
          }}
        />
      )}
    </div>
  );
};
