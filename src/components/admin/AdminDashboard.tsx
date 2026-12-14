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
} from 'lucide-react';

type AdminSection = 'overview' | 'restaurants' | 'staff' | 'scan' | 'billing';
type RestaurantDetailTab = 'staff' | 'menu';

export const AdminDashboard: React.FC = () => {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Core data states
  const [metrics, setMetrics] = useState<TeamDashboardMetrics | null>(null);
  const [tickets, setTickets] = useState<RedemptionTicket[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMemberRecord[]>([]);
  const [venuesList, setVenuesList] = useState<Venue[]>([]);
  const [plans, setPlans] = useState<MembershipPlanConfig[]>([]);
  const [opsStaffContext, setOpsStaffContext] = useState<StaffUser>(() => getActiveStaff());
  const [loading, setLoading] = useState<boolean>(true);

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
      const [met, tix, staff, vens, planConfigs, staffCtx] = await Promise.all([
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
      ]);
      setMetrics(met);
      setTickets(tix);
      setStaffMembers(staff);
      setVenuesList(vens);
      setPlans(planConfigs);
      setOpsStaffContext(staffCtx);
      if (!codeManuallyEdited && !newVenueName.trim()) {
        setNewVenueCode(generateSmartRestaurantCode('Venue', vens.length));
      }
    } catch (e) {
      console.error('Failed to load Team Ops dashboard data:', e);
    } finally {
      setLoading(false);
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
    { id: 'scan', label: 'Scan Code', icon: QrCode },
    { id: 'billing', label: 'Subscription & Billing', icon: CreditCard },
  ];

  const freeCount = metrics?.memberships?.free ?? 0;
  const studentCount = metrics?.memberships?.student ?? 0;
  const familyCount = metrics?.memberships?.family ?? 0;

  return (
    <div className="bg-[#F8FAFC] p-3 sm:p-5 rounded-3xl border border-[#E2E8F0]">
      <div className="flex flex-col md:flex-row gap-6 items-start text-[#0F172A] animate-fade-in">
        {/* =========================================================
            COLLAPSIBLE LEFT SIDEBAR NAVIGATION (WHITE + GOLD)
           ========================================================= */}
        <aside
          className={`bg-white border border-[#E2E8F0] shadow-sm rounded-2xl flex flex-col justify-between shrink-0 transition-all duration-200 w-full ${
            sidebarCollapsed ? 'md:w-[76px]' : 'md:w-64'
          }`}
        >
          <div className="p-3 space-y-4">
            {/* Workspace Brand Badge */}
            <div
              className={`flex items-center gap-3 px-2.5 py-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] ${
                sidebarCollapsed ? 'md:justify-center' : ''
              }`}
              title="Team Ops Command"
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#FBBF24] to-[#D97706] flex items-center justify-center text-[#111827] shrink-0 shadow-xs">
                <ShieldCheck className="w-5 h-5" />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase font-bold tracking-wider text-[#B45309] truncate">
                    Sensational Saturday
                  </p>
                  <p className="text-xs font-serif font-bold text-[#111827] truncate">
                    Team Ops Console
                  </p>
                </div>
              )}
            </div>

            {/* Sidebar Nav Links */}
            <nav className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      if (item.id !== 'restaurants') {
                        setSelectedRestaurant(null);
                      }
                    }}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                      sidebarCollapsed ? 'md:justify-center md:px-0 md:w-full' : 'w-full'
                    } ${
                      isActive
                        ? 'bg-gradient-to-r from-[#FBBF24] to-[#D97706] text-[#111827] shadow-sm font-bold'
                        : 'text-[#475569] hover:text-[#111827] hover:bg-[#FFFBEB]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={sidebarCollapsed ? 'md:hidden' : ''}>{item.label}</span>

                    {/* Hover Tooltip when collapsed */}
                    {sidebarCollapsed && (
                      <span className="hidden md:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full ml-3 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#111827] text-xs font-mono whitespace-nowrap z-50 shadow-lg">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Expand / Collapse Toggle (<< / >>) */}
          <div className="hidden md:block p-3 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono text-[#475569] hover:text-[#B45309] hover:bg-[#FFFBEB] transition-colors ${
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

        {/* =========================================================
            MAIN CONTENT VIEWPORT
           ========================================================= */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* SECTION 1: OVERVIEW */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl px-5 py-4 shadow-xs">
                <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#B45309]">
                  Overview · Central Command
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#111827] mt-0.5">
                  Live Operations &amp; Performance
                </h2>
              </div>

              {/* 4 Live KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {/* Hero Dark + Gold Card (matches Image 1 hero metric contrast) */}
                <div className="bg-[#111827] border border-[#1F2937] rounded-2xl p-5 flex items-center justify-between text-white shadow-md">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#FBBF24]">
                      Total Redeemed Tickets
                    </p>
                    <p className="text-3xl font-mono tabular-nums font-black text-white mt-1">
                      {totalRedeemedTickets}
                    </p>
                    <p className="text-[11px] font-mono text-emerald-300 mt-1">
                      R {(metrics?.redemptions?.total_savings_zar || 0).toLocaleString('en-ZA')} saved
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#F59E0B]/20 border border-[#F59E0B]/40 flex items-center justify-center text-[#FBBF24]">
                    <Ticket className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                      Total Subscriptions
                    </p>
                    <p className="text-3xl font-mono tabular-nums font-black text-[#B45309] mt-1">
                      {totalSubscriptions}
                    </p>
                    <p className="text-[11px] font-mono text-[#475569] mt-1">
                      {metrics?.memberships?.active_paid_subscriptions ?? 0} active paid plans
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                    <Crown className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                      Total Staff Members
                    </p>
                    <p className="text-3xl font-mono tabular-nums font-black text-[#111827] mt-1">
                      {totalStaffMembers}
                    </p>
                    <p className="text-[11px] font-mono text-[#475569] mt-1">
                      Linked to partner venues
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#D97706]">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                      Total Restaurants
                    </p>
                    <p className="text-3xl font-mono tabular-nums font-black text-[#B45309] mt-1">
                      {totalRestaurants}
                    </p>
                    <p className="text-[11px] font-mono text-emerald-700 font-semibold mt-1">
                      {metrics?.venues?.active_restaurants ?? venuesList.filter((v) => v.is_active).length} active
                    </p>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                    <Store className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* KPI Performance Chart */}
              <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                  <div>
                    <p className="text-[10px] uppercase font-mono font-bold tracking-widest text-[#B45309]">
                      KPI Performance Chart
                    </p>
                    <h3 className="text-lg font-serif font-bold text-[#111827] mt-0.5">
                      {chartMode === 'venues'
                        ? 'Redemptions & Member Savings by Restaurant'
                        : 'Sign-Ups & Redemptions by Membership Plan'}
                    </h3>
                  </div>

                  <div className="flex space-x-1.5 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] self-start">
                    <button
                      type="button"
                      onClick={() => setChartMode('venues')}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold uppercase transition-all ${
                        chartMode === 'venues'
                          ? 'bg-[#FBBF24] text-[#111827] shadow-2xs'
                          : 'text-[#475569] hover:text-[#111827]'
                      }`}
                    >
                      By Restaurant
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode('tiers')}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold uppercase transition-all ${
                        chartMode === 'tiers'
                          ? 'bg-[#FBBF24] text-[#111827] shadow-2xs'
                          : 'text-[#475569] hover:text-[#111827]'
                      }`}
                    >
                      By Plan
                    </button>
                  </div>
                </div>

                {chartMode === 'venues' ? (
                  <div className="space-y-4">
                    {venueAnalytics.map((item) => {
                      const widthPct = Math.max(
                        6,
                        Math.round((item.redemptions / maxVenueRedemptions) * 100)
                      );
                      return (
                        <div key={item.venue_id} className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold text-[11px] text-[#B45309] bg-[#FEF3C7] px-2 py-0.5 rounded-md border border-[#FDE68A]">
                                {item.restaurant_code}
                              </span>
                              <span className="text-[#94A3B8]">·</span>
                              <span className="font-serif font-bold text-[#111827]">
                                {item.venue_name}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 font-mono tabular-nums text-xs">
                              <span className="text-[#334155]">
                                <strong className="text-[#B45309]">{item.redemptions}</strong> redeemed
                              </span>
                              <span className="text-emerald-700 font-bold">
                                R {item.savings_zar.toLocaleString('en-ZA')}
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden border border-[#E2E8F0]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#FBBF24] transition-all duration-500"
                              style={{ width: `${item.redemptions === 0 ? 3 : widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}

                    {venueAnalytics.length > 1 && (
                      <div className="pt-4 border-t border-[#E2E8F0]">
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#64748B] mb-2">
                          <span>Network Redemption Curve</span>
                          <span className="text-[#B45309] font-bold">
                            Peak: {maxVenueRedemptions} tickets
                          </span>
                        </div>
                        <svg viewBox="0 0 600 85" className="w-full h-20 overflow-visible">
                          <defs>
                            <linearGradient id="opsAreaGold" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
                              <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.04" />
                            </linearGradient>
                          </defs>
                          {(() => {
                            const pts = venueAnalytics.map((v, idx) => {
                              const x = (idx / Math.max(1, venueAnalytics.length - 1)) * 580 + 10;
                              const y = 72 - (v.redemptions / maxVenueRedemptions) * 58;
                              return { x, y };
                            });
                            const linePath = pts
                              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                              .join(' ');
                            const areaPath = `${linePath} L ${pts[pts.length - 1].x} 76 L ${pts[0].x} 76 Z`;
                            return (
                              <>
                                <path d={areaPath} fill="url(#opsAreaGold)" />
                                <path
                                  d={linePath}
                                  fill="none"
                                  stroke="#D97706"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                />
                                {pts.map((p, i) => (
                                  <circle
                                    key={i}
                                    cx={p.x}
                                    cy={p.y}
                                    r="3.5"
                                    fill="#FFFFFF"
                                    stroke="#D97706"
                                    strokeWidth="2"
                                  />
                                ))}
                              </>
                            );
                          })()}
                        </svg>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {tierAnalytics.map((t) => {
                      const signupPct = Math.max(8, Math.round((t.signups / maxTierValue) * 100));
                      const redeemPct = Math.max(8, Math.round((t.redemptions / maxTierValue) * 100));
                      return (
                        <div
                          key={t.tier}
                          className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold text-[#B45309] uppercase">
                              {t.tier}
                            </span>
                            <TrendingUp className="w-4 h-4 text-[#D97706]" />
                          </div>
                          <div className="space-y-2">
                            <div>
                              <div className="flex justify-between text-[11px] font-mono mb-1">
                                <span className="text-[#475569]">Members</span>
                                <span className="text-[#111827] font-bold">{t.signups}</span>
                              </div>
                              <div className="w-full h-2 bg-white border border-[#E2E8F0] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#F59E0B]"
                                  style={{ width: `${t.signups === 0 ? 4 : signupPct}%` }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-[11px] font-mono mb-1">
                                <span className="text-[#475569]">Redeemed</span>
                                <span className="text-emerald-700 font-bold">{t.redemptions}</span>
                              </div>
                              <div className="w-full h-2 bg-white border border-[#E2E8F0] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-600"
                                  style={{ width: `${t.redemptions === 0 ? 4 : redeemPct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                          <p className="text-[11px] font-mono text-[#64748B] pt-1 border-t border-[#E2E8F0]">
                            Saved: <span className="text-[#111827] font-bold">R {t.redemptions}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Redemption Audit Ledger */}
              <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-[#111827]">
                      Redemption Audit Ledger
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Inspect verified redemptions, member discount amounts, and void suspicious tickets.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search code, member, venue..."
                        value={ticketSearch}
                        onChange={(e) => setTicketSearch(e.target.value)}
                        className="pl-8 pr-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#FBBF24]/25"
                      />
                    </div>

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#D97706]"
                    >
                      <option value="all">All Statuses</option>
                      <option value="redeemed">Redeemed</option>
                      <option value="void">Void</option>
                    </select>

                    <select
                      value={tierFilter}
                      onChange={(e) => setTierFilter(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#D97706]"
                    >
                      <option value="all">All Plans</option>
                      <option value="free">Free</option>
                      <option value="student">Student</option>
                      <option value="family">Family</option>
                    </select>
                  </div>
                </div>

                {loading ? (
                  <div className="py-10 text-center text-xs font-mono text-[#64748B]">
                    Loading live redemption ledger...
                  </div>
                ) : tickets.length === 0 ? (
                  <div className="py-10 text-center bg-[#F8FAFC] rounded-xl border border-dashed border-[#CBD5E1]">
                    <p className="text-sm text-[#475569]">No redemption tickets match your filters.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-mono uppercase text-[#64748B]">
                          <th className="py-2.5 px-3">Ticket</th>
                          <th className="py-2.5 px-3">Member</th>
                          <th className="py-2.5 px-3">Plan</th>
                          <th className="py-2.5 px-3">Restaurant</th>
                          <th className="py-2.5 px-3">Savings</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] text-xs">
                        {tickets.map((t) => (
                          <tr key={t.id} className="hover:bg-[#FFFBEB]/60 transition-colors">
                            <td className="py-3 px-3 font-mono font-bold text-[#B45309]">
                              {t.code}
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-semibold text-[#111827]">{t.memberName}</p>
                              <p className="text-[11px] font-mono text-[#64748B]">{t.code}</p>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[10px] uppercase font-bold">
                                {t.memberTier}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-[#334155]">{t.venueName}</td>
                            <td className="py-3 px-3 font-mono font-bold text-emerald-700">
                              R {t.savings}
                            </td>
                            <td className="py-3 px-3">
                              {t.status === 'redeemed' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono font-bold uppercase">
                                  <CheckCircle2 className="w-3 h-3" /> Redeemed
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px] font-mono font-bold uppercase">
                                  <AlertOctagon className="w-3 h-3" /> Void
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTicket(t)}
                                  className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#FEF3C7] text-[#475569] hover:text-[#B45309] border border-[#E2E8F0]"
                                  title="Inspect Ticket"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {t.status === 'redeemed' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedTicket(t);
                                      setVoidModalOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
                                    title="Void Ticket"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 2: RESTAURANTS */}
          {activeSection === 'restaurants' && !selectedRestaurant && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl px-5 py-4 shadow-xs">
                <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#B45309]">
                  Partner Venues &amp; Menus
                </p>
                <h2 className="text-2xl font-serif font-bold text-[#111827] mt-0.5">
                  Restaurants Management
                </h2>
              </div>

              {/* Register New Restaurant */}
              <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-serif font-bold text-[#111827]">
                    Register New Restaurant
                  </h3>
                  <p className="text-xs text-[#475569]">
                    Add a partner restaurant to issue its unique{' '}
                    <code className="text-[#B45309] font-bold">SS-XXXX-NNN</code> code and open its
                    Staff &amp; Menu workspace.
                  </p>
                </div>

                {venueMsg && (
                  <div
                    className={`p-3 rounded-xl text-xs font-mono border ${
                      venueMsg.success
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {venueMsg.text}
                  </div>
                )}

                <form onSubmit={handleRegisterVenue} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                      Restaurant Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ocean Basket Umhlanga"
                      value={newVenueName}
                      onChange={(e) => setNewVenueName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#FBBF24]/25"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                      Area / Suburb
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Umhlanga, Florida Rd"
                      value={newVenueArea}
                      onChange={(e) => setNewVenueArea(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#FBBF24]/25"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] font-mono uppercase font-bold text-[#475569]">
                        Restaurant Code
                      </label>
                      <button
                        type="button"
                        onClick={handleRegenerateCode}
                        className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[#B45309] hover:text-[#D97706]"
                        title="Auto-generate code from name"
                      >
                        <RefreshCw className="w-2.5 h-2.5" /> Auto
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      value={newVenueCode}
                      onChange={(e) => {
                        setCodeManuallyEdited(true);
                        setNewVenueCode(e.target.value.toUpperCase());
                      }}
                      className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs font-mono font-bold text-[#B45309] focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#FBBF24]/25"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-[#FBBF24] to-[#D97706] text-[#111827] font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-105 shadow-xs"
                    >
                      <Plus className="w-4 h-4" /> Register Restaurant
                    </button>
                  </div>
                </form>
              </div>

              {/* Restaurants Directory Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {venuesList.map((v) => {
                  const venueStaffCount = staffMembers.filter((s) => s.venue_id === v.id).length;
                  return (
                    <div
                      key={v.id}
                      onClick={() => openRestaurantDetail(v)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') openRestaurantDetail(v);
                      }}
                      className="group cursor-pointer bg-white border border-[#E2E8F0] hover:border-[#D97706] shadow-xs hover:shadow-md rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[11px] font-bold">
                            {v.restaurant_code}
                          </span>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                            {v.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <h4 className="text-lg font-serif font-bold text-[#111827] group-hover:text-[#B45309] transition-colors">
                          {v.name}
                        </h4>
                        <p className="text-xs text-[#475569]">{v.area}</p>
                      </div>

                      <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                        <span className="font-mono text-[11px] text-[#475569]">
                          <strong className="text-[#111827]">{venueStaffCount}</strong> staff linked
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => copyVenueCode(v.restaurant_code, e)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-[#FEF3C7] text-[11px] font-mono text-[#334155] hover:text-[#B45309] border border-[#E2E8F0]"
                          >
                            {copiedId === v.restaurant_code ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-700" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Code
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setVenueToDelete(v);
                            }}
                            title={`Delete ${v.name}`}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SELECTED RESTAURANT DETAIL VIEW (Staff & Menu Tabs) */}
          {activeSection === 'restaurants' && selectedRestaurant && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedRestaurant(null)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFFBEB] border border-[#E2E8F0] text-xs font-mono font-semibold text-[#111827] shadow-2xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#B45309]" /> Back to Restaurants
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyVenueCode(selectedRestaurant.restaurant_code)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-xs font-mono font-bold text-[#B45309]"
                  >
                    {copiedId === selectedRestaurant.restaurant_code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" /> Copied{' '}
                        {selectedRestaurant.restaurant_code}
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-mono font-semibold text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Restaurant
                  </button>
                </div>
              </div>

              {/* Restaurant Header Banner */}
              <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#B45309]">
                    Restaurant Profile · {selectedRestaurant.restaurant_code}
                  </p>
                  <h2 className="text-2xl font-serif font-bold text-[#111827] mt-1">
                    {selectedRestaurant.name}
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {selectedRestaurant.area} · {selectedRestaurantStaff.length} assigned staff ·{' '}
                    {restaurantMenuItems.length} menu items
                  </p>
                </div>

                {/* Sub-navigation Tabs: Staff | Menu */}
                <div className="flex space-x-1.5 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] self-start">
                  <button
                    type="button"
                    onClick={() => setRestaurantSubTab('staff')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase transition-all ${
                      restaurantSubTab === 'staff'
                        ? 'bg-[#FBBF24] text-[#111827] shadow-2xs'
                        : 'text-[#475569] hover:text-[#111827]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" /> Staff ({selectedRestaurantStaff.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestaurantSubTab('menu')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase transition-all ${
                      restaurantSubTab === 'menu'
                        ? 'bg-[#FBBF24] text-[#111827] shadow-2xs'
                        : 'text-[#475569] hover:text-[#111827]'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" /> Menu ({restaurantMenuItems.length})
                  </button>
                </div>
              </div>

              {/* SUB-TAB A: RESTAURANT STAFF */}
              {restaurantSubTab === 'staff' && (
                <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-6 space-y-4">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-[#111827]">
                      Assigned Venue Staff
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Staff accounts registered under{' '}
                      <span className="text-[#B45309] font-mono font-bold">
                        {selectedRestaurant.restaurant_code}
                      </span>
                      .
                    </p>
                  </div>

                  {selectedRestaurantStaff.length === 0 ? (
                    <div className="py-8 text-center bg-[#F8FAFC] rounded-xl border border-dashed border-[#CBD5E1]">
                      <p className="text-xs text-[#475569]">
                        No venue staff have linked to {selectedRestaurant.name} yet. Share code{' '}
                        <span className="font-mono font-bold text-[#B45309]">
                          {selectedRestaurant.restaurant_code}
                        </span>{' '}
                        for staff sign-up.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-mono uppercase text-[#64748B]">
                            <th className="py-2.5 px-3">Staff ID</th>
                            <th className="py-2.5 px-3">Name</th>
                            <th className="py-2.5 px-3">Email</th>
                            <th className="py-2.5 px-3">Role</th>
                            <th className="py-2.5 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] text-xs">
                          {selectedRestaurantStaff.map((s) => (
                            <tr key={s.id} className="hover:bg-[#FFFBEB]/60">
                              <td className="py-3 px-3 font-mono font-bold text-[#B45309]">
                                {s.staff_id}
                              </td>
                              <td className="py-3 px-3 font-semibold text-[#111827]">
                                {s.full_name}
                              </td>
                              <td className="py-3 px-3 font-mono text-[#475569]">{s.email}</td>
                              <td className="py-3 px-3 uppercase font-mono text-[10px] text-[#334155]">
                                {s.status}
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

              {/* SUB-TAB B: RESTAURANT MENU BUILDER & LIST */}
              {restaurantSubTab === 'menu' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Add / Edit Menu Item Form */}
                  <div className="lg:col-span-5 bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-6 space-y-4 h-fit">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-serif font-bold text-[#111827]">
                        {editingMenuId ? 'Edit Menu Item' : 'Add Menu Item'}
                      </h3>
                      {editingMenuId && (
                        <button
                          type="button"
                          onClick={resetMenuForm}
                          className="text-[11px] font-mono text-[#64748B] hover:text-[#111827]"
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
                        <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                          Dish / Item Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Grilled Calamari & Chips"
                          value={menuItemName}
                          onChange={(e) => setMenuItemName(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#FBBF24]/25"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                            Category
                          </label>
                          <select
                            value={menuCategory}
                            onChange={(e) => setMenuCategory(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97706]"
                          >
                            <option value="Starters">Starters</option>
                            <option value="Mains">Mains</option>
                            <option value="Grill & Seafood">Grill &amp; Seafood</option>
                            <option value="Drinks & Cocktails">Drinks &amp; Cocktails</option>
                            <option value="Desserts">Desserts</option>
                            <option value="Combos">Combos</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                            Price (ZAR)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            placeholder="145"
                            value={menuPriceZar}
                            onChange={(e) => setMenuPriceZar(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs font-mono text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                          Member Perk / Discount Label
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 20% Off for Club Members"
                          value={menuDiscountLabel}
                          onChange={(e) => setMenuDiscountLabel(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Short tasting notes or serving details..."
                          value={menuDescription}
                          onChange={(e) => setMenuDescription(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={menuSaving}
                        className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FBBF24] to-[#D97706] text-[#111827] font-mono font-bold text-xs uppercase tracking-wider hover:brightness-105 disabled:opacity-50 shadow-xs"
                      >
                        {menuSaving
                          ? 'Saving...'
                          : editingMenuId
                          ? 'Update Menu Item'
                          : 'Add to Restaurant Menu'}
                      </button>
                    </form>
                  </div>

                  {/* Menu Items List */}
                  <div className="lg:col-span-7 bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-6 space-y-4">
                    <h3 className="text-lg font-serif font-bold text-[#111827]">
                      Published Menu Items ({restaurantMenuItems.length})
                    </h3>

                    {menuLoading ? (
                      <p className="text-xs font-mono text-[#64748B] py-8 text-center">
                        Loading restaurant menu...
                      </p>
                    ) : restaurantMenuItems.length === 0 ? (
                      <div className="py-10 text-center bg-[#F8FAFC] rounded-xl border border-dashed border-[#CBD5E1]">
                        <p className="text-xs text-[#475569]">
                          No menu items added for {selectedRestaurant.name} yet.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {restaurantMenuItems.map((item) => (
                          <div
                            key={item.id}
                            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              item.is_available
                                ? 'bg-[#F8FAFC] border-[#E2E8F0]'
                                : 'bg-slate-100/70 border-slate-200 opacity-75'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] font-bold">
                                  {item.category}
                                </span>
                                <span className="text-sm font-serif font-bold text-[#111827]">
                                  {item.item_name}
                                </span>
                                <span className="text-xs font-mono font-bold text-emerald-700">
                                  R {item.price_zar}
                                </span>
                              </div>
                              {item.member_discount_label && (
                                <p className="text-[11px] font-mono text-[#B45309] font-semibold">
                                  Perk: {item.member_discount_label}
                                </p>
                              )}
                              {item.description && (
                                <p className="text-xs text-[#475569]">{item.description}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleMenuAvailability(item)}
                                title={item.is_available ? 'Mark Unavailable' : 'Mark Available'}
                                className="p-2 rounded-lg bg-white hover:bg-[#FFFBEB] text-[#334155] border border-[#E2E8F0]"
                              >
                                {item.is_available ? (
                                  <ToggleRight className="w-4 h-4 text-emerald-700" />
                                ) : (
                                  <ToggleLeft className="w-4 h-4 text-[#64748B]" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEditMenuItem(item)}
                                title="Edit Item"
                                className="p-2 rounded-lg bg-white hover:bg-[#FEF3C7] text-[#334155] hover:text-[#B45309] border border-[#E2E8F0]"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMenuItem(item.id)}
                                title="Delete Item"
                                className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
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

          {/* SECTION 3: STAFF DIRECTORY (GROUPED BY RESTAURANT) */}
          {activeSection === 'staff' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#B45309]">
                    Venue Operators · Grouped by Restaurant
                  </p>
                  <h2 className="text-2xl font-serif font-bold text-[#111827] mt-0.5">
                    Staff Directory
                  </h2>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filter staff or restaurant..."
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] placeholder-[#94A3B8] focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#FBBF24]/25"
                  />
                </div>
              </div>

              {groupedStaffByRestaurant.length === 0 ? (
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-xs text-[#475569]">
                  No staff records match your search.
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedStaffByRestaurant.map((group) => {
                    const isCollapsed = !!collapsedVenueGroups[group.venue_id];
                    return (
                      <div
                        key={group.venue_id}
                        className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleVenueGroup(group.venue_id)}
                          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FFFBEB]/60 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {isCollapsed ? (
                              <ChevronRight className="w-4 h-4 text-[#B45309] shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#B45309] shrink-0" />
                            )}
                            <span className="px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[11px] font-bold shrink-0">
                              {group.restaurant_code}
                            </span>
                            <div className="min-w-0">
                              <h3 className="text-base font-serif font-bold text-[#111827] truncate">
                                {group.venue_name}
                              </h3>
                              <p className="text-[11px] font-mono text-[#64748B]">{group.area}</p>
                            </div>
                          </div>

                          <span className="px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-mono font-semibold text-[#334155] shrink-0">
                            {group.members.length}{' '}
                            {group.members.length === 1 ? 'Staff Member' : 'Staff Members'}
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="px-5 pb-5 border-t border-[#E2E8F0]">
                            {group.members.length === 0 ? (
                              <p className="pt-4 text-xs font-mono text-[#64748B]">
                                No staff assigned to {group.venue_name} yet.
                              </p>
                            ) : (
                              <div className="overflow-x-auto pt-3">
                                <table className="w-full text-left border-collapse">
                                  <thead>
                                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-mono uppercase text-[#64748B]">
                                      <th className="py-2 px-3">Staff ID</th>
                                      <th className="py-2 px-3">Full Name</th>
                                      <th className="py-2 px-3">Email</th>
                                      <th className="py-2 px-3">Role</th>
                                      <th className="py-2 px-3">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E2E8F0] text-xs">
                                    {group.members.map((s) => (
                                      <tr key={s.id} className="hover:bg-[#FFFBEB]/50">
                                        <td className="py-2.5 px-3 font-mono font-bold text-[#B45309]">
                                          {s.staff_id}
                                        </td>
                                        <td className="py-2.5 px-3 font-semibold text-[#111827]">
                                          {s.full_name}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono text-[#475569]">
                                          {s.email}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono uppercase text-[10px] text-[#334155]">
                                          {s.status}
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

          {/* SECTION 4: SCAN CODE (LIVE STAFF VALIDATOR) */}
          {activeSection === 'scan' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
                <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#B45309]">
                  Team Ops Live Scanner
                </p>
                <h2 className="text-2xl font-serif font-bold text-[#111827] mt-0.5">
                  Verify &amp; Redeem Member Pass
                </h2>
                <p className="text-xs text-[#475569] mt-1">
                  Scan a member QR code or enter a pass / 6-digit ticket code directly from the
                  operations console.
                </p>
              </div>

              <StaffValidator
                activeStaff={opsStaffContext}
                onTicketConfirmed={loadDashboardData}
              />
            </div>
          )}

          {/* SECTION 5: SUBSCRIPTION & BILLING */}
          {activeSection === 'billing' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase font-bold tracking-widest text-[#B45309]">
                    Plans, Pricing &amp; Quotas
                  </p>
                  <h2 className="text-2xl font-serif font-bold text-[#111827] mt-0.5">
                    Subscription &amp; Billing
                  </h2>
                </div>

                {billingMessage && (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono">
                    {billingMessage}
                  </div>
                )}
              </div>

              {/* Plan Distribution Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase font-bold text-[#475569]">
                      Free Plan
                    </span>
                    <Ticket className="w-4 h-4 text-[#64748B]" />
                  </div>
                  <p className="text-3xl font-mono font-black text-[#111827] mt-2">{freeCount}</p>
                  <p className="text-[11px] font-mono text-[#64748B] mt-1">
                    Active free tier members
                  </p>
                </div>

                <div className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase font-bold text-[#B45309]">
                      Student Plan
                    </span>
                    <GraduationCap className="w-4 h-4 text-[#D97706]" />
                  </div>
                  <p className="text-3xl font-mono font-black text-[#B45309] mt-2">
                    {studentCount}
                  </p>
                  <p className="text-[11px] font-mono text-[#64748B] mt-1">
                    Active student subscriptions
                  </p>
                </div>

                <div className="bg-[#111827] border border-[#1F2937] shadow-md rounded-2xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase font-bold text-[#FBBF24]">
                      Family Plan
                    </span>
                    <Crown className="w-4 h-4 text-[#FBBF24]" />
                  </div>
                  <p className="text-3xl font-mono font-black text-white mt-2">{familyCount}</p>
                  <p className="text-[11px] font-mono text-[#D1D5DB] mt-1">
                    Active family / VIP passes
                  </p>
                </div>
              </div>

              {/* Editable Plan Configurations */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {plans.map((plan) => {
                  const isEditing = editingPlanTier === plan.tier && planForm;
                  return (
                    <div
                      key={plan.tier}
                      className="bg-white border border-[#E2E8F0] shadow-xs rounded-2xl p-5 flex flex-col justify-between gap-4"
                    >
                      {isEditing ? (
                        <form onSubmit={handleSavePlan} className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono uppercase font-bold text-[#B45309]">
                              Editing {plan.tier}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPlanTier(null);
                                setPlanForm(null);
                              }}
                              className="text-xs text-[#64748B] hover:text-[#111827]"
                            >
                              Cancel
                            </button>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                              Plan Name
                            </label>
                            <input
                              type="text"
                              value={planForm.name}
                              onChange={(e) =>
                                setPlanForm({ ...planForm, name: e.target.value })
                              }
                              className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs text-[#111827]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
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
                                className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs font-mono text-[#111827]"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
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
                                className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs font-mono text-[#111827]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono uppercase font-bold text-[#475569] mb-1">
                              Monthly Quota (-1 = Unlimited)
                            </label>
                            <input
                              type="number"
                              value={planForm.monthly_discounts_per_member}
                              onChange={(e) =>
                                setPlanForm({
                                  ...planForm,
                                  monthly_discounts_per_member: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-xs font-mono text-[#111827]"
                            />
                          </div>

                          <button
                            type="submit"
                            className="w-full py-2 rounded-xl bg-gradient-to-r from-[#FBBF24] to-[#D97706] text-[#111827] font-mono font-bold text-xs uppercase flex items-center justify-center gap-1.5"
                          >
                            <Save className="w-3.5 h-3.5" /> Save Plan
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-mono text-[10px] uppercase font-bold">
                                {plan.tier}
                              </span>
                              <span className="text-lg font-mono font-black text-[#111827]">
                                R {plan.price_zar}
                                <span className="text-[11px] font-normal text-[#64748B]">/mo</span>
                              </span>
                            </div>
                            <h3 className="text-lg font-serif font-bold text-[#111827]">
                              {plan.name}
                            </h3>
                            <p className="text-xs text-[#475569]">{plan.tagline}</p>
                            <div className="pt-2 text-xs font-mono text-[#334155] space-y-1">
                              <p>
                                Discount:{' '}
                                <strong className="text-[#B45309]">{plan.monthly_discounts_per_member}%</strong>
                              </p>
                              <p>
                                Monthly Quota:{' '}
                                <strong className="text-[#111827]">
                                  {plan.monthly_discounts_per_member < 0 ? 'Unlimited' : plan.monthly_discounts_per_member}
                                </strong>
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlanTier(plan.tier);
                              setPlanForm({ ...plan });
                            }}
                            className="w-full py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#FEF3C7] border border-[#E2E8F0] hover:border-[#FDE68A] text-xs font-mono font-bold text-[#111827] hover:text-[#B45309] transition-colors"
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#111827]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <p className="text-[10px] font-mono uppercase font-bold text-[#B45309]">
                  Redemption Ticket
                </p>
                <h3 className="text-lg font-serif font-bold text-[#111827]">
                  {selectedTicket.code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="p-1.5 rounded-lg bg-[#F8FAFC] text-[#475569] hover:text-[#111827]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Member</span>
                <span className="text-[#111827] font-bold">{selectedTicket.memberName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Pass Code</span>
                <span className="text-[#B45309] font-bold">{selectedTicket.code}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Restaurant</span>
                <span className="text-[#111827]">{selectedTicket.venueName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Discount Saved</span>
                <span className="text-emerald-700 font-bold">
                  R {selectedTicket.savings}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Status</span>
                <span className="uppercase font-bold text-[#111827]">{selectedTicket.status}</span>
              </div>
              {selectedTicket.voidReason && (
                <div className="pt-1">
                  <span className="text-[#64748B] block mb-1">Void Reason</span>
                  <p className="p-2 rounded bg-red-50 border border-red-200 text-red-800">
                    {selectedTicket.voidReason}
                  </p>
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
                className="px-4 py-2 rounded-xl bg-[#FBBF24] text-[#111827] text-xs font-mono font-bold"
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#111827]">
            <h3 className="text-lg font-serif font-bold text-red-700">
              Void Ticket {selectedTicket.code}?
            </h3>
            <p className="text-xs text-[#475569]">
              This marks the redemption as void in the audit ledger. Provide a reason for records:
            </p>
            <input
              type="text"
              placeholder="e.g. Duplicate scan or table dispute"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-xl text-xs text-[#111827] focus:outline-none focus:border-[#D97706]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setVoidModalOpen(false);
                  setVoidReason('');
                }}
                className="px-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono text-[#334155]"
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[#111827]">
            <h3 className="text-lg font-serif font-bold text-red-700">
              Delete {venueToDelete.name}?
            </h3>
            <p className="text-xs text-[#475569]">
              Are you sure you want to remove{' '}
              <span className="font-mono font-bold text-[#B45309]">
                {venueToDelete.restaurant_code}
              </span>{' '}
              ({venueToDelete.area})? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingVenue}
                onClick={() => setVenueToDelete(null)}
                className="px-4 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono text-[#334155]"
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
    </div>
  );
};