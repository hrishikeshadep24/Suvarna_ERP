import React, { useState } from 'react';
import { api } from '../lib/api';
import {
  FollowUpChannel,
  FollowUpType,
  FollowUpStatus,
  CustomerFollowUpDto,
} from '@jewellery-erp/shared';
import {
  X,
  PhoneCall,
  UserCheck,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';

interface RecordFollowUpModalProps {
  customerId: string;
  customerName: string;
  onClose: () => void;
  onSuccess: (data: CustomerFollowUpDto) => void;
}

export const RecordFollowUpModal: React.FC<RecordFollowUpModalProps> = ({
  customerId,
  customerName,
  onClose,
  onSuccess,
}) => {
  const [channel, setChannel] = useState<FollowUpChannel>(FollowUpChannel.PHONE_CALL);
  const [followUpType, setFollowUpType] = useState<FollowUpType>(FollowUpType.LAPSED_REACTIVATION);
  const [status, setStatus] = useState<FollowUpStatus>(FollowUpStatus.CONTACTED);
  const [contactDate, setContactDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [remarks, setRemarks] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState<string>(
    () => `followup-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await api.post('/api/v1/retention/follow-up', {
        customerId,
        channel,
        followUpType,
        status,
        contactDate,
        remarks: remarks.trim() || undefined,
        idempotencyKey,
      });

      if (res.data?.success) {
        onSuccess(res.data.data);
      } else {
        setError(res.data?.message || 'Failed to record follow-up');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || 'Error recording follow-up',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                Record Customer Outreach
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Client: <span className="text-slate-200 font-medium">{customerName}</span>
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
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-red-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Outreach Channel
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as FollowUpChannel)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value={FollowUpChannel.PHONE_CALL}>Phone Call</option>
                <option value={FollowUpChannel.IN_STORE_VISIT}>In-Store Visit</option>
                <option value={FollowUpChannel.DIRECT_MESSAGE}>WhatsApp / SMS</option>
                <option value={FollowUpChannel.OTHER}>Other Channel</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Campaign / Purpose
              </label>
              <select
                value={followUpType}
                onChange={(e) => setFollowUpType(e.target.value as FollowUpType)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value={FollowUpType.LAPSED_REACTIVATION}>Lapsed Reactivation</option>
                <option value={FollowUpType.ANNIVERSARY_GREETING}>Festival / Anniversary</option>
                <option value={FollowUpType.NEW_COLLECTION}>New Collection Launch</option>
                <option value={FollowUpType.CUSTOM_ORDER}>Custom Order Enquiry</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Client Response / Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FollowUpStatus)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value={FollowUpStatus.CONTACTED}>Contacted (Follow Up Later)</option>
                <option value={FollowUpStatus.INTERESTED}>Interested in Visiting</option>
                <option value={FollowUpStatus.SCHEDULED}>Showroom Visit Scheduled</option>
                <option value={FollowUpStatus.PURCHASED}>Converted / Purchased</option>
                <option value={FollowUpStatus.NOT_INTERESTED}>Not Interested</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Contact Date
              </label>
              <input
                type="date"
                value={contactDate}
                onChange={(e) => setContactDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Staff Notes & Remarks
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Customer interested in 22K bangles for upcoming wedding; will visit showroom on Saturday..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          {/* Action Buttons */}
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
                <span>Saving...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Outreach Log</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
