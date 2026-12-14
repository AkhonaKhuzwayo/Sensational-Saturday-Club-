/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Member } from '../../types/club';
import { getMemberPassCode } from '../../services/clubService';
import { Crown, Sparkles, TrendingUp, Calendar, ArrowUpRight, Shield, QrCode, Copy, Check } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface VirtualMemberPassProps {
  member: Member;
  onOpenUpgrade: () => void;
  onExploreDeals: () => void;
}

export const VirtualMemberPass: React.FC<VirtualMemberPassProps> = ({ member, onOpenUpgrade, onExploreDeals }) => {
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const isFree = String(member.tier).toLowerCase() === 'free';
  const passCode = getMemberPassCode(member);
  const qrPayload = JSON.stringify({
    pass_code: passCode,
    member_id: member.id,
  });

  const handleCopyPassCode = () => {
    navigator.clipboard.writeText(passCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-white border border-[#E5E7EB] shadow-sm p-6 sm:p-8 text-[#111827]">
      <div className="relative z-10">
        {/* Top Header inside Pass */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
          <div className="flex items-center space-x-4">
            <img
              src={member.avatarUrl}
              alt={member.fullName}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#F59E0B] shadow-sm"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] tracking-widest uppercase font-mono px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] border border-[#F59E0B]/30 font-bold">
                  {String(member.tier).toUpperCase()} PASS
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                  ● {member.status}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#111827] mt-1 tracking-tight">
                {member.fullName}
              </h2>
              <p className="text-xs text-[#6B7280] font-mono mt-0.5">
                Pass Code: <strong className="text-[#D97706]">{passCode}</strong> • Member Since {member.joinedDate}
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center">
            <button
              onClick={onOpenUpgrade}
              className="px-4 py-2 bg-gradient-to-r from-[#F59E0B] to-[#D97706] hover:from-[#f59e0bf0] hover:to-[#b45309] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all flex items-center space-x-1.5"
            >
              <Crown className="w-4 h-4" />
              <span>Upgrade Pass</span>
            </button>
            <span className="text-[10px] text-[#6B7280] mt-1.5 font-mono">Unlock VIP Privileges</span>
          </div>
        </div>

        {/* Stats, Quota & Scannable QR Pass Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-6">
          
          {/* Saved So Far Counter (Primary Hero KPI Card: High-contrast #111827 dark card with #F59E0B gold highlights) */}
          <div className="bg-[#111827] border border-[#374151] rounded-2xl p-5 flex items-center justify-between text-white shadow-xl">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#9CA3AF] font-medium flex items-center">
                <TrendingUp className="w-3.5 h-3.5 mr-1.5 text-[#F59E0B]" /> Saved So Far
              </p>
              <p className="text-3xl font-extrabold text-[#F5F2EB] font-mono mt-1">
                R {member.savedSoFar.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#F59E0B]/20 border border-[#F59E0B]/40 flex items-center justify-center text-[#F59E0B]">
              <Sparkles className="w-6 h-6" />
            </div>
          </div>

          {/* Quota Indicator */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-widest text-[#6B7280] font-medium flex items-center">
                <Calendar className="w-3.5 h-3.5 mr-1.5 text-[#D97706]" /> Monthly Discounts
              </p>
              <span className="text-xs font-mono text-[#D97706] font-semibold">
                {member.monthlyLimit === -1 || member.monthlyLimit <= 0
                  ? 'Unlimited'
                  : `${member.monthlyRedemptionsUsed} / ${member.monthlyLimit} used`}
              </span>
            </div>
            <div className="mt-2">
              <p className="text-sm font-semibold text-[#111827]">
                {member.monthlyLimit === -1 || member.monthlyLimit <= 0 ? (
                  <span className="text-[#111827]">
                    Unlimited monthly discounts active on your pass.
                  </span>
                ) : member.monthlyRedemptionsUsed >= member.monthlyLimit ? (
                  <span className="text-amber-600">
                    Monthly allowance redeemed. Upgrade for more discounts!
                  </span>
                ) : (
                  <span>
                    {Math.max(0, member.monthlyLimit - member.monthlyRedemptionsUsed)} of {member.monthlyLimit} restaurant discount{member.monthlyLimit > 1 ? 's' : ''} remaining this month
                  </span>
                )}
              </p>
              <div className="w-full bg-[#F3F4F6] h-2 rounded-full overflow-hidden mt-2 border border-[#E5E7EB]">
                <div
                  className="bg-gradient-to-r from-[#F59E0B] to-[#D97706] h-full transition-all duration-500"
                  style={{
                    width:
                      member.monthlyLimit === -1 || member.monthlyLimit <= 0
                        ? '100%'
                        : `${Math.min(100, (member.monthlyRedemptionsUsed / Math.max(1, member.monthlyLimit)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Scannable Member QR Pass & Code */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex items-center justify-between gap-4 shadow-sm">
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-[#D97706] font-mono flex items-center font-bold">
                <QrCode className="w-3.5 h-3.5 mr-1.5" /> Scannable Member Pass
              </p>
              <p className="text-base font-mono font-black tracking-wider text-[#111827]">
                {passCode}
              </p>
              <button
                type="button"
                onClick={handleCopyPassCode}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#F8F9FA] hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[11px] font-mono text-[#111827] transition-all"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600 font-bold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#6B7280]" />
                    <span>Copy Pass Code</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-2 bg-white rounded-xl shrink-0 shadow-sm border border-[#E5E7EB]">
              <QRCodeSVG
                value={qrPayload}
                size={84}
                bgColor="#FFFFFF"
                fgColor="#0E0E0E"
                level="M"
              />
            </div>
          </div>

        </div>

        {/* Bottom Quick Action Banner */}
        <div className="mt-6 pt-4 border-t border-[#3B2B1B] flex flex-col sm:flex-row items-center justify-between text-xs text-[#B8AFA2] gap-3">
          <p className="flex items-center">
            <Shield className="w-4 h-4 text-[#E0A94E] mr-2" />
            Show this QR code or Pass Code to restaurant staff for instant verification
          </p>
          <button
            onClick={onExploreDeals}
            className="text-[#E0A94E] hover:text-[#f5bc5a] font-bold flex items-center space-x-1 underline underline-offset-4"
          >
            <span>Explore Saturday Deals & Venues</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
