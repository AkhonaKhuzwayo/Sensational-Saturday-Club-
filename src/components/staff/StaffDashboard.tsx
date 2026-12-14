/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { StaffUser } from '../../types/club';
import { StaffValidator } from './StaffValidator';
import { StaffRedemptionLog } from './StaffRedemptionLog';
import {
  QrCode,
  ClipboardList,
  ChevronsLeft,
  ChevronsRight,
  Utensils,
  Lock,
} from 'lucide-react';

interface StaffDashboardProps {
  activeStaff: StaffUser;
  refreshTrigger: number;
  onTicketConfirmed: () => void;
}

type StaffSection = 'scanner' | 'ledger';

export const StaffDashboard: React.FC<StaffDashboardProps> = ({
  activeStaff,
  refreshTrigger,
  onTicketConfirmed,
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

  const [activeSection, setActiveSection] = useState<StaffSection>('scanner');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  const navItems: Array<{
    id: StaffSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'scanner', label: 'Scan / Enter QR', icon: QrCode },
    { id: 'ledger', label: 'Redemption Ledger', icon: ClipboardList },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-6 items-start">
      {/* Collapsible Left Sidebar Navigation */}
      <aside
        className={`bg-white border border-[#E2E8F0] rounded-2xl flex flex-col justify-between shrink-0 transition-all duration-200 w-full shadow-sm ${
          sidebarCollapsed ? 'md:w-[76px]' : 'md:w-64'
        }`}
      >
        <div className="p-3 space-y-4">
          {/* Assigned Restaurant Identity */}
          <div
            className={`flex items-center gap-3 px-2.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] ${
              sidebarCollapsed ? 'md:justify-center' : ''
            }`}
            title={`${staff.venueName} (${staff.restaurantCode || 'Venue'})`}
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#C87D55] to-[#B45309] flex items-center justify-center text-white shrink-0 shadow-sm">
              <Utensils className="w-4 h-4" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase text-[#B45309] flex items-center gap-1 font-bold">
                  <Lock className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{staff.restaurantCode || 'STAFF'}</span>
                </p>
                <p className="text-xs font-serif font-bold text-[#0F172A] truncate">
                  {staff.venueName}
                </p>
              </div>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    sidebarCollapsed ? 'md:justify-center md:px-0 md:w-full' : 'w-full'
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-[#C87D55] to-[#B45309] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className={sidebarCollapsed ? 'md:hidden' : ''}>{item.label}</span>

                  {/* Hover Tooltip when collapsed on desktop */}
                  {sidebarCollapsed && (
                    <span className="hidden md:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] text-xs font-mono whitespace-nowrap z-50 shadow-xl">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Collapse / Expand Toggle (<< / >>) */}
        <div className="hidden md:block p-3 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono text-[#475569] hover:text-[#C87D55] hover:bg-[#F1F5F9] transition-colors ${
              sidebarCollapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            {!sidebarCollapsed && <span>Collapse</span>}
            {sidebarCollapsed ? (
              <ChevronsRight className="w-4 h-4" />
            ) : (
              <ChevronsLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 w-full space-y-6">
        {activeSection === 'scanner' && (
          <StaffValidator
            activeStaff={activeStaff}
            onTicketConfirmed={onTicketConfirmed}
            allowVenueSwitch={false}
          />
        )}

        {activeSection === 'ledger' && (
          <StaffRedemptionLog
            activeStaff={activeStaff}
            refreshTrigger={refreshTrigger}
          />
        )}
      </div>
    </div>
  );
};
