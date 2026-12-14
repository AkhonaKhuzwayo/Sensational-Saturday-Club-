/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Member, MemberTier } from '../../types/club';
import { updateMemberTier } from '../../services/clubService';
import { Crown, Check, X, Shield, Sparkles } from 'lucide-react';

interface TierUpgradeModalProps {
  member: Member;
  onClose: () => void;
  onUpdated: (updatedMember: Member) => void;
}

export const TierUpgradeModal: React.FC<TierUpgradeModalProps> = ({ member, onClose, onUpdated }) => {
  const tiers: { tier: MemberTier; price: string; title: string; description: string; benefits: string[] }[] = [
    {
      tier: 'free',
      price: 'R 0.00 / mo',
      title: 'Free Plan',
      description: 'Account required. Enjoy 1 restaurant discount per month across partner dining rooms.',
      benefits: ['1 restaurant discount per month', 'Digital Member Pass & QR Code', 'Live partner menu access']
    },
    {
      tier: 'student',
      price: 'R 50.00 / mo',
      title: 'Student Plan',
      description: 'Free plan + 2 additional restaurant discounts per month for verified tertiary students.',
      benefits: ['3 total restaurant discounts per month', 'Student-verified digital pass', 'Any-day partner specials']
    },
    {
      tier: 'family',
      price: 'R 100.00 / mo',
      title: 'Family Plan',
      description: 'Up to 5 members on one shared plan, where each member gets 5 restaurant discounts per month.',
      benefits: ['Up to 5 members on one plan', '5 discounts per month per member', 'Priority group dining & savings tracker']
    }
  ];

  const handleSelectTier = (tier: MemberTier) => {
    const updated = updateMemberTier(member.id, tier);
    onUpdated(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#171214] border-2 border-[#C8963E]/60 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#F5F2EB] my-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#0E0E0E] border border-[#3B2B1B] flex items-center justify-center text-[#B8AFA2] hover:text-[#F5F2EB]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center pb-6 border-b border-[#3B2B1B] space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-widest text-[#E0A94E] px-3 py-1 rounded-full bg-[#3B2B1B] border border-[#E0A94E]/30">
            Membership Plans
          </span>
          <h3 className="text-2xl font-serif font-bold text-[#F5F2EB]">
            Upgrade Your Sensational Saturday Pass
          </h3>
          <p className="text-xs text-[#B8AFA2] max-w-lg mx-auto">
            Choose your tier to unlock monthly restaurant discounts across Durban's premier dining rooms.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-6">
          {tiers.map(t => {
            const isCurrent = String(member.tier).toLowerCase() === String(t.tier).toLowerCase();

            return (
              <div
                key={t.tier}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all relative ${
                  isCurrent
                    ? 'bg-gradient-to-br from-[#1C1113] to-[#3B2B1B]/40 border-[#E0A94E]'
                    : 'bg-[#0E0E0E] border-[#3B2B1B] hover:border-[#E0A94E]/50'
                }`}
              >
                {isCurrent && (
                  <div className="absolute top-4 right-4 bg-[#E0A94E] text-[#0E0E0E] text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                    Current Pass
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Crown className="w-5 h-5 text-[#E0A94E]" />
                    <span className="text-sm font-bold font-mono text-[#E0A94E]">{t.tier}</span>
                  </div>

                  <h4 className="text-lg font-serif font-bold text-[#F5F2EB]">{t.title}</h4>
                  <p className="text-xs text-[#B8AFA2]">{t.description}</p>

                  <div className="pt-2">
                    <p className="text-2xl font-mono font-black text-[#F5F2EB]">{t.price}</p>
                  </div>

                  <ul className="space-y-1.5 pt-2 border-t border-[#3B2B1B] text-xs text-[#B8AFA2]">
                    {t.benefits.map((b, idx) => (
                      <li key={idx} className="flex items-center space-x-2">
                        <Check className="w-3.5 h-3.5 text-[#E0A94E]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6">
                  <button
                    onClick={() => handleSelectTier(t.tier)}
                    disabled={isCurrent}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                      isCurrent
                        ? 'bg-[#3B2B1B] text-[#B8AFA2] cursor-default'
                        : 'bg-gradient-to-r from-[#E0A94E] to-[#D97724] hover:from-[#f5bc5a] hover:to-[#e08329] text-[#0E0E0E] shadow-lg'
                    }`}
                  >
                    {isCurrent ? 'Active Tier' : `Select ${t.tier}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[#3B2B1B] flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-[#3B2B1B] hover:bg-[#3B2B1B]/80 text-[#F5F2EB] font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
};
