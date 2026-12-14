/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RedemptionTicket, Member } from '../../types/club';
import { Ticket, Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

interface RedemptionHistoryProps {
  tickets: RedemptionTicket[];
  member: Member;
}

export const RedemptionHistory: React.FC<RedemptionHistoryProps> = ({ tickets, member }) => {
  const memberTickets = tickets.filter(t => t.memberId === member.id);

  const statusBadges: Record<string, { label: string; className: string; icon: any }> = {
    redeemed: { label: 'Redeemed', className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', icon: CheckCircle2 },
    pending: { label: 'Active / Pending', className: 'bg-amber-500/20 text-amber-300 border-amber-500/30', icon: Clock },
    expired: { label: 'Expired', className: 'bg-red-500/20 text-red-300 border-red-500/30', icon: AlertCircle },
    cancelled: { label: 'Cancelled / Void', className: 'bg-gray-500/20 text-gray-400 border-gray-500/30', icon: XCircle }
  };

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-3xl p-6 shadow-sm space-y-6 text-[#111827]">
      <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
        <div>
          <h3 className="text-xl font-serif font-bold text-[#111827]">My Redemption Ledger</h3>
          <p className="text-xs text-[#6B7280]">History of all generated passes and venue confirmations.</p>
        </div>
        <div className="text-right font-mono text-xs text-[#D97706] font-bold">
          Total Redemptions: {memberTickets.length}
        </div>
      </div>

      <div className="space-y-4">
        {memberTickets.map(tix => {
          const badge = statusBadges[tix.status] || statusBadges.pending;
          const StatusIcon = badge.icon;

          return (
            <div
              key={tix.id}
              className="bg-[#F8F9FA] border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#F59E0B] transition-all"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${badge.className}`}>
                    <StatusIcon className="w-3 h-3 mr-1" />
                    {badge.label}
                  </span>
                  <span className="text-xs font-mono text-[#6B7280]">
                    Code: <strong className="text-[#D97706]">{tix.code}</strong>
                  </span>
                </div>

                <h4 className="text-base font-serif font-bold text-[#111827] mt-1">
                  {tix.dealTitle}
                </h4>

                <p className="text-xs text-[#6B7280]">
                  Venue: <strong className="text-[#111827]">{tix.venueName}</strong> • Saved <strong className="text-emerald-600 font-bold">R {tix.savings}</strong>
                </p>
              </div>

              <div className="text-right sm:text-right text-xs font-mono text-[#6B7280] space-y-1">
                <p>Created: {new Date(tix.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                {tix.redeemedAt && (
                  <p className="text-emerald-600 font-bold">Redeemed: {new Date(tix.redeemedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                )}
                {tix.redeemedByStaffName && (
                  <p className="text-[10px] text-[#6B7280]">Staff: {tix.redeemedByStaffName}</p>
                )}
              </div>
            </div>
          );
        })}

        {memberTickets.length === 0 && (
          <div className="py-12 text-center space-y-3">
            <Ticket className="w-10 h-10 text-[#D97706] mx-auto opacity-60" />
            <h4 className="text-base font-serif font-bold text-[#111827]">No redemption history yet</h4>
            <p className="text-xs text-[#6B7280]">Explore Saturday deals above and generate your first pass!</p>
          </div>
        )}
      </div>
    </div>
  );
};
