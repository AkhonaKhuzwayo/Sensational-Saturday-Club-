/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { StaffUser, RedemptionTicket } from '../../types/club';
import { fetchVenueRedemptions } from '../../services/clubService';
import { Search, TrendingUp } from 'lucide-react';

interface StaffRedemptionLogProps {
  activeStaff: StaffUser;
  refreshTrigger?: number;
}

export const StaffRedemptionLog: React.FC<StaffRedemptionLogProps> = ({
  activeStaff,
  refreshTrigger = 0,
}) => {
  const staff = activeStaff || {
    id: 'default-staff',
    name: 'Venue Staff',
    email: 'staff@sensationalsaturday.co.za',
    venueId: '',
    venueName: 'Assigned Partner Venue',
    restaurantCode: 'SS-VENUE-001',
    role: 'venue_staff'
  };

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [tickets, setTickets] = useState<RedemptionTicket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchVenueRedemptions(staff.venueId)
      .then((rows) => {
        if (mounted) setTickets(rows);
      })
      .catch((e) => console.error(e))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [staff.venueId, refreshTrigger]);

  const redeemedTickets = tickets.filter((t) => t.status === 'redeemed');
  const totalSavingsProcessed = redeemedTickets.reduce((sum, t) => sum + Number(t.savings || 0), 0);

  const filtered = redeemedTickets.filter(
    (t) =>
      t.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.dealTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-[#0F172A]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="text-xl font-serif font-bold text-[#0F172A]">Venue Redemption Ledger</h3>
            {staff.restaurantCode && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F8FAFC] text-[#B45309] border border-[#E2E8F0] font-bold">
                {staff.restaurantCode}
              </span>
            )}
          </div>
          <p className="text-xs text-[#475569]">
            Confirmed guest redemptions and total member savings processed at {staff.venueName}.
          </p>
        </div>

        <div className="bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2 rounded-2xl flex items-center space-x-3">
          <TrendingUp className="w-5 h-5 text-[#C87D55]" />
          <div>
            <p className="text-[10px] uppercase font-mono text-[#475569]">Savings Processed</p>
            <p className="text-base font-mono font-extrabold text-[#C87D55]">
              R {totalSavingsProcessed.toLocaleString('en-ZA')}
            </p>
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
        <input
          type="text"
          placeholder="Search by member name, deal title or code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl pl-10 pr-4 py-2.5 text-xs text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#C87D55]"
        />
      </div>

      {/* Ledger Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2E8F0] text-[#475569] uppercase font-mono bg-[#F8FAFC]">
              <th className="pb-3 px-4">Code</th>
              <th className="pb-3 px-4">Member</th>
              <th className="pb-3 px-4">Tier</th>
              <th className="pb-3 px-4">Deal / Privilege</th>
              <th className="pb-3 px-4">Savings</th>
              <th className="pb-3 px-4">Confirmed At</th>
              <th className="pb-3 px-4">Staff Host</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filtered.map((tix) => (
              <tr key={tix.id} className="hover:bg-[#F8FAFC] transition-colors text-[#0F172A]">
                <td className="py-3 px-4 font-mono font-bold text-[#B45309]">{tix.code}</td>
                <td className="py-3 px-4 font-semibold text-[#0F172A]">{tix.memberName}</td>
                <td className="py-3 px-4 font-mono text-[#64748B] uppercase">{tix.memberTier}</td>
                <td className="py-3 px-4 text-[#0F172A]">{tix.dealTitle}</td>
                <td className="py-3 px-4 font-mono font-bold text-[#047857]">R {tix.savings}</td>
                <td className="py-3 px-4 font-mono text-[#64748B]">
                  {tix.redeemedAt
                    ? new Date(tix.redeemedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '-'}
                </td>
                <td className="py-3 px-4 text-[#64748B]">{tix.redeemedByStaffName || 'Staff'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="py-12 text-center text-xs text-[#64748B]">
            {loading ? 'Loading venue ledger...' : 'No redeemed tickets found matching your search.'}
          </div>
        )}
      </div>
    </div>
  );
};
