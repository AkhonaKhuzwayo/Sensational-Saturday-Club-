/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserRole, Deal, RedemptionTicket, Profile, Venue, StaffUser, MembershipTier } from './types/club';
import {
  getCurrentMember,
  getVenues,
  getDeals,
  getTickets,
  getActiveStaff,
  fetchCurrentProfile,
  fetchVenues,
  fetchTeamRedemptionTickets,
  fetchCurrentStaffContext,
} from './services/clubService';

import { LandingPage } from './components/LandingPage';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/auth/AuthModal';
import { VirtualMemberPass } from './components/member/VirtualMemberPass';
import { VenueDealExplorer } from './components/member/VenueDealExplorer';
import { RedemptionModal } from './components/member/RedemptionModal';
import { RedemptionHistory } from './components/member/RedemptionHistory';
import { TierUpgradeModal } from './components/member/TierUpgradeModal';

import { StaffDashboard } from './components/staff/StaffDashboard';

import { AdminDashboard } from './components/admin/AdminDashboard';
import { ArrowLeft } from 'lucide-react';

export default function App() {
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Auth Modal state
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signup');
  const [authInitialTier, setAuthInitialTier] = useState<MembershipTier>('free');

  // Modals
  const [selectedDealForRedemption, setSelectedDealForRedemption] = useState<Deal | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState<boolean>(false);

  // Live Data states (initialized with sync defaults, hydrated asynchronously from Supabase)
  const [member, setMember] = useState<Profile>(() => getCurrentMember());
  const [venues, setVenues] = useState<Venue[]>(() => getVenues());
  const [deals] = useState<Deal[]>(() => getDeals());
  const [tickets, setTickets] = useState<RedemptionTicket[]>(() => getTickets());
  const [activeStaff, setActiveStaff] = useState<StaffUser>(() => getActiveStaff());

  useEffect(() => {
    let active = true;
    async function hydrateLiveState() {
      try {
        const [liveVenues, liveProfile, liveTickets, liveStaff] = await Promise.all([
          fetchVenues(),
          fetchCurrentProfile(),
          fetchTeamRedemptionTickets({ status: 'all' }),
          fetchCurrentStaffContext(),
        ]);
        if (!active) return;
        setVenues(liveVenues);
        if (liveProfile) {
          setMember(liveProfile);
        }
        setTickets(liveTickets);
        setActiveStaff(liveStaff);
      } catch (e) {
        console.error('Failed to hydrate live state:', e);
      }
    }
    hydrateLiveState();
    return () => {
      active = false;
    };
  }, [refreshKey, currentRole]);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // If viewing landing page
  if (currentRole === null) {
    return (
      <div>
        <LandingPage
          deals={deals}
          venues={venues}
          member={member}
          onSelectDeal={() => {
            // Require sign in / account creation before redemption
            setAuthInitialMode('signup');
            setAuthInitialTier('free');
            setAuthModalOpen(true);
          }}
          onOpenUpgrade={() => {
            setAuthInitialMode('signup');
            setAuthInitialTier('student');
            setAuthModalOpen(true);
          }}
          onNavigateToPortal={() => {
            setAuthInitialMode('signup');
            setAuthInitialTier('free');
            setAuthModalOpen(true);
          }}
          onOpenAuth={(mode) => {
            setAuthInitialMode(mode);
            setAuthModalOpen(true);
          }}
          onSelectPlan={(tier) => {
            setAuthInitialMode('signup');
            setAuthInitialTier(tier);
            setAuthModalOpen(true);
          }}
        />

        {/* Auth Modal */}
        {authModalOpen && (
          <AuthModal
            initialMode={authInitialMode}
            initialTier={authInitialTier}
            onClose={() => setAuthModalOpen(false)}
            onSuccess={(role) => {
              setAuthModalOpen(false);
              setCurrentRole(role);
              handleRefresh();
            }}
          />
        )}

        {/* Redemption Modal if triggered */}
        {selectedDealForRedemption && (
          <RedemptionModal
            deal={selectedDealForRedemption}
            member={member}
            onClose={() => setSelectedDealForRedemption(null)}
            onTicketCreated={() => {
              handleRefresh();
            }}
          />
        )}

        {/* Tier Upgrade Modal if triggered */}
        {showUpgradeModal && (
          <TierUpgradeModal
            member={member}
            onClose={() => setShowUpgradeModal(false)}
            onUpdated={() => {
              handleRefresh();
            }}
          />
        )}
      </div>
    );
  }

  // Otherwise, display authenticated portal view with a "Back to Home" button in navbar
  return (
    <div className="w-full max-w-full overflow-x-clip min-h-screen bg-[#F8FAFC] text-[#111827] font-sans selection:bg-[#F59E0B] selection:text-[#111827] relative">
      {/* Seamless Pure White Top Navbar */}
      <Navbar
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        onRefresh={handleRefresh}
        onBackToHome={() => setCurrentRole(null)}
        member={member}
        activeStaff={activeStaff}
      />

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10 space-y-10">
        {/* PORTAL 1: MEMBER PORTAL */}
        {currentRole === 'member' && (
          <div className="space-y-10 animate-fade-in">
            <VirtualMemberPass
              member={member}
              onOpenUpgrade={() => setShowUpgradeModal(true)}
              onExploreDeals={() => {
                const elem = document.getElementById('deal-explorer');
                if (elem) elem.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            <div id="deal-explorer">
              <VenueDealExplorer
                deals={deals}
                venues={venues}
                member={member}
                onSelectDeal={(deal) => setSelectedDealForRedemption(deal)}
                onOpenUpgrade={() => setShowUpgradeModal(true)}
              />
            </div>

            <RedemptionHistory tickets={tickets} member={member} />
          </div>
        )}

        {/* PORTAL 2: RESTAURANT STAFF PORTAL */}
        {currentRole === 'venue_staff' && (
          <div className="animate-fade-in">
            <StaffDashboard
              activeStaff={activeStaff}
              refreshTrigger={refreshKey}
              onTicketConfirmed={handleRefresh}
            />
          </div>
        )}

        {/* PORTAL 3: ADMIN OPS DASHBOARD */}
        {currentRole === 'admin' && (
          <div className="space-y-10 animate-fade-in">
            <AdminDashboard />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white py-8 mt-20 text-center text-xs text-[#6B7280]">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-serif italic text-sm text-[#D97706]">Sensational Saturday Club — Durban</p>
          <p>Exclusive Nightlife, Editorial Dining & VIP Verification Platform.</p>
        </div>
      </footer>

      {/* Redemption Code Modal */}
      {selectedDealForRedemption && (
        <RedemptionModal
          deal={selectedDealForRedemption}
          member={member}
          onClose={() => setSelectedDealForRedemption(null)}
          onTicketCreated={() => {
            handleRefresh();
          }}
        />
      )}

      {/* Tier Upgrade Modal */}
      {showUpgradeModal && (
        <TierUpgradeModal
          member={member}
          onClose={() => setShowUpgradeModal(false)}
          onUpdated={() => {
            handleRefresh();
          }}
        />
      )}
    </div>
  );
}
