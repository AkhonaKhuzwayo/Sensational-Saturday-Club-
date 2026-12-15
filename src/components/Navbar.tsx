/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserRole, Member, StaffUser } from '../types/club';
import { getMembers, getCurrentMember, getStaffUsers, getActiveStaff, signOutClubAccount } from '../services/clubService';
import { ShieldCheck, Utensils, User, WifiOff, ArrowLeft } from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onRefresh: () => void;
  onBackToHome: () => void;
  member?: Member;
  activeStaff?: StaffUser;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onRoleChange,
  onRefresh,
  onBackToHome,
  member: propMember,
  activeStaff: propStaff,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  const currentMember = propMember || getCurrentMember();
  const activeStaff = propStaff || getActiveStaff();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-[#E2E8F0] text-[#111827] shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Left: Brand Title */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2.5 cursor-pointer" onClick={() => onRefresh()}>
            <div>
              <div className="flex items-center space-x-1">
                <span className="font-serif italic text-base tracking-tight text-[#111827]">Sensational</span>
                <span className="font-sans font-black tracking-widest text-[10px] uppercase text-[#111827]">
                  Saturday
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Active User / Staff Badge and Sign Out Button */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-1.5 rounded-xl text-xs text-[#B45309] shadow-2xs font-medium">
            <img
              src={currentRole === 'member' ? currentMember.avatarUrl : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
              alt="Avatar"
              className="w-5 h-5 rounded-full object-cover border border-[#F59E0B]"
            />
            <span className="hidden sm:inline font-semibold">
              {currentRole === 'member'
                ? currentMember.fullName
                : currentRole === 'venue_staff'
                ? `${activeStaff.name}${activeStaff.restaurantCode ? ` (${activeStaff.restaurantCode})` : ''}`
                : 'Team Ops Admin'}
            </span>
          </div>

          <button
            type="button"
            onClick={async () => {
              await signOutClubAccount();
              onBackToHome();
              onRefresh();
            }}
            className="px-3.5 py-1.5 bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-2xs"
            title="Sign Out"
          >
            Sign Out
          </button>
        </div>

      </div>
    </header>
  );
};
