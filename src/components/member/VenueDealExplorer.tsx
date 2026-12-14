/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Deal, Venue, Member } from '../../types/club';
import { Search, MapPin, ArrowRight, Sparkles } from 'lucide-react';

interface VenueDealExplorerProps {
  deals: Deal[];
  venues: Venue[];
  member: Member;
  onSelectDeal: (deal: Deal) => void;
  onOpenUpgrade: () => void;
}

export const VenueDealExplorer: React.FC<VenueDealExplorerProps> = ({
  deals,
  venues,
  member,
  onSelectDeal,
  onOpenUpgrade
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedArea, setSelectedArea] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const areas = ['All', 'Rosebank', 'Umhlanga', 'Maboneng', 'Gardens'];
  const categories = ['All', 'Dining', 'Nightlife', 'Intro'];

  const filteredDeals = deals.filter(deal => {
    const matchesSearch = deal.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          deal.venueName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          deal.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesArea = selectedArea === 'All' || deal.area === selectedArea;
    const matchesCategory = selectedCategory === 'All' || deal.category === selectedCategory;
    return matchesSearch && matchesArea && matchesCategory;
  });

  const tierRanks: Record<string, number> = { FREE: 1, STUDENT: 2, STANDARD: 3, FAMILY: 4 };
  const memberRank = tierRanks[(member.tier || 'free').toUpperCase()] || 1;

  return (
    <div className="space-y-6">

      {/* Search & Filters Header */}
      <div className="bg-white border border-[#E5E7EB] rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-serif font-bold text-[#111827]">Saturday Venue &amp; Deal Explorer</h3>
            <p className="text-xs text-[#4B5563]">Discover exclusive dining tables, speakeasies and rooftop sunset lounges across South Africa.</p>
          </div>

          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
            <input
              type="text"
              placeholder="Search venues, cocktails, steaks, areas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#F9FAFB] border border-[#D1D5DB] rounded-2xl pl-10 pr-4 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none focus:border-[#F59E0B]"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5E7EB]">
          <span className="text-xs uppercase font-mono text-[#4B5563] mr-2">Area:</span>
          {areas.map(area => (
            <button
              key={area}
              onClick={() => setSelectedArea(area)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                selectedArea === area
                  ? 'bg-[#F59E0B] text-white font-bold shadow-sm'
                  : 'bg-[#F3F4F6] text-[#374151] hover:text-[#111827] border border-[#E5E7EB]'
              }`}
            >
              {area}
            </button>
          ))}

          <div className="h-4 w-[1px] bg-[#E5E7EB] mx-2 hidden sm:block" />

          <span className="text-xs uppercase font-mono text-[#4B5563] mr-2">Category:</span>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-[#D97706] text-white font-bold shadow-sm'
                  : 'bg-[#F3F4F6] text-[#374151] hover:text-[#111827] border border-[#E5E7EB]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Deals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDeals.map(deal => {
          const dealRank = tierRanks[(deal.minimumTier || 'free').toUpperCase()] || 1;
          const isEligible = memberRank >= dealRank;

          return (
            <div
              key={deal.id}
              className="group relative rounded-3xl bg-white border border-[#E5E7EB] hover:border-[#F59E0B] transition-all duration-300 flex flex-col overflow-hidden shadow-sm hover:-translate-y-1"
            >
              {/* Image Header with Tag */}
              <div className="relative h-52 w-full overflow-hidden">
                <img
                  src={deal.imageUrl}
                  alt={deal.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Tag Badge */}
                <div className="absolute top-3 left-3 bg-white border border-[#CBD5E1] px-3.5 py-1.5 rounded-full shadow-md">
                  <span className="text-[10px] font-black tracking-widest text-[#B45309] uppercase">
                    {deal.tag}
                  </span>
                </div>

                {/* Area Badge */}
                <div className="absolute top-3 right-3 bg-white border border-[#CBD5E1] px-3 py-1.5 rounded-full flex items-center space-x-1 shadow-md">
                  <MapPin className="w-3 h-3 text-[#D97706]" />
                  <span className="text-[10px] font-bold text-[#111827]">{deal.area}</span>
                </div>
              </div>

              {/* Deal Content */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#374151]">{deal.venueName}</span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#B45309] font-bold">
                      Tier: {deal.minimumTier}+
                    </span>
                  </div>

                  <h4 className="text-lg font-serif font-bold text-[#111827] mt-1 group-hover:text-[#D97706] transition-colors">
                    {deal.title}
                  </h4>

                  <p className="text-xs text-[#4B5563] mt-2 line-clamp-2">
                    {deal.description}
                  </p>
                </div>

                {/* Pricing & CTA */}
                <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-lg font-mono font-extrabold text-[#111827]">
                        R {deal.discountedPrice}
                      </span>
                      {deal.originalPrice > deal.discountedPrice && (
                        <span className="text-xs font-mono text-[#6B7280] line-through">
                          R {deal.originalPrice}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-emerald-700 font-bold">
                      You save R {deal.savings}
                    </p>
                  </div>

                  {isEligible ? (
                    <button
                      onClick={() => onSelectDeal(deal)}
                      className="px-4 py-2.5 bg-gradient-to-r from-[#F59E0B] to-[#D97706] hover:from-[#F59E0B] hover:to-[#B45309] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all flex items-center space-x-1"
                    >
                      <span>Redeem</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={onOpenUpgrade}
                      className="px-3.5 py-2 bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]/40 hover:bg-[#FDE68A] font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all flex items-center space-x-1"
                    >
                      <span>Upgrade Needed</span>
                    </button>
                  )}
                </div>

              </div>
            </div>
          );
        })}
      </div>

      {filteredDeals.length === 0 && (
        <div className="bg-white border border-[#E5E7EB] rounded-3xl p-12 text-center space-y-3 shadow-sm">
          <Sparkles className="w-10 h-10 text-[#D97706] mx-auto" />
          <h4 className="text-lg font-serif font-bold text-[#111827]">No Saturday deals found</h4>
          <p className="text-xs text-[#4B5563]">Try searching for another area, venue or category.</p>
        </div>
      )}

    </div>
  );
};