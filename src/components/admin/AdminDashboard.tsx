/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  RedemptionTicket,
  Venue,
  RestaurantMenuItem,
  StaffMemberRecord,
  TeamDashboardMetrics,
  StaffUser,
  MembershipPlanConfig,
  MembershipTier,
  Profile,
} from '../../types/club';
import {
  fetchTeamRedemptionTickets,
  fetchTeamDashboardMetrics,
  fetchAllStaffMembers,
  voidRedemptionTicket,
  fetchVenues,
  registerVenue,
  deleteVenue,
  generateSmartRestaurantCode,
  fetchRestaurantMenus,
  saveRestaurantMenuItem,
  toggleRestaurantMenuAvailability,
  deleteRestaurantMenuItem,
  fetchMembershipPlans,
  saveMembershipPlanConfig,
  fetchCurrentStaffContext,
  getActiveStaff,
  adminCreateStaffAccount,
  adminCreateMemberAccount,
  getStoredPasswordForEmail,
  getMembers,
} from '../../services/clubService';
import { StaffValidator } from '../staff/StaffValidator';
import {
  ShieldCheck,
  LayoutDashboard,
  Store,
  Users,
  QrCode,
  CreditCard,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  ChevronRight,
  Ticket,
  TrendingUp,
  AlertOctagon,
  Search,
  Ban,
  Eye,
  X,
  CheckCircle2,
  Crown,
  Plus,
  Copy,
  Check,
  RefreshCw,
  ArrowLeft,
  Utensils,
  Edit3,
  Trash2,
  ToggleLeft,
  ToggleRight,
  GraduationCap,
  Save,
  Bell,
  Sparkles,
  Lock,
  Unlock,
  ArrowUpRight,
} from 'lucide-react';

type AdminSection = 'overview' | 'restaurants' | 'staff' | 'members' | 'scan' | 'billing';
type RestaurantDetailTab = 'staff' | 'menu';

