/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserRole, Member, StaffUser } from '../types/club';
import { getMembers, getCurrentMember, getStaffUsers, getActiveStaff } from '../services/clubService';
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
        
        {/* Left: Back to Home Button & S² Brand Mark */}
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={onBackToHome}
            className="flex items-center space-x-2 text-xs font-semibold text-[#111827] bg-white px-3.5 py-1.5 rounded-full border border-[#E2E8F0] shadow-2xs hover:bg-[#F8FAFC] transition-all"
            title="Back to Home"
          >
            <span>Back to Home</span>
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FBBF24] to-[#D97706] flex items-center justify-center text-[#111827] shadow-xs">
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
          </button>

          <div className="hidden sm:flex items-center space-x-2.5 cursor-pointer" onClick={() => onRefresh()}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FBBF24] to-[#D97706] flex items-center justify-center shadow-xs text-[#111827] font-bold text-base">
              S²
            </div>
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

        {/* Center: Portal Switcher Pill Container */}
        <div className="hidden md:flex items-center bg-[#F8FAFC] px-2 py-1.5 rounded-full border border-[#E2E8F0]">
          <div className="flex space-x-1 text-xs font-medium">
            {(currentMember?.role === 'admin' || currentMember?.role === 'member') && (
              <button
                type="button"
                onClick={() => {
                  if (currentMember?.role === 'venue_staff') return;
                  onRoleChange('member');
                  onRefresh();
                }}
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center space-x-1.5 ${
                  currentRole === 'member'
                    ? 'bg-gradient-to-r from-[#FBBF24] to-[#D97706] text-[#111827] font-bold shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Member Pass</span>
              </button>
            )}

            {(currentMember?.role === 'admin' || currentMember?.role === 'venue_staff') && (
              <button
                type="button"
                onClick={() => {
                  if (currentMember?.role === 'member') return;
                  onRoleChange('venue_staff');
                  onRefresh();
                }}
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center space-x-1.5 ${
                  currentRole === 'venue_staff'
                    ? 'bg-gradient-to-r from-[#FBBF24] to-[#D97706] text-[#111827] font-bold shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-white'
                }`}
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Venue Staff</span>
              </button>
            )}

            {currentMember?.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  if (currentMember?.role === 'member' || currentMember?.role === 'venue_staff') return;
                  onRoleChange('admin');
                  onRefresh();
                }}
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center space-x-1.5 ${
                  currentRole === 'admin'
                    ? 'bg-gradient-to-r from-[#FBBF24] to-[#D97706] text-[#111827] font-bold shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Team Ops</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Active User / Staff Badge in Soft Gold */}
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
                : 'Admin Team'}
            </span>
          </div>
        </div>

      </div>

      {/* Mobile Portal Navigation Bar */}
      <div className="md:hidden flex items-center justify-around bg-white border-t border-[#E2E8F0] py-2.5 px-4 text-xs font-medium">
        {(currentMember?.role === 'admin' || currentMember?.role === 'member') && (
          <button
            type="button"
            onClick={() => {
              if (currentMember?.role === 'venue_staff') return;
              onRoleChange('member');
              onRefresh();
            }}
            className={`flex flex-col items-center space-y-1 ${currentRole === 'member' ? 'text-[#D97706] font-bold' : 'text-[#6B7280]'}`}
          >
            <User className="w-4 h-4" />
            <span>Member Pass</span>
          </button>
        )}
        {(currentMember?.role === 'admin' || currentMember?.role === 'venue_staff') && (
          <button
            type="button"
            onClick={() => {
              if (currentMember?.role === 'member') return;
              onRoleChange('venue_staff');
              onRefresh();
            }}
            className={`flex flex-col items-center space-y-1 ${currentRole === 'venue_staff' ? 'text-[#D97706] font-bold' : 'text-[#6B7280]'}`}
          >
            <Utensils className="w-4 h-4" />
            <span>Venue Staff</span>
          </button>
        )}
        {currentMember?.role === 'admin' && (
          <button
            type="button"
            onClick={() => {
              if (currentMember?.role === 'member' || currentMember?.role === 'venue_staff') return;
              onRoleChange('admin');
              onRefresh();
            }}
            className={`flex flex-col items-center space-y-1 ${currentRole === 'admin' ? 'text-[#D97706] font-bold' : 'text-[#6B7280]'}`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Team Ops</span>
          </button>
        )}
      </div>
    </header>
  );
};