export const AdminDashboard: React.FC = () => {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Core data states
  const [metrics, setMetrics] = useState<TeamDashboardMetrics | null>(null);
  const [tickets, setTickets] = useState<RedemptionTicket[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMemberRecord[]>([]);
  const [membersList, setMembersList] = useState<Profile[]>([]);
  const [memberSearch, setMemberSearch] = useState<string>('');
  const [venuesList, setVenuesList] = useState<Venue[]>([]);
  const [plans, setPlans] = useState<MembershipPlanConfig[]>([]);
  const [opsStaffContext, setOpsStaffContext] = useState<StaffUser>(() => getActiveStaff());
  const [loading, setLoading] = useState<boolean>(true);

  // Modals for adding staff & members
  const [staffModalOpen, setStaffModalOpen] = useState<boolean>(false);
  const [memberModalOpen, setMemberModalOpen] = useState<boolean>(false);
  const [newStaffName, setNewStaffName] = useState<string>('');
  const [newStaffEmail, setNewStaffEmail] = useState<string>('');
  const [newStaffPassword, setNewStaffPassword] = useState<string>('staff123');
  const [newStaffVenueId, setNewStaffVenueId] = useState<string>('');

  const [newMemberName, setNewMemberName] = useState<string>('');
  const [newMemberEmail, setNewMemberEmail] = useState<string>('');
  const [newMemberPassword, setNewMemberPassword] = useState<string>('member123');
  const [newMemberTier, setNewMemberTier] = useState<MembershipTier>('free');

  // 4-digit PIN Security Modal for Password Reveal (Per-row unlock state)
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(false);
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [unlockedUserIds, setUnlockedUserIds] = useState<Record<string, boolean>>({});
  const [pendingRevealUserId, setPendingRevealUserId] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  const [memberTierFilter, setMemberTierFilter] = useState<string>('all');
  const [staffModalError, setStaffModalError] = useState<string | null>(null);
  const [staffModalLoading, setStaffModalLoading] = useState<boolean>(false);
  const [memberModalError, setMemberModalError] = useState<string | null>(null);
  const [memberModalLoading, setMemberModalLoading] = useState<boolean>(false);

  // Overview filters & modals
  const [ticketSearch, setTicketSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [selectedTicket, setSelectedTicket] = useState<RedemptionTicket | null>(null);
  const [voidModalOpen, setVoidModalOpen] = useState<boolean>(false);
  const [voidReason, setVoidReason] = useState<string>('');
  const [chartMode, setChartMode] = useState<'venues' | 'tiers'>('venues');

  // Staff grouped sections state
  const [staffSearch, setStaffSearch] = useState<string>('');
  const [collapsedVenueGroups, setCollapsedVenueGroups] = useState<Record<string, boolean>>({});

  // Restaurants registration & deletion state
  const [newVenueName, setNewVenueName] = useState<string>('');
  const [newVenueArea, setNewVenueArea] = useState<string>('Umhlanga');
  const [newVenueCode, setNewVenueCode] = useState<string>('SS-VEN-001');
  const [codeManuallyEdited, setCodeManuallyEdited] = useState<boolean>(false);
  const [venueMsg, setVenueMsg] = useState<{ success: boolean; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [venueToDelete, setVenueToDelete] = useState<Venue | null>(null);
  const [deletingVenue, setDeletingVenue] = useState<boolean>(false);

  // Selected Restaurant detail view
  const [selectedRestaurant, setSelectedRestaurant] = useState<Venue | null>(null);
  const [restaurantSubTab, setRestaurantSubTab] = useState<RestaurantDetailTab>('staff');
  const [restaurantMenuItems, setRestaurantMenuItems] = useState<RestaurantMenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState<boolean>(false);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuSuccess, setMenuSuccess] = useState<string | null>(null);

  // Menu item form (Add / Edit)
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [menuItemName, setMenuItemName] = useState<string>('');
  const [menuDescription, setMenuDescription] = useState<string>('');
  const [menuCategory, setMenuCategory] = useState<string>('Mains');
  const [menuPriceZar, setMenuPriceZar] = useState<string>('');
  const [menuDiscountLabel, setMenuDiscountLabel] = useState<string>('');
  const [menuSaving, setMenuSaving] = useState<boolean>(false);

  // Billing plan editing state
  const [editingPlanTier, setEditingPlanTier] = useState<'free' | 'student' | 'family' | null>(null);
  const [planForm, setPlanForm] = useState<MembershipPlanConfig | null>(null);
  const [billingMessage, setBillingMessage] = useState<string | null>(null);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [met, tix, staff, vens, planConfigs, staffCtx, mems] = await Promise.all([
        fetchTeamDashboardMetrics(),
        fetchTeamRedemptionTickets({
          status: statusFilter as any,
          tier: tierFilter as any,
          search: ticketSearch,
        }),
        fetchAllStaffMembers(),
        fetchVenues(),
        fetchMembershipPlans(),
        fetchCurrentStaffContext(),
        getMembers(),
      ]);
      setMetrics(met);
      setTickets(tix);
      setStaffMembers(staff);
      setVenuesList(vens);
      setPlans(planConfigs);
      setOpsStaffContext(staffCtx);
      setMembersList(mems);
      if (!codeManuallyEdited && !newVenueName.trim()) {
        setNewVenueCode(generateSmartRestaurantCode('Venue', vens.length));
      }
    } catch (e) {
      console.error('Failed to load Team Ops dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim() || !newStaffEmail.trim() || !newStaffPassword.trim() || !newStaffVenueId) return;
    setStaffModalLoading(true);
    setStaffModalError(null);
    try {
      await adminCreateStaffAccount({
        fullName: newStaffName,
        email: newStaffEmail,
        password: newStaffPassword,
        venueId: newStaffVenueId,
      });
      setStaffModalOpen(false);
      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPassword('staff123');
      await loadDashboardData();
    } catch (err: any) {
      setStaffModalError(err.message || 'Failed to create staff account.');
    } finally {
      setStaffModalLoading(false);
    }
  };

  const handleCreateMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim() || !newMemberPassword.trim()) return;
    setMemberModalLoading(true);
    setMemberModalError(null);
    try {
      await adminCreateMemberAccount({
        fullName: newMemberName,
        email: newMemberEmail,
        password: newMemberPassword,
        tier: newMemberTier,
      });
      setMemberModalOpen(false);
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberPassword('member123');
      setNewMemberTier('free');
      await loadDashboardData();
    } catch (err: any) {
      setMemberModalError(err.message || 'Failed to create member account.');
    } finally {
      setMemberModalLoading(false);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPin = import.meta.env.VITE_ADMIN_REVEAL_PIN || '2026';
    if (enteredPin === correctPin) {
      if (pendingRevealUserId) {
        setUnlockedUserIds((prev) => ({ ...prev, [pendingRevealUserId]: true }));
        setPendingRevealUserId(null);
      }
      setPinModalOpen(false);
      setEnteredPin('');
      setPinError(null);
    } else {
      setPinError('Incorrect 4-digit PIN (default: 2026)');
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [statusFilter, tierFilter, ticketSearch]);

  // Auto-generate SS-<SHORT>-<NNN> code as Restaurant Name is typed
  useEffect(() => {
    if (!codeManuallyEdited) {
      if (newVenueName.trim()) {
        setNewVenueCode(generateSmartRestaurantCode(newVenueName, venuesList.length));
      } else {
        setNewVenueCode(generateSmartRestaurantCode('Venue', venuesList.length));
      }
    }
  }, [newVenueName, venuesList.length, codeManuallyEdited]);

  const loadRestaurantMenu = async (venueId: string) => {
    setMenuLoading(true);
    setMenuError(null);
    try {
      const items = await fetchRestaurantMenus(venueId, false);
      setRestaurantMenuItems(items);
    } catch (err: any) {
      setMenuError(err.message || 'Failed to load restaurant menu.');
    } finally {
      setMenuLoading(false);
    }
  };

  const openRestaurantDetail = (venue: Venue) => {
    setSelectedRestaurant(venue);
    setRestaurantSubTab('staff');
    resetMenuForm();
    loadRestaurantMenu(venue.id);
  };

  const resetMenuForm = () => {
    setEditingMenuId(null);
    setMenuItemName('');
    setMenuDescription('');
    setMenuCategory('Mains');
    setMenuPriceZar('');
    setMenuDiscountLabel('');
    setMenuError(null);
  };

  const handleRegenerateCode = () => {
    setCodeManuallyEdited(false);
    setNewVenueCode(generateSmartRestaurantCode(newVenueName || 'Venue', venuesList.length));
  };

  const handleRegisterVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVenueName.trim() || !newVenueArea.trim() || !newVenueCode.trim()) return;
    setVenueMsg(null);

    try {
      const created = await registerVenue({
        name: newVenueName,
        area: newVenueArea,
        restaurant_code: newVenueCode,
        is_active: true,
      });
      setVenueMsg({
        success: true,
        text: `Registered ${created.name} with code ${created.restaurant_code}`,
      });
      setNewVenueName('');
      setCodeManuallyEdited(false);
      await loadDashboardData();
    } catch (err: any) {
      setVenueMsg({ success: false, text: err.message || 'Failed to register restaurant.' });
    }
  };

  const handleConfirmDeleteVenue = async () => {
    if (!venueToDelete) return;
    setDeletingVenue(true);
    setVenueMsg(null);
    try {
      await deleteVenue(venueToDelete.id);
      setVenueMsg({
        success: true,
        text: `Deleted restaurant "${venueToDelete.name}" (${venueToDelete.restaurant_code}).`,
      });
      if (selectedRestaurant?.id === venueToDelete.id) {
        setSelectedRestaurant(null);
      }
      setVenueToDelete(null);
      await loadDashboardData();
    } catch (err: any) {
      setVenueMsg({
        success: false,
        text: err.message || 'Failed to delete restaurant. It may have linked records.',
      });
      setVenueToDelete(null);
    } finally {
      setDeletingVenue(false);
    }
  };

  const copyVenueCode = (code: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedId(code);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleVoidTicket = async (ticketId: string) => {
    try {
      await voidRedemptionTicket(ticketId, voidReason || 'Admin voided transaction');
      setVoidModalOpen(false);
      setSelectedTicket(null);
      setVoidReason('');
      await loadDashboardData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRestaurant || !menuItemName.trim()) return;

    setMenuSaving(true);
    setMenuError(null);
    setMenuSuccess(null);

    try {
      await saveRestaurantMenuItem({
        id: editingMenuId || undefined,
        venue_id: selectedRestaurant.id,
        item_name: menuItemName,
        description: menuDescription,
        category: menuCategory,
        price_zar: Number(menuPriceZar) || 0,
        member_discount_label: menuDiscountLabel,
        is_available: true,
      });
      setMenuSuccess(editingMenuId ? 'Menu item updated.' : 'Menu item added to live menu.');
      resetMenuForm();
      await loadRestaurantMenu(selectedRestaurant.id);
      setTimeout(() => setMenuSuccess(null), 3000);
    } catch (err: any) {
      setMenuError(err.message || 'Failed to save menu item.');
    } finally {
      setMenuSaving(false);
    }
  };

  const handleEditMenuItem = (item: RestaurantMenuItem) => {
    setEditingMenuId(item.id);
    setMenuItemName(item.item_name);
    setMenuDescription(item.description);
    setMenuCategory(item.category);
    setMenuPriceZar(String(item.price_zar));
    setMenuDiscountLabel(item.member_discount_label);
    setRestaurantSubTab('menu');
  };

  const handleToggleMenuAvailability = async (item: RestaurantMenuItem) => {
    if (!selectedRestaurant) return;
    setMenuError(null);
    try {
      await toggleRestaurantMenuAvailability(item.id, !item.is_available);
      await loadRestaurantMenu(selectedRestaurant.id);
    } catch (err: any) {
      setMenuError(err.message || 'Failed to update availability.');
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    if (!selectedRestaurant) return;
    setMenuError(null);
    try {
      await deleteRestaurantMenuItem(itemId);
      if (editingMenuId === itemId) resetMenuForm();
      await loadRestaurantMenu(selectedRestaurant.id);
    } catch (err: any) {
      setMenuError(err.message || 'Failed to delete menu item.');
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm) return;
    const updated = await saveMembershipPlanConfig(planForm);
    setPlans(updated);
    setEditingPlanTier(null);
    setPlanForm(null);
    setBillingMessage(`${planForm.name} configuration saved.`);
    setTimeout(() => setBillingMessage(null), 3000);
  };

  // Group staff members by the Restaurant they belong to
  const groupedStaffByRestaurant = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    const filtered = staffMembers.filter(
      (s) =>
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.staff_id.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.venue_name.toLowerCase().includes(q) ||
        s.restaurant_code.toLowerCase().includes(q)
    );

    const groupsMap = new Map<
      string,
      {
        venue_id: string;
        venue_name: string;
        restaurant_code: string;
        area: string;
        members: StaffMemberRecord[];
      }
    >();

    venuesList.forEach((v) => {
      groupsMap.set(v.id, {
        venue_id: v.id,
        venue_name: v.name,
        restaurant_code: v.restaurant_code,
        area: v.area,
        members: [],
      });
    });

    filtered.forEach((s) => {
      const key = s.venue_id || 'unassigned';
      const existing = groupsMap.get(key);
      if (existing) {
        existing.members.push(s);
      } else {
        groupsMap.set(key, {
          venue_id: key,
          venue_name: s.venue_name || 'Unassigned Venue',
          restaurant_code: s.restaurant_code || 'N/A',
          area: 'Durban',
          members: [s],
        });
      }
    });

    return Array.from(groupsMap.values()).filter((g) => !q || g.members.length > 0);
  }, [staffMembers, venuesList, staffSearch]);

  const toggleVenueGroup = (venueId: string) => {
    setCollapsedVenueGroups((prev) => ({
      ...prev,
      [venueId]: !prev[venueId],
    }));
  };

  const selectedRestaurantStaff = useMemo(() => {
    if (!selectedRestaurant) return [];
    return staffMembers.filter((s) => s.venue_id === selectedRestaurant.id);
  }, [staffMembers, selectedRestaurant]);

  const totalRedeemedTickets = metrics?.redemptions?.total_redeemed ?? 0;
  const totalSubscriptions = metrics?.accounts?.members ?? 0;
  const totalStaffMembers = staffMembers.length || metrics?.accounts?.venue_staff || 0;
  const totalRestaurants = metrics?.venues?.total_restaurants ?? venuesList.length;

  const venueAnalytics = metrics?.analytics?.by_venue || [];
  const tierAnalytics = metrics?.analytics?.by_tier || [];
  const maxVenueRedemptions = Math.max(1, ...venueAnalytics.map((v) => v.redemptions));
  const maxTierValue = Math.max(
    1,
    ...tierAnalytics.map((t) => Math.max(t.signups, t.redemptions))
  );

  const sidebarItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'restaurants', label: 'Restaurants', icon: Store },
    { id: 'staff', label: 'Staff', icon: Users },
    { id: 'members', label: 'Members', icon: Crown },
    { id: 'scan', label: 'Scan Code', icon: QrCode },
    { id: 'billing', label: 'Subscription & Billing', icon: CreditCard },
  ];

  const freeCount = metrics?.memberships?.free ?? 0;
  const studentCount = metrics?.memberships?.student ?? 0;
  const familyCount = metrics?.memberships?.family ?? 0;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="bg-[#F5F2EB] p-3 sm:p-6 rounded-3xl border border-[#3B2B1B]/15 text-[#171214] min-h-screen">
      {/* =========================================================
          TOP HEADER BAR (S² EMBLEM + PILL NAV + ADMIN PROFILE)
         ========================================================= */}
      <header className="bg-white border border-[#3B2B1B]/15 rounded-2xl px-4 py-3 mb-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        {/* Left: Brand Emblem & Title */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2.5">
            <div>
              <p className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                Sensational Saturday Club
              </p>
              <h1 className="text-sm font-serif font-bold text-[#171214]">Team Ops Console</h1>
            </div>
          </div>
        </div>

        {/* Center: Floating Horizontal Pill Navigation Bar */}
        <nav className="flex items-center gap-1 bg-[#F5F2EB] p-1 rounded-2xl border border-[#3B2B1B]/10 overflow-x-auto max-w-full">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setUnlockedUserIds({});
                  setPendingRevealUserId(null);
                  if (item.id !== 'restaurants') {
                    setSelectedRestaurant(null);
                  }
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#171214] text-[#F8F5F0] shadow-sm font-bold'
                    : 'text-[#6E655A] hover:text-[#171214] hover:bg-[#EAE4DC]/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#E5A93C]' : 'text-[#8C8275]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Quick Search, Notification Bell, & Profile */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="w-9 h-9 rounded-xl bg-[#F5F2EB] hover:bg-[#EAE4DC] border border-[#3B2B1B]/15 flex items-center justify-center text-[#6E655A] hover:text-[#171214] transition-colors"
            title="Search network"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            className="w-9 h-9 rounded-xl bg-[#F5F2EB] hover:bg-[#EAE4DC] border border-[#3B2B1B]/15 flex items-center justify-center text-[#6E655A] hover:text-[#171214] transition-colors relative"
            title="Activity notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#D97724]" />
          </button>
          <div className="flex items-center gap-2 pl-2 border-l border-[#3B2B1B]/15">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E5A93C] to-[#D97724] text-[#111827] flex items-center justify-center font-bold text-xs shadow-xs">
              AO
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-serif font-bold text-[#171214]">Team Ops Admin</p>
              <p className="text-[10px] font-mono text-[#6E655A]">akhonakhuzwayo</p>
            </div>
          </div>
        </div>
      </header>

      {/* =========================================================
          MAIN CONTAINER WITH SLIM VERTICAL ICON RAIL & VIEWPORT
         ========================================================= */}
      <div className="flex flex-col md:flex-row gap-5 items-start">
        {/* Left Slim Vertical Icon Rail */}
        <aside className="bg-white border border-[#3B2B1B]/15 shadow-sm rounded-2xl p-2 hidden md:flex flex-col items-center gap-2 shrink-0 w-14">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setUnlockedUserIds({});
                  setPendingRevealUserId(null);
                  if (item.id !== 'restaurants') {
                    setSelectedRestaurant(null);
                  }
                }}
                title={item.label}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                  isActive
                    ? 'bg-[#171214] text-[#E5A93C] shadow-sm'
                    : 'text-[#6E655A] hover:text-[#171214] hover:bg-[#F5F2EB]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </aside>

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Greeting Header Row (Overview Only) */}
          {activeSection === 'overview' && (
            <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                  Operations Command Center · Live Network
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#171214] mt-1">
                  {greeting}, Team Ops
                </h2>
                <p className="text-xs text-[#6E655A] mt-1">
                  Monitor network redemptions, partner restaurants, staff, and member savings in real time.
                </p>
              </div>
            </div>
          )}

          {/* =========================================================
              SECTION 1: OVERVIEW TAB (12-COLUMN BENTO GRID)
             ========================================================= */}
          {activeSection === 'overview' && (
            <div className="space-y-5">
              {/* Top Bento Row (3 columns: 4 + 4 + 4) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Column (lg:col-span-4) — Network Savings & Quick Actions Card */}
                <div className="lg:col-span-4 bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#6E655A]">
                        Total Member Savings
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono font-bold uppercase">
                        +100% Live
                      </span>
                    </div>
                    <div>
                      <p className="text-3xl sm:text-4xl font-mono font-black text-[#171214] tracking-tight">
                        R {(metrics?.redemptions?.total_savings_zar || 0).toLocaleString('en-ZA')}
                      </p>
                      <p className="text-xs text-[#6E655A] mt-1">
                        Total ZAR saved by club subscribers across all partner venues.
                      </p>
                    </div>

                    <div className="pt-2">
                      <div className="p-3 rounded-2xl bg-[#F5F2EB] border border-[#3B2B1B]/10 text-xs font-mono text-[#6E655A] flex items-center justify-between">
                        <span>Network Status</span>
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Fully Synchronized
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Active Venues Mini-Card */}
                  <div className="p-4 rounded-2xl bg-[#F5F2EB] border border-[#3B2B1B]/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase font-bold text-[#171214]">
                        Partner Venues ({totalRestaurants})
                      </span>
                      <span className="text-[10px] font-mono text-[#D97724] font-bold">Active Network</span>
                    </div>
                    <div className="space-y-2">
                      {venuesList.slice(0, 3).map((v) => (
                        <div
                          key={v.id}
                          className="p-2.5 rounded-xl bg-white border border-[#3B2B1B]/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-serif font-bold text-[#171214] truncate">{v.name}</p>
                            <p className="text-[10px] font-mono text-[#D97706]">{v.restaurant_code}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-mono font-bold uppercase shrink-0">
                            Active
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Middle Column (lg:col-span-4) — 2×2 KPI Metric Grid */}
                <div className="lg:col-span-4 grid grid-cols-2 gap-4">
                  {/* Card 1: Featured Gold/Amber Gradient */}
                  <div className="bg-gradient-to-br from-[#E5A93C] to-[#D97724] text-[#171214] rounded-3xl p-5 shadow-sm flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#171214]/80">
                        Total Redeemed
                      </span>
                      <div className="w-8 h-8 rounded-xl bg-[#171214]/15 flex items-center justify-center text-[#171214]">
                        <Ticket className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <p className="text-3xl font-mono font-black tracking-tight">{totalRedeemedTickets}</p>
                      <p className="text-[10px] font-mono font-bold text-[#171214]/80 mt-1">Tickets verified</p>
                    </div>
                  </div>

                  {/* Card 2: White Card */}
                  <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#6E655A]">
                        Paid Subscriptions
                      </span>
                      <div className="w-8 h-8 rounded-xl bg-[#F5F2EB] flex items-center justify-center text-[#D97724]">
                        <Crown className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <p className="text-3xl font-mono font-black text-[#171214] tracking-tight">
                        {metrics?.memberships?.active_paid_subscriptions ?? 0}
                      </p>
                      <p className="text-[10px] font-mono text-[#6E655A] mt-1">Active paid tiers</p>
                    </div>
                  </div>

                  {/* Card 3: White Card */}
                  <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#6E655A]">
                        Total Members
                      </span>
                      <div className="w-8 h-8 rounded-xl bg-[#F5F2EB] flex items-center justify-center text-[#171214]">
                        <Users className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <p className="text-3xl font-mono font-black text-[#171214] tracking-tight">{totalSubscriptions}</p>
                      <p className="text-[10px] font-mono text-[#6E655A] mt-1">Club accounts</p>
                    </div>
                  </div>

                  {/* Card 4: White Card */}
                  <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#6E655A]">
                        Venue Staff
                      </span>
                      <div className="w-8 h-8 rounded-xl bg-[#F5F2EB] flex items-center justify-center text-[#D97724]">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <p className="text-3xl font-mono font-black text-[#171214] tracking-tight">{totalStaffMembers}</p>
                      <p className="text-[10px] font-mono text-[#6E655A] mt-1">Partner hosts</p>
                    </div>
                  </div>
                </div>

                {/* Right Column (lg:col-span-4) — Redemptions & Savings Chart Card */}
                <div className="lg:col-span-4 bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                          Network Performance
                        </p>
                        <h3 className="text-base font-serif font-bold text-[#171214]">Redemptions &amp; Savings</h3>
                      </div>
                      <div className="flex bg-[#F5F2EB] p-1 rounded-xl border border-[#3B2B1B]/10 self-start">
                        <button
                          type="button"
                          onClick={() => setChartMode('venues')}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-all ${
                            chartMode === 'venues' ? 'bg-[#171214] text-[#F8F5F0]' : 'text-[#6E655A]'
                          }`}
                        >
                          Venues
                        </button>
                        <button
                          type="button"
                          onClick={() => setChartMode('tiers')}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-all ${
                            chartMode === 'tiers' ? 'bg-[#171214] text-[#F8F5F0]' : 'text-[#6E655A]'
                          }`}
                        >
                          Plans
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                      {venueAnalytics.slice(0, 4).map((item) => {
                        const widthPct = Math.max(8, Math.round((item.redemptions / maxVenueRedemptions) * 100));
                        return (
                          <div key={item.venue_id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono">
                              <span className="font-bold text-[#171214] truncate max-w-[140px]">{item.venue_name}</span>
                              <span className="text-[#D97724] font-bold">{item.redemptions} redemptions</span>
                            </div>
                            <div className="w-full h-3 bg-[#F5F2EB] rounded-full overflow-hidden border border-[#3B2B1B]/10 flex">
                              <div
                                className="h-full bg-gradient-to-r from-[#E5A93C] to-[#D97724] rounded-full transition-all duration-500"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#3B2B1B]/10 flex items-center justify-between text-xs font-mono text-[#6E655A]">
                    <span>Peak Venue Volume</span>
                    <span className="text-[#171214] font-bold">{maxVenueRedemptions} max redemptions</span>
                  </div>
                </div>
              </div>

              {/* Bottom Bento Row (2 columns: 4 + 8) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Column (lg:col-span-4) — Two Stacked Cards */}
                <div className="lg:col-span-4 space-y-5">
                  {/* Top Stacked Card: Network Tier Distribution */}
                  <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                        Monthly Network Capacity
                      </span>
                      <Crown className="w-4 h-4 text-[#D97724]" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-[#6E655A]">Free Tier</span>
                        <span className="font-bold text-[#171214]">{freeCount} members</span>
                      </div>
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-[#6E655A]">Student Pass</span>
                        <span className="font-bold text-[#D97724]">{studentCount} active</span>
                      </div>
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-[#6E655A]">Family VIP</span>
                        <span className="font-bold text-[#171214]">{familyCount} active</span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-[#F5F2EB] rounded-full overflow-hidden border border-[#3B2B1B]/10 flex">
                      <div
                        className="bg-[#171214] h-full"
                        style={{ width: `${Math.round((freeCount / Math.max(1, totalSubscriptions)) * 100)}%` }}
                      />
                      <div
                        className="bg-[#E5A93C] h-full"
                        style={{ width: `${Math.round((studentCount / Math.max(1, totalSubscriptions)) * 100)}%` }}
                      />
                      <div
                        className="bg-[#D97724] h-full"
                        style={{ width: `${Math.round((familyCount / Math.max(1, totalSubscriptions)) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Bottom Stacked Card: Operational Health & Security */}
                  <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                        Operational Health &amp; Security
                      </span>
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="space-y-2.5 text-xs font-mono">
                      <div className="flex justify-between items-center p-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/10">
                        <span className="text-[#6E655A]">Admin PIN Auth</span>
                        <span className="text-emerald-700 font-bold">Secured (PIN: 2026)</span>
                      </div>
                      <div className="flex justify-between items-center p-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/10">
                        <span className="text-[#6E655A]">Supabase Sync</span>
                        <span className="text-emerald-700 font-bold">Real-Time Active</span>
                      </div>
                      <div className="flex justify-between items-center p-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/10">
                        <span className="text-[#6E655A]">Role Enforcement</span>
                        <span className="text-[#D97724] font-bold">Strict Isolation</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column (lg:col-span-8) — Recent Redemptions Table Card */}
                <div className="lg:col-span-8 bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#3B2B1B]/10">
                    <div>
                      <p className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                        Activity Ledger
                      </p>
                      <h3 className="text-lg font-serif font-bold text-[#171214]">Recent Redemptions &amp; Activities</h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="relative w-full sm:w-56">
                        <Search className="w-3.5 h-3.5 text-[#6E655A] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search code, member, or venue..."
                          value={ticketSearch}
                          onChange={(e) => setTicketSearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] placeholder-[#8C8275] focus:outline-none focus:border-[#D97724]"
                        />
                      </div>
                    </div>
                  </div>

                  {tickets.length === 0 ? (
                    <div className="py-12 text-center bg-[#F5F2EB] rounded-2xl border border-dashed border-[#3B2B1B]/20">
                      <p className="text-xs font-mono text-[#6E655A]">No redemption tickets found matching your criteria.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#3B2B1B]/10 bg-[#F5F2EB]/50 text-[10px] font-mono uppercase text-[#6E655A]">
                            <th className="py-2.5 px-3">Ticket Code</th>
                            <th className="py-2.5 px-3">Member</th>
                            <th className="py-2.5 px-3">Venue</th>
                            <th className="py-2.5 px-3">Savings</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#3B2B1B]/10 text-xs">
                          {tickets.map((t) => (
                            <tr key={t.id} className="hover:bg-[#F5F2EB]/40 transition-colors">
                              <td className="py-3 px-3 font-mono font-bold text-[#D97724]">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTicket(t)}
                                  className="hover:underline flex items-center gap-1.5"
                                >
                                  {t.code} <ArrowUpRight className="w-3 h-3 text-[#6E655A]" />
                                </button>
                              </td>
                              <td className="py-3 px-3 font-semibold text-[#171214]">{t.memberName}</td>
                              <td className="py-3 px-3 text-[#6E655A]">{t.venueName}</td>
                              <td className="py-3 px-3 font-mono font-bold text-emerald-700">R {t.savings}</td>
                              <td className="py-3 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1 ${
                                    t.status === 'redeemed'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : t.status === 'pending'
                                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                      : 'bg-red-50 text-red-700 border border-red-200'
                                  }`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                  {t.status}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right">
                                {t.status === 'redeemed' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedTicket(t);
                                      setVoidModalOpen(true);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[10px] font-mono font-bold"
                                  >
                                    Void
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              SECTION 2: RESTAURANTS TAB
             ========================================================= */}
          {activeSection === 'restaurants' && (
            <div className="space-y-6">
              {!selectedRestaurant ? (
                <div className="space-y-6">
                  {/* Register New Venue Card */}
                  <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                          Partner Venues Management
                        </p>
                        <h2 className="text-2xl font-serif font-bold text-[#171214] mt-0.5">
                          Registered Restaurants ({venuesList.length})
                        </h2>
                      </div>
                    </div>

                    {venueMsg && (
                      <div
                        className={`p-3 rounded-2xl mb-4 text-xs font-mono ${
                          venueMsg.success
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                            : 'bg-red-50 border border-red-200 text-red-800'
                        }`}
                      >
                        {venueMsg.text}
                      </div>
                    )}

                    <form onSubmit={handleRegisterVenue} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                      <div>
                        <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                          Venue Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Butcher Block Umhlanga"
                          value={newVenueName}
                          onChange={(e) => {
                            setNewVenueName(e.target.value);
                            setCodeManuallyEdited(false);
                          }}
                          className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] placeholder-[#8C8275] focus:outline-none focus:border-[#D97724]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                          Area / Suburb
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Umhlanga Ridge"
                          value={newVenueArea}
                          onChange={(e) => setNewVenueArea(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] focus:outline-none focus:border-[#D97724]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-mono uppercase font-bold text-[#6E655A]">
                            Smart Code
                          </label>
                          <button
                            type="button"
                            onClick={handleRegenerateCode}
                            className="text-[9px] font-mono text-[#D97724] hover:underline"
                          >
                            Regenerate
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          value={newVenueCode}
                          onChange={(e) => {
                            setNewVenueCode(e.target.value);
                            setCodeManuallyEdited(true);
                          }}
                          className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs font-mono font-bold text-[#171214] focus:outline-none focus:border-[#D97724]"
                        />
                      </div>

                      <button
                        type="submit"
                        className="py-2 px-4 rounded-xl bg-[#171214] hover:bg-black text-[#F8F5F0] font-mono font-bold text-xs uppercase tracking-wider shadow-xs flex items-center justify-center gap-2"
                      >
                        <Plus className="w-4 h-4 text-[#E5A93C]" /> Register Venue
                      </button>
                    </form>
                  </div>

                  {/* Venues Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {venuesList.map((v) => (
                      <div
                        key={v.id}
                        onClick={() => openRestaurantDetail(v)}
                        className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-5 shadow-xs hover:border-[#D97724] cursor-pointer transition-all flex flex-col justify-between gap-4 group"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[10px] font-bold">
                              {v.restaurant_code}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase ${
                                v.is_active
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {v.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-lg font-serif font-bold text-[#171214] group-hover:text-[#D97724] transition-colors">
                              {v.name}
                            </h3>
                            <p className="text-xs text-[#6E655A] mt-0.5">{v.area}</p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#3B2B1B]/10 flex items-center justify-between text-xs font-mono">
                          <span className="text-[#6E655A]">Manage staff &amp; menu</span>
                          <span className="text-[#D97724] font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                            Open <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* Selected Restaurant Detail View */
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setSelectedRestaurant(null)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-[#F5F2EB] border border-[#3B2B1B]/15 text-xs font-mono font-semibold text-[#171214] shadow-xs"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#D97724]" /> Back to Venues
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyVenueCode(selectedRestaurant.restaurant_code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-xs font-mono font-bold text-[#B45309]"
                      >
                        {copiedId === selectedRestaurant.restaurant_code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" /> Copied {selectedRestaurant.restaurant_code}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> {selectedRestaurant.restaurant_code}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setVenueToDelete(selectedRestaurant)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-mono font-semibold text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Venue
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                        Venue Profile · {selectedRestaurant.restaurant_code}
                      </p>
                      <h2 className="text-2xl font-serif font-bold text-[#171214] mt-1">{selectedRestaurant.name}</h2>
                      <p className="text-xs text-[#6E655A] mt-0.5">
                        {selectedRestaurant.area} · {selectedRestaurantStaff.length} assigned staff ·{' '}
                        {restaurantMenuItems.length} menu items
                      </p>
                    </div>

                    <div className="flex space-x-1.5 bg-[#F5F2EB] p-1 rounded-2xl border border-[#3B2B1B]/10 self-start">
                      <button
                        type="button"
                        onClick={() => setRestaurantSubTab('staff')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase transition-all ${
                          restaurantSubTab === 'staff'
                            ? 'bg-[#171214] text-[#F8F5F0] shadow-sm'
                            : 'text-[#6E655A] hover:text-[#171214]'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" /> Staff ({selectedRestaurantStaff.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setRestaurantSubTab('menu')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase transition-all ${
                          restaurantSubTab === 'menu'
                            ? 'bg-[#171214] text-[#F8F5F0] shadow-sm'
                            : 'text-[#6E655A] hover:text-[#171214]'
                        }`}
                      >
                        <Utensils className="w-3.5 h-3.5" /> Menu ({restaurantMenuItems.length})
                      </button>
                    </div>
                  </div>

                  {restaurantSubTab === 'staff' && (
                    <div className="bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl p-6 space-y-4">
                      <div>
                        <h3 className="text-lg font-serif font-bold text-[#171214]">Assigned Venue Staff</h3>
                        <p className="text-xs text-[#6E655A]">
                          Staff registered under <span className="text-[#D97724] font-mono font-bold">{selectedRestaurant.restaurant_code}</span>.
                        </p>
                      </div>

                      {selectedRestaurantStaff.length === 0 ? (
                        <div className="py-8 text-center bg-[#F5F2EB] rounded-2xl border border-dashed border-[#3B2B1B]/20">
                          <p className="text-xs text-[#6E655A]">
                            No venue staff have linked to {selectedRestaurant.name} yet. Share code{' '}
                            <span className="font-mono font-bold text-[#D97724]">{selectedRestaurant.restaurant_code}</span> for staff sign-up.
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-[#3B2B1B]/10 bg-[#F5F2EB] text-[10px] font-mono uppercase text-[#6E655A]">
                                <th className="py-2.5 px-3">Staff ID</th>
                                <th className="py-2.5 px-3">Name</th>
                                <th className="py-2.5 px-3">Login &amp; Password</th>
                                <th className="py-2.5 px-3">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#3B2B1B]/10 text-xs">
                              {selectedRestaurantStaff.map((s) => (
                                <tr key={s.id} className="hover:bg-[#F5F2EB]/50">
                                  <td className="py-3 px-3 font-mono font-bold text-[#D97724]">{s.staff_id}</td>
                                  <td className="py-3 px-3 font-semibold text-[#171214]">{s.full_name}</td>
                                  <td className="py-3 px-3 font-mono text-[#6E655A]">
                                    <div className="flex items-center gap-2">
                                      <span>{s.email}</span>
                                      <span className="text-[10px] font-bold text-[#D97724] bg-[#FEF3C7] px-2 py-0.5 rounded border border-[#FDE68A]">
                                        {Boolean(unlockedUserIds[s.id]) ? getStoredPasswordForEmail(s.email) : '••••••••'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const id = s.id;
                                          if (unlockedUserIds[id]) {
                                            setUnlockedUserIds((prev) => ({ ...prev, [id]: false }));
                                          } else {
                                            setPendingRevealUserId(id);
                                            setPinModalOpen(true);
                                          }
                                        }}
                                        className="text-[10px] font-mono text-[#D97724] underline hover:text-[#171214]"
                                      >
                                        {Boolean(unlockedUserIds[s.id]) ? 'Lock' : 'Reveal'}
                                      </button>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono font-bold uppercase">
                                      {s.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {restaurantSubTab === 'menu' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-5 bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl p-6 space-y-4 h-fit">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-serif font-bold text-[#171214]">
                            {editingMenuId ? 'Edit Menu Item' : 'Add Menu Item'}
                          </h3>
                          {editingMenuId && (
                            <button
                              type="button"
                              onClick={resetMenuForm}
                              className="text-[11px] font-mono text-[#6E655A] hover:text-[#171214]"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                        {menuError && (
                          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-mono">
                            {menuError}
                          </div>
                        )}
                        {menuSuccess && (
                          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono">
                            {menuSuccess}
                          </div>
                        )}

                        <form onSubmit={handleSaveMenuItem} className="space-y-3">
                          <div>
                            <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                              Dish / Item Name
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Grilled Calamari"
                              value={menuItemName}
                              onChange={(e) => setMenuItemName(e.target.value)}
                              className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                                Category
                              </label>
                              <select
                                value={menuCategory}
                                onChange={(e) => setMenuCategory(e.target.value)}
                                className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                              >
                                <option value="Starters">Starters</option>
                                <option value="Mains">Mains</option>
                                <option value="Grill & Seafood">Grill &amp; Seafood</option>
                                <option value="Drinks & Cocktails">Drinks &amp; Cocktails</option>
                                <option value="Desserts">Desserts</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                                Price (ZAR)
                              </label>
                              <input
                                type="number"
                                min="0"
                                required
                                placeholder="145"
                                value={menuPriceZar}
                                onChange={(e) => setMenuPriceZar(e.target.value)}
                                className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs font-mono text-[#111827] focus:outline-none focus:border-[#D97724]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                              Member Perk / Discount Label
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 20% Off for Club Members"
                              value={menuDiscountLabel}
                              onChange={(e) => setMenuDiscountLabel(e.target.value)}
                              className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                              Description
                            </label>
                            <textarea
                              rows={2}
                              placeholder="Short tasting notes..."
                              value={menuDescription}
                              onChange={(e) => setMenuDescription(e.target.value)}
                              className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={menuSaving}
                            className="w-full py-2.5 px-4 rounded-xl bg-[#171214] text-[#F8F5F0] font-mono font-bold text-xs uppercase tracking-wider hover:bg-black disabled:opacity-50 shadow-xs"
                          >
                            {menuSaving ? 'Saving...' : editingMenuId ? 'Update Menu Item' : 'Add to Menu'}
                          </button>
                        </form>
                      </div>

                      <div className="lg:col-span-7 bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl p-6 space-y-4">
                        <h3 className="text-lg font-serif font-bold text-[#171214]">
                          Published Menu Items ({restaurantMenuItems.length})
                        </h3>

                        {menuLoading ? (
                          <p className="text-xs font-mono text-[#6E655A] py-8 text-center">Loading menu...</p>
                        ) : restaurantMenuItems.length === 0 ? (
                          <div className="py-10 text-center bg-[#F5F2EB] rounded-2xl border border-dashed border-[#3B2B1B]/20">
                            <p className="text-xs text-[#6E655A]">No menu items added for {selectedRestaurant.name} yet.</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {restaurantMenuItems.map((item) => (
                              <div
                                key={item.id}
                                className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                  item.is_available ? 'bg-[#F5F2EB]/50 border-[#3B2B1B]/15' : 'bg-slate-100/70 border-slate-200 opacity-75'
                                }`}
                              >
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] font-bold">
                                      {item.category}
                                    </span>
                                    <span className="text-sm font-serif font-bold text-[#171214]">{item.item_name}</span>
                                  </div>
                                  <p className="text-xs font-mono font-bold text-[#D97724]">R {item.price_zar}</p>
                                  {item.member_discount_label && (
                                    <p className="text-[11px] text-emerald-700 font-semibold">{item.member_discount_label}</p>
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEditMenuItem(item)}
                                    className="p-2 rounded-xl bg-white border border-[#3B2B1B]/15 text-[#171214] hover:bg-[#F5F2EB]"
                                    title="Edit"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleMenuAvailability(item)}
                                    className="p-2 rounded-xl bg-white border border-[#3B2B1B]/15 text-[#171214] hover:bg-[#F5F2EB]"
                                    title="Toggle Availability"
                                  >
                                    {item.is_available ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMenuItem(item.id)}
                                    className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              SECTION 3: STAFF DIRECTORY TAB
             ========================================================= */}
          {activeSection === 'staff' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                    Venue Operators · Grouped by Restaurant
                  </p>
                  <h2 className="text-2xl font-serif font-bold text-[#171214] mt-0.5">Staff Directory</h2>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStaffModalOpen(true)}
                    className="px-4 py-2.5 bg-[#171214] hover:bg-black text-[#F8F5F0] font-bold text-xs uppercase tracking-wider rounded-xl shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#E5A93C]" />
                    <span>Add New Staff</span>
                  </button>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#6E655A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter staff or restaurant..."
                      value={staffSearch}
                      onChange={(e) => setStaffSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] placeholder-[#8C8275] focus:outline-none focus:border-[#D97724]"
                    />
                  </div>
                </div>
              </div>

              {groupedStaffByRestaurant.length === 0 ? (
                <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-8 text-center text-xs text-[#6E655A]">
                  No staff records match your search.
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedStaffByRestaurant.map((group) => {
                    const isCollapsed = !!collapsedVenueGroups[group.venue_id];
                    return (
                      <div key={group.venue_id} className="bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleVenueGroup(group.venue_id)}
                          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F5F2EB]/50 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {isCollapsed ? (
                              <ChevronRight className="w-4 h-4 text-[#D97724] shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#D97724] shrink-0" />
                            )}
                            <span className="px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[11px] font-bold shrink-0">
                              {group.restaurant_code}
                            </span>
                            <div className="min-w-0">
                              <h3 className="text-base font-serif font-bold text-[#171214] truncate">{group.venue_name}</h3>
                              <p className="text-[11px] font-mono text-[#6E655A]">{group.area}</p>
                            </div>
                          </div>

                          <span className="px-3 py-1 rounded-full bg-[#F5F2EB] border border-[#3B2B1B]/10 text-[11px] font-mono font-semibold text-[#171214] shrink-0">
                            {group.members.length} {group.members.length === 1 ? 'Staff Member' : 'Staff Members'}
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="px-6 pb-6 border-t border-[#3B2B1B]/10">
                            {group.members.length === 0 ? (
                              <p className="pt-4 text-xs font-mono text-[#6E655A]">No staff assigned to {group.venue_name} yet.</p>
                            ) : (
                              <div className="overflow-x-auto pt-3">
                                <table className="w-full text-left border-collapse">
                                  <thead>
                                    <tr className="border-b border-[#3B2B1B]/10 bg-[#F5F2EB] text-[10px] font-mono uppercase text-[#6E655A]">
                                      <th className="py-2 px-3">Staff ID</th>
                                      <th className="py-2 px-3">Full Name</th>
                                      <th className="py-2 px-3">Login &amp; Password</th>
                                      <th className="py-2 px-3">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3B2B1B]/10 text-xs">
                                    {group.members.map((s) => (
                                      <tr key={s.id} className="hover:bg-[#F5F2EB]/40">
                                        <td className="py-2.5 px-3 font-mono font-bold text-[#D97724]">{s.staff_id}</td>
                                        <td className="py-2.5 px-3 font-semibold text-[#171214]">{s.full_name}</td>
                                        <td className="py-2.5 px-3 font-mono text-[#6E655A]">
                                          <div className="flex items-center gap-2">
                                            <span>{s.email}</span>
                                            <span className="text-[10px] font-bold text-[#D97724] bg-[#FEF3C7] px-2 py-0.5 rounded border border-[#FDE68A]">
                                              {Boolean(unlockedUserIds[s.id]) ? getStoredPasswordForEmail(s.email) : '••••••••'}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const id = s.id;
                                                if (unlockedUserIds[id]) {
                                                  setUnlockedUserIds((prev) => ({ ...prev, [id]: false }));
                                                } else {
                                                  setPendingRevealUserId(id);
                                                  setPinModalOpen(true);
                                                }
                                              }}
                                              className="text-[10px] font-mono text-[#D97724] underline hover:text-[#171214]"
                                            >
                                              {Boolean(unlockedUserIds[s.id]) ? 'Lock' : 'Reveal'}
                                            </button>
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-3">
                                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono font-bold uppercase">
                                            {s.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              SECTION 3B: MEMBERS DIRECTORY TAB
             ========================================================= */}
          {activeSection === 'members' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                    CLUB SUBSCRIBERS • MEMBER DIRECTORY
                  </p>
                  <h2 className="text-2xl font-serif font-bold text-[#171214] mt-0.5">Members Directory</h2>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMemberModalOpen(true)}
                    className="px-4 py-2.5 bg-[#171214] hover:bg-black text-[#F8F5F0] font-bold text-xs uppercase tracking-wider rounded-xl shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#E5A93C]" />
                    <span>+ ADD NEW MEMBER</span>
                  </button>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#6E655A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter members by name, email, code, or tier..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] placeholder-[#8C8275] focus:outline-none focus:border-[#D97724]"
                    />
                  </div>
                </div>
              </div>

              {/* Tier Filter Pill Bar */}
              <div className="flex flex-wrap items-center gap-2">
                {['all', 'free', 'student', 'family'].map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setMemberTierFilter(tier)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-mono uppercase font-bold transition-all ${
                      memberTierFilter === tier
                        ? 'bg-[#171214] text-[#F8F5F0] shadow-sm font-black'
                        : 'bg-white border border-[#3B2B1B]/15 text-[#6E655A] hover:text-[#171214]'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>

              <div className="bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#3B2B1B]/10 bg-[#F5F2EB] text-[10px] font-mono uppercase text-[#6E655A]">
                        <th className="py-2.5 px-3">Member Code</th>
                        <th className="py-2.5 px-3">Full Name</th>
                        <th className="py-2.5 px-3">Login &amp; Password</th>
                        <th className="py-2.5 px-3">Tier</th>
                        <th className="py-2.5 px-3">Total Saved</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3B2B1B]/10 text-xs">
                      {membersList
                        .filter((m) => {
                          const isMember = (m.role || 'member') === 'member';
                          const matchesTier = memberTierFilter === 'all' || m.tier?.toLowerCase() === memberTierFilter.toLowerCase();
                          const q = memberSearch.trim().toLowerCase();
                          const matchesQ =
                            !q ||
                            m.full_name.toLowerCase().includes(q) ||
                            (m.email && m.email.toLowerCase().includes(q)) ||
                            (m.pass_code && m.pass_code.toLowerCase().includes(q)) ||
                            (m.member_code && m.member_code.toLowerCase().includes(q));
                          return isMember && matchesTier && matchesQ;
                        })
                        .map((m) => (
                          <tr key={m.id} className="hover:bg-[#F5F2EB]/50">
                            <td className="py-3 px-3 font-mono font-bold text-[#D97724]">
                              {m.pass_code || m.member_code || 'SS-MEM-001'}
                            </td>
                            <td className="py-3 px-3 font-semibold text-[#171214]">{m.full_name}</td>
                            <td className="py-3 px-3 font-mono text-[#6E655A]">
                              <div className="flex items-center gap-2">
                                <span>{m.email || 'N/A'}</span>
                                {m.email && (
                                  <>
                                    <span className="text-[10px] font-bold text-[#D97724] bg-[#FEF3C7] px-2 py-0.5 rounded border border-[#FDE68A]">
                                      {Boolean(unlockedUserIds[m.id]) ? getStoredPasswordForEmail(m.email) : '••••••••'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const id = m.id;
                                        if (unlockedUserIds[id]) {
                                          setUnlockedUserIds((prev) => ({ ...prev, [id]: false }));
                                        } else {
                                          setPendingRevealUserId(id);
                                          setPinModalOpen(true);
                                        }
                                      }}
                                      className="text-[10px] font-mono text-[#D97706] underline hover:text-[#171214]"
                                    >
                                      {Boolean(unlockedUserIds[m.id]) ? 'Lock' : 'Reveal'}
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[10px] uppercase font-bold">
                                {m.tier}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono font-bold text-emerald-700">
                              R {(m.total_saved_zar || 0).toLocaleString('en-ZA')}
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono font-bold uppercase">
                                {m.status || 'Active'}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              SECTION 4: SCAN CODE TAB
             ========================================================= */}
          {activeSection === 'scan' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs">
                <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                  Team Ops Live Scanner
                </p>
                <h2 className="text-2xl font-serif font-bold text-[#171214] mt-0.5">Verify &amp; Redeem Member Pass</h2>
                <p className="text-xs text-[#6E655A] mt-1">
                  Scan a member QR code or enter a pass / 6-digit ticket code directly from the operations console.
                </p>
              </div>

              <StaffValidator activeStaff={opsStaffContext} onTicketConfirmed={loadDashboardData} />
            </div>
          )}

          {/* =========================================================
              SECTION 5: SUBSCRIPTION & BILLING TAB
             ========================================================= */}
          {activeSection === 'billing' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#3B2B1B]/15 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#D97724]">
                    Plans, Pricing &amp; Quotas
                  </p>
                  <h2 className="text-2xl font-serif font-bold text-[#171214] mt-0.5">Subscription &amp; Billing</h2>
                </div>

                {billingMessage && (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono">
                    {billingMessage}
                  </div>
                )}
              </div>

              {/* Plan Distribution Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase font-bold text-[#6E655A]">Free Plan</span>
                    <Ticket className="w-4 h-4 text-[#6E655A]" />
                  </div>
                  <p className="text-3xl font-mono font-black text-[#171214] mt-2">{freeCount}</p>
                  <p className="text-[11px] font-mono text-[#6E655A] mt-1">Active free tier members</p>
                </div>

                <div className="bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase font-bold text-[#D97724]">Student Plan</span>
                    <GraduationCap className="w-4 h-4 text-[#D97724]" />
                  </div>
                  <p className="text-3xl font-mono font-black text-[#D97724] mt-2">{studentCount}</p>
                  <p className="text-[11px] font-mono text-[#6E655A] mt-1">Active student subscriptions</p>
                </div>

                <div className="bg-[#171214] border border-[#3B2B1B] shadow-md rounded-3xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase font-bold text-[#E5A93C]">Family Plan</span>
                    <Crown className="w-4 h-4 text-[#E5A93C]" />
                  </div>
                  <p className="text-3xl font-mono font-black text-white mt-2">{familyCount}</p>
                  <p className="text-[11px] font-mono text-[#B8AFA2] mt-1">Active family / VIP passes</p>
                </div>
              </div>

              {/* Editable Plan Configurations */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {plans.map((plan) => {
                  const isEditing = editingPlanTier === plan.tier && planForm;
                  return (
                    <div
                      key={plan.tier}
                      className="bg-white border border-[#3B2B1B]/15 shadow-xs rounded-3xl p-6 flex flex-col justify-between gap-4"
                    >
                      {isEditing ? (
                        <form onSubmit={handleSavePlan} className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono uppercase font-bold text-[#D97724]">
                              Editing {plan.tier}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPlanTier(null);
                                setPlanForm(null);
                              }}
                              className="text-xs text-[#6E655A] hover:text-[#171214]"
                            >
                              Cancel
                            </button>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                              Plan Name
                            </label>
                            <input
                              type="text"
                              value={planForm.name}
                              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                              className="w-full px-3 py-1.5 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                                Monthly (ZAR)
                              </label>
                              <input
                                type="number"
                                value={planForm.price_zar}
                                onChange={(e) =>
                                  setPlanForm({
                                    ...planForm,
                                    price_zar: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-full px-3 py-1.5 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs font-mono text-[#111827]"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">
                                Discount (%)
                              </label>
                              <input
                                type="number"
                                value={planForm.monthly_discounts_per_member}
                                onChange={(e) =>
                                  setPlanForm({
                                    ...planForm,
                                    monthly_discounts_per_member: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-full px-3 py-1.5 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs font-mono text-[#111827]"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-[#171214] text-[#F8F5F0] font-mono font-bold text-xs uppercase flex items-center justify-center gap-1.5"
                          >
                            <Save className="w-3.5 h-3.5 text-[#E5A93C]" /> Save Plan
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[10px] uppercase font-bold">
                                {plan.tier}
                              </span>
                              <span className="text-lg font-mono font-black text-[#171214]">
                                R {plan.price_zar}
                                <span className="text-[11px] font-normal text-[#6E655A]">/mo</span>
                              </span>
                            </div>
                            <h3 className="text-lg font-serif font-bold text-[#171214]">{plan.name}</h3>
                            <p className="text-xs text-[#6E655A]">{plan.tagline}</p>
                            <div className="pt-2 text-xs font-mono text-[#334155] space-y-1">
                              <p>
                                Discount: <strong className="text-[#D97724]">{plan.monthly_discounts_per_member}%</strong>
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlanTier(plan.tier);
                              setPlanForm({ ...plan });
                            }}
                            className="w-full py-2.5 rounded-xl bg-[#F5F2EB] hover:bg-[#EAE4DC] border border-[#3B2B1B]/15 text-xs font-mono font-bold text-[#171214] transition-colors"
                          >
                            Configure Plan
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================
          TICKET INSPECTOR MODAL
         ========================================================= */}
      {selectedTicket && !voidModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-[#3B2B1B]/20 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#171214]">
            <div className="flex items-center justify-between border-b border-[#3B2B1B]/10 pb-3">
              <div>
                <p className="text-[10px] font-mono uppercase font-bold text-[#D97724]">Redemption Ticket</p>
                <h3 className="text-lg font-serif font-bold text-[#171214]">{selectedTicket.code}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="p-1.5 rounded-xl bg-[#F5F2EB] text-[#6E655A] hover:text-[#171214]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-[#F5F2EB]">
                <span className="text-[#6E655A]">Member</span>
                <span className="text-[#171214] font-bold">{selectedTicket.memberName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F5F2EB]">
                <span className="text-[#6E655A]">Pass Code</span>
                <span className="text-[#D97724] font-bold">{selectedTicket.code}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F5F2EB]">
                <span className="text-[#6E655A]">Restaurant</span>
                <span className="text-[#171214]">{selectedTicket.venueName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F5F2EB]">
                <span className="text-[#6E655A]">Discount Saved</span>
                <span className="text-emerald-700 font-bold">R {selectedTicket.savings}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F5F2EB]">
                <span className="text-[#6E655A]">Status</span>
                <span className="uppercase font-bold text-[#171214]">{selectedTicket.status}</span>
              </div>
              {selectedTicket.voidReason && (
                <div className="pt-1">
                  <span className="text-[#6E655A] block mb-1">Void Reason</span>
                  <p className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-800">{selectedTicket.voidReason}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {selectedTicket.status === 'redeemed' && (
                <button
                  type="button"
                  onClick={() => setVoidModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-mono font-bold"
                >
                  Void Ticket
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="px-4 py-2 rounded-xl bg-[#171214] text-[#F8F5F0] text-xs font-mono font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          VOID TICKET CONFIRMATION MODAL
         ========================================================= */}
      {voidModalOpen && selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-[#3B2B1B]/20 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#171214]">
            <h3 className="text-lg font-serif font-bold text-red-700">Void Ticket {selectedTicket.code}?</h3>
            <p className="text-xs text-[#6E655A]">This marks the redemption as void in the audit ledger. Provide a reason:</p>
            <input
              type="text"
              placeholder="e.g. Duplicate scan or table dispute"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] focus:outline-none focus:border-[#D97724]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setVoidModalOpen(false);
                  setVoidReason('');
                }}
                className="px-4 py-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/15 text-xs font-mono text-[#171214]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleVoidTicket(selectedTicket.id)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-mono font-bold"
              >
                Confirm Void
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          DELETE RESTAURANT CONFIRMATION MODAL
         ========================================================= */}
      {venueToDelete && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-[#3B2B1B]/20 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#171214]">
            <h3 className="text-lg font-serif font-bold text-red-700">Delete {venueToDelete.name}?</h3>
            <p className="text-xs text-[#6E655A]">
              Are you sure you want to remove <span className="font-mono font-bold text-[#D97724]">{venueToDelete.restaurant_code}</span> ({venueToDelete.area})? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingVenue}
                onClick={() => setVenueToDelete(null)}
                className="px-4 py-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/15 text-xs font-mono text-[#171214]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingVenue}
                onClick={handleConfirmDeleteVenue}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-mono font-bold disabled:opacity-50"
              >
                {deletingVenue ? 'Deleting...' : 'Delete Restaurant'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          ADD STAFF MODAL
         ========================================================= */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-[#3B2B1B]/20 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#171214]">
            <div className="flex items-center justify-between border-b border-[#3B2B1B]/10 pb-3">
              <h3 className="text-lg font-serif font-bold text-[#171214]">Add New Venue Staff</h3>
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="text-[#6E655A] hover:text-[#171214]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {staffModalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-mono">
                {staffModalError}
              </div>
            )}

            <form onSubmit={handleCreateStaffSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Siyabonga Dlamini"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] focus:outline-none focus:border-[#D97724]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="staff@venue.co.za"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#171214] focus:outline-none focus:border-[#D97724]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Temporary Password</label>
                <input
                  type="text"
                  required
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs font-mono text-[#111827] focus:outline-none focus:border-[#D97724]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Assigned Restaurant</label>
                <select
                  required
                  value={newStaffVenueId}
                  onChange={(e) => setNewStaffVenueId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                >
                  <option value="">Select Restaurant...</option>
                  {venuesList.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.restaurant_code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/15 text-xs font-mono text-[#171214]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={staffModalLoading}
                  className="px-4 py-2 rounded-xl bg-[#171214] text-[#F8F5F0] text-xs font-mono font-bold uppercase disabled:opacity-50"
                >
                  {staffModalLoading ? 'Creating...' : 'Create Staff Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          ADD MEMBER MODAL
         ========================================================= */}
      {memberModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-[#3B2B1B]/20 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#171214]">
            <div className="flex items-center justify-between border-b border-[#3B2B1B]/10 pb-3">
              <h3 className="text-lg font-serif font-bold text-[#171214]">Add New Club Member</h3>
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className="text-[#6E655A] hover:text-[#171214]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {memberModalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-mono">
                {memberModalError}
              </div>
            )}

            <form onSubmit={handleCreateMemberSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Nomvula Khumalo"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="member@domain.co.za"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Temporary Password</label>
                <input
                  type="text"
                  required
                  value={newMemberPassword}
                  onChange={(e) => setNewMemberPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs font-mono text-[#111827] focus:outline-none focus:border-[#D97724]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase font-bold text-[#6E655A] mb-1">Membership Plan</label>
                <select
                  required
                  value={newMemberTier}
                  onChange={(e) => setNewMemberTier(e.target.value as MembershipTier)}
                  className="w-full px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97724]"
                >
                  <option value="free">Free — R0/mo</option>
                  <option value="student">Student — R50/mo</option>
                  <option value="family">Family — R100/mo</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/15 text-xs font-mono text-[#171214]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={memberModalLoading}
                  className="px-4 py-2 rounded-xl bg-[#171214] text-[#F8F5F0] text-xs font-mono font-bold uppercase disabled:opacity-50"
                >
                  {memberModalLoading ? 'Creating...' : 'Create Member Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          4-DIGIT PIN SECURITY MODAL
         ========================================================= */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-[#3B2B1B]/20 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-[#171214]">
            <div className="flex items-center justify-between border-b border-[#3B2B1B]/10 pb-3">
              <h3 className="text-base font-serif font-bold text-[#171214]">Admin Security PIN Required</h3>
              <button
                type="button"
                onClick={() => {
                  setPinModalOpen(false);
                  setEnteredPin('');
                  setPinError(null);
                }}
                className="text-[#6E655A] hover:text-[#171214]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#6E655A]">
              Enter the 4-digit admin security PIN (default: <strong className="font-mono text-[#D97724]">2026</strong>) to reveal this row password.
            </p>

            {pinError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-mono">
                {pinError}
              </div>
            )}

            <form onSubmit={handlePinSubmit} className="space-y-3">
              <input
                type="password"
                maxLength={4}
                autoFocus
                placeholder="••••"
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value)}
                className="w-full text-center tracking-widest text-lg px-3 py-2 bg-[#F5F2EB] border border-[#3B2B1B]/15 rounded-xl font-mono text-[#171214] focus:outline-none focus:border-[#D97724]"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPinModalOpen(false);
                    setEnteredPin('');
                    setPinError(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F5F2EB] border border-[#3B2B1B]/15 text-xs font-mono text-[#171214]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#171214] text-[#F8F5F0] text-xs font-mono font-bold uppercase"
                >
                  Unlock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};