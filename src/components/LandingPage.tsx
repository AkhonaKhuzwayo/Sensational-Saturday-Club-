/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Deal, Venue, Member, UserRole, RestaurantMenuItem, MembershipTier } from '../types/club';
import { fetchRestaurantMenus } from '../services/clubService';
import { Search, MapPin, ArrowRight, Sparkles, Mail, Send, CheckCircle2, Crown, User, Utensils, BookOpen, X, Tag, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

interface LandingPageProps {
  deals: Deal[];
  venues: Venue[];
  member: Member;
  onSelectDeal: (deal: Deal) => void;
  onOpenUpgrade: () => void;
  onNavigateToPortal: (role: UserRole) => void;
  onOpenAuth?: (mode: 'signin' | 'signup') => void;
  onSelectPlan?: (tier: MembershipTier) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  deals,
  venues,
  member,
  onSelectDeal,
  onOpenUpgrade,
  onNavigateToPortal,
  onOpenAuth,
  onSelectPlan
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [scrolled, setScrolled] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Explorer state
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedArea, setSelectedArea] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Live restaurant menu state
  const [activeMenuVenue, setActiveMenuVenue] = useState<Venue | null>(null);
  const [liveMenuItems, setLiveMenuItems] = useState<RestaurantMenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState<boolean>(false);
  const [menuError, setMenuError] = useState<string | null>(null);

  // Contact form state
  const [formName, setFormName] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formInquiryType, setFormInquiryType] = useState<string>('VIP Member Pass Inquiry');
  const [formMessage, setFormMessage] = useState<string>('');
  const [formSubmitted, setFormSubmitted] = useState<boolean>(false);

  const openVenueLiveMenu = async (venue: Venue) => {
    setActiveMenuVenue(venue);
    setLoadingMenu(true);
    setMenuError(null);
    try {
      const items = await fetchRestaurantMenus(venue.id, true);
      setLiveMenuItems(items);
    } catch (err: any) {
      setMenuError(err.message || 'Unable to load live menu.');
      setLiveMenuItems([]);
    } finally {
      setLoadingMenu(false);
    }
  };

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = 0.55; // slow-motion luxury effect
    }
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formEmail) return;
    setFormSubmitted(true);
    try {
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    } catch (e) {}
    setTimeout(() => {
      setFormName('');
      setFormEmail('');
      setFormPhone('');
      setFormMessage('');
    }, 3000);
  };

  const areas = ['All', 'Umhlanga', 'Florida Road', 'Point Waterfront', 'Morningside'];
  const categories = ['All', 'Dining', 'Nightlife', 'Rooftop & Lounge'];

  const filteredDeals = deals.filter(deal => {
    const matchesSearch = deal.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          deal.venueName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          deal.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesArea = selectedArea === 'All' || deal.area === selectedArea;
    const matchesCategory = selectedCategory === 'All' || deal.category === selectedCategory || (selectedCategory === 'Rooftop & Lounge' && deal.category === 'Nightlife');
    return matchesSearch && matchesArea && matchesCategory;
  });

  const teamMembers = [
    {
      name: 'Aiden Khumalo',
      role: 'Founder & Creative Director',
      bio: 'Former nightlife director across Durban & Umhlanga with a passion for editorial dining spaces.',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&auto=format&fit=crop&q=80'
    },
    {
      name: 'Naledi Dlamini',
      role: 'Head of Venue Partnerships',
      bio: 'Securing private ocean-view tables and chef collaborations at Durban’s top culinary establishments.',
      image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80'
    },
    {
      name: 'Julian Van Zyl',
      role: 'Culinary & Mixology Curator',
      bio: 'Award-winning sommelier and craft cocktail visionary overseeing signature Saturday coastal pairings.',
      image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&auto=format&fit=crop&q=80'
    },
    {
      name: 'Zoe Mthembu',
      role: 'VIP Concierge Lead',
      bio: 'Dedicated to ensuring frictionless door arrivals, priority queuing, and bespoke member requests in Durban.',
      image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80'
    }
  ];

  return (
    <div className="w-full max-w-full overflow-x-clip min-h-screen bg-[#0B0A09] text-[#F8F5F0] font-sans selection:bg-[#E5A93C] selection:text-[#0B0A09]">
      
      {/* 0. GLASSMORPHISM TOP NAVIGATION BAR */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0A0A0A]/90 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.6)] border-b border-[#E5A93C]/15 py-3'
          : 'bg-gradient-to-b from-[#0A0A0A]/90 via-[#0A0A0A]/45 to-transparent py-5'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Brand Mark */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div>
              <div className="flex items-center space-x-2">
                <span style={{ fontFamily: "'Cinzel', serif" }} className="font-semibold text-lg sm:text-xl tracking-[0.14em] uppercase text-[#E5A93C]">
                  Sensational Saturday
                </span>
              </div>
              <p className="text-[9px] tracking-widest uppercase text-[#B8AFA2]/70 font-semibold">
                Durban Nightlife & Dining Club
              </p>
            </div>
          </div>

          {/* Center Smooth-Scroll Links */}
          <nav className="hidden md:flex items-center space-x-8 text-xs uppercase tracking-widest font-semibold text-[#B8AFA2]">
            <a href="#about" className="hover:text-[#E5A93C] transition-colors whitespace-nowrap">About</a>
            <a href="#plans" className="hover:text-[#E5A93C] transition-colors whitespace-nowrap">Plans</a>
            <a href="#team" className="hover:text-[#E5A93C] transition-colors whitespace-nowrap">Team</a>
            <a href="#venues" className="hover:text-[#E5A93C] transition-colors whitespace-nowrap">Venues</a>
            <a href="#contact" className="hover:text-[#E5A93C] transition-colors whitespace-nowrap">Contact</a>
          </nav>

          {/* Right Quick Access Pills */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => onOpenAuth ? onOpenAuth('signup') : onNavigateToPortal('member')}
              className="px-4 py-2 bg-[#E5A93C] hover:bg-[#F3C66F] text-[#0B0A09] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center space-x-1.5"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>

            <button
              onClick={() => onOpenAuth ? onOpenAuth('signin') : onNavigateToPortal('member')}
              className="hidden sm:flex px-3 py-2 bg-[#161412] hover:bg-[#1A1816] border border-[#E5A93C]/20 text-[#B8AFA2] hover:text-[#F8F5F0] font-bold text-xs uppercase tracking-wider rounded-xl transition-all items-center space-x-1.5"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          </div>

        </div>
      </header>

      {/* 1. HERO SECTION WITH SLOW-MOTION LUXURY VIDEO BACKGROUND */}
      <section className="relative min-h-screen flex items-center justify-center pt-28 pb-16 overflow-hidden">
        
        {/* Background Video with slow-motion ref */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="w-full h-full object-cover scale-105 filter brightness-50 contrast-125"
            poster="https://images.unsplash.com/photo-1544025162-d76694265947?w=1600&auto=format&fit=crop&q=80"
          >
            <source src="https://assets.mixkit.co/videos/preview/mixkit-pouring-red-wine-into-a-glass-41584-large.mp4" type="video/mp4" />
          </video>
          {/* Radial / Linear Obsidian Vignette */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B0A09]/80 via-[#0B0A09]/50 to-[#0B0A09]" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-24 space-y-8">
          
          <div className="inline-flex items-center space-x-2 bg-[#161412]/80 backdrop-blur-md border border-[#E5A93C]/30 px-4 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span className="text-[10px] sm:text-xs tracking-[0.25em] font-mono text-[#E5A93C] uppercase">
              DURBAN'S PRIVATE NIGHTLIFE & EDITORIAL DINING CLUB
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-serif font-normal tracking-tight text-[#F8F5F0] leading-[1.08]">
            Curated Nights. <br />
            <span className="italic text-[#E5A93C]">Unrivaled Tables.</span> <br />
            Sensational Saturdays.
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base md:text-lg text-[#B8AFA2] font-light leading-relaxed">
            Unlock privileged access to Durban's most coveted rooftop lounges, speakeasies, and chef-led dining rooms across Umhlanga Rocks, Florida Road, Point Waterfront, and Morningside.
          </p>

          {/* Dual CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <button
              onClick={() => onNavigateToPortal('member')}
              className="w-full sm:w-auto px-8 py-4 bg-[#E5A93C] hover:bg-[#F3C66F] text-[#0B0A09] font-bold text-xs uppercase tracking-[0.2em] rounded-2xl shadow-2xl shadow-[#E5A93C]/20 transition-all transform hover:-translate-y-0.5 flex items-center justify-center space-x-2"
            >
              <span>Claim Your Member Pass</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href="#venues"
              className="w-full sm:w-auto px-8 py-4 bg-[#161412]/80 hover:bg-[#1A1816] backdrop-blur-md border border-[#E5A93C]/30 text-[#F8F5F0] font-bold text-xs uppercase tracking-[0.2em] rounded-2xl transition-all flex items-center justify-center space-x-2"
            >
              <span>Explore Durban Venues</span>
            </a>
          </div>

          {/* Live Club Metrics Strip */}
          <div className="pt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto border-t border-[#E5A93C]/15">
            <div className="text-center">
              <p className="text-2xl font-serif font-bold text-[#E5A93C]">25+ Durban Venues</p>
              <p className="text-[10px] uppercase font-mono text-[#B8AFA2] mt-1">Exclusive Tables & VIP Bars</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-serif font-bold text-[#E5A93C]">Umhlanga • Florida Rd • Point</p>
              <p className="text-[10px] uppercase font-mono text-[#B8AFA2] mt-1">Coastal & City Hotspots</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-serif font-bold text-[#E5A93C]">Instant Digital Pass</p>
              <p className="text-[10px] uppercase font-mono text-[#B8AFA2] mt-1">60s Secure QR Verification</p>
            </div>
          </div>

        </div>
      </section>

      {/* 2. ABOUT SECTION ("THE ART OF THE SATURDAY") */}
      <section id="about" className="py-28 bg-[#0B0A09] border-t border-[#E5A93C]/10 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Column: Editorial Story */}
            <div className="lg:col-span-7 space-y-6">
              <span className="text-xs uppercase font-mono tracking-[0.25em] text-[#E5A93C]">
                ABOUT SENSATIONAL SATURDAYS
              </span>
              <h2 className="text-3xl sm:text-5xl font-serif font-normal text-[#F8F5F0] leading-tight">
                From One Night Out to <span className="italic text-[#E5A93C]">Every Day of the Week</span>
              </h2>
              
              <div className="space-y-4 text-sm sm:text-base text-[#B8AFA2] font-light leading-relaxed">
                <p>
                  Sensational Saturday began as a series of live event nights—and The Club turns that energy into an everyday dining and lifestyle membership. With one simple digital pass, members unlock exclusive specials across a rotating network of partner restaurants, any day of the week—no coupon books and no waiting for event night.
                </p>
                <p>
                  Simply browse participating venues, generate your auto-refreshing pass at the table, and watch your running 'Saved So Far' total grow with every visit—while helping great local restaurants stay buzzing all week long.
                </p>
              </div>

              {/* 3 Gold-Bordered Pillar Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
                <div className="bg-[#161412] border border-[#E5A93C]/20 rounded-2xl p-5 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-[#E5A93C]/10 flex items-center justify-center text-[#E5A93C] font-serif font-bold">01</div>
                  <h4 className="font-serif font-bold text-sm text-[#F8F5F0]">Dine Any Day</h4>
                  <p className="text-xs text-[#B8AFA2]">Exclusive specials at core and rotating partner restaurants across the network, any day of the week.</p>
                </div>

                <div className="bg-[#161412] border border-[#E5A93C]/20 rounded-2xl p-5 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-[#E5A93C]/10 flex items-center justify-center text-[#E5A93C] font-serif font-bold">02</div>
                  <h4 className="font-serif font-bold text-sm text-[#F8F5F0]">Instant Digital Pass</h4>
                  <p className="text-xs text-[#B8AFA2]">Auto-refreshing QR and 6-digit pass verified in seconds—no coupon books or expired screenshots.</p>
                </div>

                <div className="bg-[#161412] border border-[#E5A93C]/20 rounded-2xl p-5 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-[#E5A93C]/10 flex items-center justify-center text-[#E5A93C] font-serif font-bold">03</div>
                  <h4 className="font-serif font-bold text-sm text-[#F8F5F0]">Live Events & Savings</h4>
                  <p className="text-xs text-[#B8AFA2]">Track every Rand saved in real time, plus stay connected to live Sensational Saturday event nights.</p>
                </div>
              </div>
            </div>

            {/* Right Column: Layered Editorial Visual */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Offset gold border frame */}
                <div className="absolute -inset-4 rounded-3xl border border-[#E5A93C]/30 transform rotate-2 pointer-events-none" />
                <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#E5A93C]/25 bg-[#161412]">
                  <img
                    src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&auto=format&fit=crop&q=80"
                    alt="Luxury dining and lounge"
                    className="w-full h-[460px] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-transparent to-transparent" />
                  
                  {/* Floating glass badge */}
                  <div className="absolute bottom-6 left-6 right-6 bg-[#161412]/90 backdrop-blur-md border border-[#E5A93C]/40 rounded-2xl p-4 shadow-xl">
                    <p className="text-[10px] uppercase font-mono text-[#E5A93C]">SENSATIONAL SATURDAY CLUB</p>
                    <p className="text-sm font-serif font-bold text-[#F8F5F0] mt-0.5">Everyday Dining & Lifestyle Membership</p>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* 2B. MEMBERSHIP & SUBSCRIPTION PLANS SECTION */}
      <section id="plans" className="py-24 bg-[#0E0D0B] border-t border-[#E5A93C]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs uppercase font-mono tracking-[0.25em] text-[#E5A93C]">
              MEMBERSHIP & SUBSCRIPTION
            </span>
            <h2 className="text-3xl sm:text-5xl font-serif font-normal text-[#F8F5F0]">
              Choose Your <span className="italic text-[#E5A93C]">Club Access</span>
            </h2>
            <p className="text-sm text-[#B8AFA2]">
              Every tier includes an instant digital QR pass and live partner menu access. Upgrade anytime as your dining cadence grows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {/* Free Plan */}
            <div className="bg-[#161412] border border-[#E5A93C]/20 rounded-2xl p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono uppercase tracking-widest text-[#B8AFA2]">
                    Starter Access
                  </p>
                  <h3 className="text-2xl font-serif font-bold text-[#F8F5F0]">Free Plan</h3>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-mono tabular-nums font-black text-[#F8F5F0]">
                    R0.00
                  </span>
                  <span className="text-xs font-mono text-[#B8AFA2]">/ month</span>
                </div>

                <p className="text-xs text-[#B8AFA2] leading-relaxed">
                  An account is required to claim introductory specials across our partner dining rooms.
                </p>

                <ul className="space-y-3 pt-4 border-t border-[#E5A93C]/15 text-xs text-[#F8F5F0]">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>1 restaurant discount per month</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>Personal Member Pass & scannable QR code</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>Browse live partner restaurant menus</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => (onSelectPlan ? onSelectPlan('free') : onNavigateToPortal('member'))}
                className="w-full py-3.5 bg-[#0B0A09] hover:bg-[#1C1113] border border-[#E5A93C]/40 text-[#E5A93C] font-bold text-xs uppercase tracking-[0.18em] rounded-xl transition-all"
              >
                Get Started
              </button>
            </div>

            {/* Student Plan */}
            <div className="bg-[#161412] border border-[#E5A93C]/35 rounded-2xl p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-mono uppercase tracking-widest text-[#E5A93C]">
                    Student-Verified
                  </p>
                  <h3 className="text-2xl font-serif font-bold text-[#F8F5F0]">Student Plan</h3>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-mono tabular-nums font-black text-[#E5A93C]">
                    R50.00
                  </span>
                  <span className="text-xs font-mono text-[#B8AFA2]">/ month</span>
                </div>

                <p className="text-xs text-[#B8AFA2] leading-relaxed">
                  Includes the Free plan plus 2 additional monthly restaurant discounts for verified students.
                </p>

                <ul className="space-y-3 pt-4 border-t border-[#E5A93C]/15 text-xs text-[#F8F5F0]">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>3 restaurant discounts per month (Free + 2 bonus)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>Any-day access across participating Durban venues</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>Instant QR pass verification & savings tracker</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => (onSelectPlan ? onSelectPlan('student') : onNavigateToPortal('member'))}
                className="w-full py-3.5 bg-[#E5A93C] hover:bg-[#F3C66F] text-[#0B0A09] font-bold text-xs uppercase tracking-[0.18em] rounded-xl shadow-lg transition-all"
              >
                Subscribe Student
              </button>
            </div>

            {/* Family Plan */}
            <div className="bg-gradient-to-b from-[#1C1113] to-[#161412] border-2 border-[#E5A93C] rounded-2xl p-7 flex flex-col justify-between space-y-6 shadow-2xl">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs font-mono uppercase tracking-widest text-[#E5A93C]">
                      Shared Group Value
                    </p>
                    <h3 className="text-2xl font-serif font-bold text-[#F8F5F0]">Family Plan</h3>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-md bg-[#E5A93C] text-[#0B0A09] font-bold shrink-0">
                    Best Value
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-mono tabular-nums font-black text-[#E5A93C]">
                    R100.00
                  </span>
                  <span className="text-xs font-mono text-[#B8AFA2]">/ month</span>
                </div>

                <p className="text-xs text-[#B8AFA2] leading-relaxed">
                  Built for households & dining groups—up to 5 members on a single subscription.
                </p>

                <ul className="space-y-3 pt-4 border-t border-[#E5A93C]/20 text-xs text-[#F8F5F0]">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>Up to 5 members on one shared plan</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>5 restaurant discounts per month for each member</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#E5A93C] shrink-0 mt-0.5" />
                    <span>Up to 25 total monthly redemptions across the group</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => (onSelectPlan ? onSelectPlan('family') : onNavigateToPortal('member'))}
                className="w-full py-3.5 bg-gradient-to-r from-[#E5A93C] to-[#D97724] hover:from-[#F3C66F] hover:to-[#e08329] text-[#0B0A09] font-bold text-xs uppercase tracking-[0.18em] rounded-xl shadow-lg transition-all"
              >
                Subscribe Family
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MEET THE TEAM SECTION ("THE CURATORS BEHIND THE NIGHT") */}
      <section id="team" className="py-28 bg-[#110F0D] border-t border-[#E5A93C]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          
          <div className="text-center max-w-2xl mx-auto space-y-4">
            <span className="text-xs uppercase font-mono tracking-[0.25em] text-[#E5A93C]">
              MEET THE TEAM
            </span>
            <h2 className="text-3xl sm:text-5xl font-serif font-normal text-[#F8F5F0]">
              The Hosts & Curators
            </h2>
            <p className="text-sm text-[#B8AFA2]">
              Hospitality veterans, nightlife directors, and culinary scouts crafting every weekend experience.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {teamMembers.map((member, idx) => (
              <div
                key={idx}
                className="group bg-[#161412] border border-[#E5A93C]/15 hover:border-[#E5A93C]/50 rounded-2xl overflow-hidden shadow-xl transition-all duration-300 flex flex-col"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#161412] via-transparent to-transparent" />
                  
                  <div className="absolute top-3 left-3 bg-[#0B0A09]/80 backdrop-blur-md border border-[#E5A93C]/30 px-3 py-1 rounded-full">
                    <span className="text-[10px] font-mono font-bold text-[#E5A93C] uppercase">
                      {member.role}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-[#F8F5F0]">{member.name}</h3>
                    <p className="text-xs text-[#B8AFA2] mt-1.5 leading-relaxed">{member.bio}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 4. OUR VENUES SECTION ("SIGNATURE VENUES & SATURDAY EXPERIENCES") */}
      <section id="venues" className="py-28 bg-[#0B0A09] border-t border-[#E5A93C]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <span className="text-xs uppercase font-mono tracking-[0.25em] text-[#E5A93C]">
                OUR VENUES
              </span>
              <h2 className="text-3xl sm:text-5xl font-serif font-normal text-[#F8F5F0]">
                Iconic Rooms Across South Africa
              </h2>
              <p className="text-sm text-[#B8AFA2]">
                Browse live partner venues and instant member redemptions.
              </p>
            </div>

            {/* Quick Portal Switch CTA */}
            <button
              onClick={() => onNavigateToPortal('member')}
              className="px-6 py-3 bg-[#E5A93C] hover:bg-[#F3C66F] text-[#0B0A09] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center space-x-2 self-start md:self-auto"
            >
              <span>Open Member Pass Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Search & Area Filter Bar */}
          <div className="bg-[#161412] border border-[#E5A93C]/20 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8AFA2]" />
                <input
                  type="text"
                  placeholder="Search venues, cocktails, steaks, areas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-[#0B0A09] border border-[#E5A93C]/20 rounded-2xl pl-11 pr-4 py-3 text-sm text-[#F8F5F0] placeholder-[#B8AFA2]/40 focus:outline-none focus:border-[#E5A93C]"
                />
              </div>
            </div>

            {/* Area & Category Filters */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5A93C]/15">
              <span className="text-xs uppercase font-mono text-[#B8AFA2] mr-2">Area:</span>
              {areas.map(area => (
                <button
                  key={area}
                  onClick={() => setSelectedArea(area)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    selectedArea === area
                      ? 'bg-[#E5A93C] text-[#0B0A09] font-bold shadow-md'
                      : 'bg-[#0B0A09] text-[#B8AFA2] hover:text-[#F8F5F0] border border-[#E5A93C]/15'
                  }`}
                >
                  {area}
                </button>
              ))}

              <div className="h-4 w-[1px] bg-[#E5A93C]/20 mx-2 hidden sm:block" />

              <span className="text-xs uppercase font-mono text-[#B8AFA2] mr-2">Category:</span>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#E5A93C] text-[#0B0A09] font-bold shadow-md'
                      : 'bg-[#0B0A09] text-[#B8AFA2] hover:text-[#F8F5F0] border border-[#E5A93C]/15'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Partner Restaurants Live Menu Strip */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xl font-serif font-bold text-[#F8F5F0]">
                  Partner Restaurants & Live Menus
                </h3>
                <p className="text-xs text-[#B8AFA2]">
                  Select any restaurant below to inspect its live menu & member specials.
                </p>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#E5A93C] bg-[#161412] border border-[#E5A93C]/25 px-3 py-1 rounded-full self-start">
                Synced Live from Supabase
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {venues
                .filter(v => v.is_active)
                .filter(v => selectedArea === 'All' || v.area === selectedArea)
                .filter(
                  v =>
                    !searchTerm.trim() ||
                    v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    v.area.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    v.restaurant_code.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(venue => (
                  <div
                    key={venue.id}
                    className="bg-[#161412] border border-[#E5A93C]/20 hover:border-[#E5A93C]/60 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all shadow-lg"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-[#3B2B1B] text-[#E5A93C] border border-[#E5A93C]/30">
                          {venue.area}
                        </span>
                        <span className="text-[10px] font-mono text-[#B8AFA2]">
                          {venue.restaurant_code}
                        </span>
                      </div>
                      <h4 className="text-lg font-serif font-bold text-[#F8F5F0]">
                        {venue.name}
                      </h4>
                      <p className="text-xs text-[#B8AFA2] line-clamp-1">
                        {venue.address || venue.area}
                      </p>
                    </div>

                    <button
                      onClick={() => openVenueLiveMenu(venue)}
                      className="w-full py-2.5 bg-[#0B0A09] hover:bg-[#E5A93C] text-[#E5A93C] hover:text-[#0B0A09] border border-[#E5A93C]/30 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center space-x-2"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>View Live Menu</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>

          {/* Venues & Deals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDeals.map(deal => {
              const matchedVenue = venues.find(v => v.id === deal.venueId || v.id === deal.venue_id);
              return (
              <div
                key={deal.id}
                className="group relative rounded-3xl bg-[#161412] border border-[#E5A93C]/20 hover:border-[#E5A93C]/60 transition-all duration-300 flex flex-col overflow-hidden shadow-xl"
              >
                <div className="relative h-52 w-full overflow-hidden">
                  <img
                    src={deal.imageUrl}
                    alt={deal.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 filter brightness-125 contrast-110 saturate-110"
                  />

                  {/* Top-Left Privilege Badge */}
                  <div className="absolute top-3 left-3 bg-[#0B0A09] border border-[#E5A93C]/60 px-3.5 py-1.5 rounded-full shadow-2xl">
                    <span className="text-[10px] font-black tracking-widest text-[#E5A93C] uppercase">
                      {deal.tag}
                    </span>
                  </div>

                  {/* Top-Right Location Pin */}
                  <div className="absolute top-3 right-3 bg-[#0B0A09] border border-[#E5A93C]/40 px-3 py-1.5 rounded-full flex items-center space-x-1 shadow-2xl">
                    <MapPin className="w-3 h-3 text-[#E5A93C]" />
                    <span className="text-[10px] font-bold text-[#F8F5F0]">{deal.area}</span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#B8AFA2]">{deal.venueName}</span>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-md bg-[#0B0A09] text-[#E5A93C] border border-[#E5A93C]/20">
                        Tier: {deal.minimumTier}+
                      </span>
                    </div>

                    <h4 className="text-lg font-serif font-bold text-[#F8F5F0] mt-1 group-hover:text-[#E5A93C] transition-colors">
                      {deal.title}
                    </h4>

                    <p className="text-xs text-[#B8AFA2] mt-2 line-clamp-2">
                      {deal.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E5A93C]/15 flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-mono font-extrabold text-[#E5A93C]">
                          R {deal.discountedPrice}
                        </span>
                        {deal.originalPrice > deal.discountedPrice && (
                          <span className="text-xs font-mono text-[#B8AFA2] line-through">
                            R {deal.originalPrice}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-emerald-400 font-medium">
                        You save R {deal.savings}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      {matchedVenue && (
                        <button
                          onClick={() => openVenueLiveMenu(matchedVenue)}
                          className="px-3 py-2.5 bg-[#0B0A09] hover:bg-[#1C1113] border border-[#E5A93C]/30 text-[#E5A93C] font-bold text-xs uppercase rounded-xl transition-all"
                          title="View Live Menu"
                        >
                          Menu
                        </button>
                      )}
                      <button
                        onClick={() => onSelectDeal(deal)}
                        className="px-4 py-2.5 bg-[#E5A93C] hover:bg-[#F3C66F] text-[#0B0A09] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center space-x-1"
                      >
                        <span>Redeem</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* LIVE RESTAURANT MENU MODAL */}
      {activeMenuVenue && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-[#161412] border-2 border-[#E5A93C]/50 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#F8F5F0] my-auto space-y-6">
            <button
              onClick={() => setActiveMenuVenue(null)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#0B0A09] border border-[#E5A93C]/30 flex items-center justify-center text-[#B8AFA2] hover:text-[#F8F5F0]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-2 pb-4 border-b border-[#E5A93C]/15">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#3B2B1B] text-[#E5A93C] border border-[#E5A93C]/30">
                  Live Club Menu
                </span>
                <span className="text-[10px] font-mono text-[#B8AFA2]">
                  {activeMenuVenue.restaurant_code} • {activeMenuVenue.area}
                </span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#F8F5F0]">
                {activeMenuVenue.name}
              </h3>
              <p className="text-xs text-[#B8AFA2]">
                {activeMenuVenue.address || activeMenuVenue.area}
              </p>
            </div>

            {loadingMenu ? (
              <div className="py-12 text-center text-xs font-mono text-[#B8AFA2]">
                Loading live dishes & member specials...
              </div>
            ) : menuError ? (
              <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200 font-mono">
                {menuError}
              </div>
            ) : liveMenuItems.length === 0 ? (
              <div className="bg-[#0B0A09] border border-[#E5A93C]/15 rounded-2xl p-8 text-center space-y-2">
                <Utensils className="w-8 h-8 text-[#E5A93C]/60 mx-auto" />
                <p className="text-sm font-serif font-bold text-[#F8F5F0]">
                  Menu items coming soon
                </p>
                <p className="text-xs text-[#B8AFA2]">
                  This restaurant is currently updating its live dishes in Team Ops.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {liveMenuItems.map(item => (
                  <div
                    key={item.id}
                    className="bg-[#0B0A09] border border-[#E5A93C]/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#1C1113] text-[#E5A93C] border border-[#E5A93C]/20">
                          {item.category}
                        </span>
                        {item.member_discount_label && (
                          <span className="inline-flex items-center space-x-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#E5A93C]/15 text-[#E5A93C] border border-[#E5A93C]/30">
                            <Tag className="w-2.5 h-2.5" />
                            <span>{item.member_discount_label}</span>
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-serif font-bold text-[#F8F5F0]">
                        {item.item_name}
                      </h4>
                      {item.description && (
                        <p className="text-xs text-[#B8AFA2] leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-lg font-mono font-black text-[#E5A93C]">
                        R {item.price_zar}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-[#E5A93C]/15 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-[11px] text-[#B8AFA2]">
                Present your digital Member Pass QR at the table to unlock club rates.
              </p>
              <button
                onClick={() => {
                  setActiveMenuVenue(null);
                  onNavigateToPortal('member');
                }}
                className="px-5 py-2.5 bg-gradient-to-r from-[#E5A93C] to-[#D97724] text-[#0B0A09] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg"
              >
                Open Member Pass
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. CONTACT US & VIP CONCIERGE SECTION */}
      <section id="contact" className="py-28 bg-[#110F0D] border-t border-[#E5A93C]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="bg-[#161412] border border-[#E5A93C]/25 rounded-3xl p-8 md:p-14 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* Left Column: Concierge & Partnerships */}
            <div className="lg:col-span-5 space-y-6">
              <span className="text-xs uppercase font-mono tracking-[0.25em] text-[#E5A93C]">
                CONTACT & CONCIERGE
              </span>
              <h2 className="text-3xl sm:text-4xl font-serif font-normal text-[#F8F5F0]">
                Inquire for VIP Tables or Venue Partnerships
              </h2>
              <p className="text-sm text-[#B8AFA2] font-light leading-relaxed">
                Whether you are booking a private group table for Saturday night or applying to feature your restaurant or lounge in our portfolio, our concierge team responds within 2 hours.
              </p>

              <div className="space-y-4 pt-4 text-xs font-mono text-[#B8AFA2]">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-[#E5A93C]/10 flex items-center justify-center text-[#E5A93C]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#E5A93C]">Concierge Desk</p>
                    <p className="text-sm text-[#F8F5F0]">concierge@sensationalsaturday.co.za</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-[#E5A93C]/10 flex items-center justify-center text-[#E5A93C]">
                    <Utensils className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#E5A93C]">Venue Partnerships</p>
                    <p className="text-sm text-[#F8F5F0]">venues@sensationalsaturday.co.za</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-[#E5A93C]/10 flex items-center justify-center text-[#E5A93C]">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-[#E5A93C]">Active Hubs</p>
                    <p className="text-sm text-[#F8F5F0]">Umhlanga • Florida Road • Point Waterfront • Durban</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Inquiry Form */}
            <div className="lg:col-span-7 bg-[#0B0A09] border border-[#E5A93C]/20 rounded-2xl p-6 sm:p-8">
              {formSubmitted ? (
                <div className="py-16 text-center space-y-4 animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-serif font-bold text-[#F8F5F0]">Inquiry Received</h3>
                  <p className="text-xs text-[#B8AFA2] max-w-sm mx-auto">
                    Thank you, {formName}. Our VIP concierge desk has received your request and will be in touch within 2 hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  <h3 className="text-lg font-serif font-bold text-[#F8F5F0] pb-2 border-b border-[#E5A93C]/15">
                    Send Concierge Message
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Full Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Lethabo Mokoena"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full bg-[#161412] border border-stone-800 focus:border-[#E5A93C] rounded-xl px-4 py-3 text-xs text-stone-100 placeholder-stone-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="lethabo@example.co.za"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        className="w-full bg-[#161412] border border-stone-800 focus:border-[#E5A93C] rounded-xl px-4 py-3 text-xs text-stone-100 placeholder-stone-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Phone / WhatsApp</label>
                      <input
                        type="text"
                        placeholder="+27 82 000 0000"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        className="w-full bg-[#161412] border border-stone-800 focus:border-[#E5A93C] rounded-xl px-4 py-3 text-xs text-stone-100 placeholder-stone-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Inquiry Type</label>
                      <select
                        value={formInquiryType}
                        onChange={(e) => setFormInquiryType(e.target.value)}
                        className="w-full bg-[#161412] border border-stone-800 focus:border-[#E5A93C] rounded-xl px-4 py-3 text-xs text-stone-100 focus:outline-none"
                      >
                        <option value="VIP Member Pass Inquiry">VIP Member Pass Inquiry</option>
                        <option value="Private Table Reservation">Private Table Reservation</option>
                        <option value="Venue Partnership Application">Venue Partnership Application</option>
                        <option value="Press & Events">Press & Events</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Message / Requirements</label>
                    <textarea
                      rows={3}
                      placeholder="Specify date, party size, or specific lounge..."
                      value={formMessage}
                      onChange={(e) => setFormMessage(e.target.value)}
                      className="w-full bg-[#161412] border border-stone-800 focus:border-[#E5A93C] rounded-xl px-4 py-3 text-xs text-stone-100 placeholder-stone-500 focus:outline-none resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-[#E5A93C] hover:bg-[#F3C66F] text-[#0B0A09] font-bold text-xs uppercase tracking-[0.2em] rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submit Concierge Request</span>
                  </button>
                </form>
              )}
            </div>

          </div>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#E5A93C]/15 bg-[#0B0A09] py-12 text-center text-xs text-[#B8AFA2]">
        <div className="max-w-7xl mx-auto px-4 space-y-4">
          <div className="flex items-center justify-center space-x-2">
            <span className="font-serif italic text-lg text-[#E5A93C]">Sensational</span>
            <span className="font-sans font-black tracking-widest text-xs uppercase text-[#F8F5F0]">SATURDAY</span>
          </div>
          <p className="max-w-md mx-auto">
            South Africa's Private Nightlife & Editorial Dining Club. All rights reserved. POPIA compliant.
          </p>
          <div className="flex justify-center space-x-6 text-[10px] uppercase font-mono tracking-widest text-[#E5A93C] pt-2">
            <a href="#about" className="hover:underline">About</a>
            <a href="#venues" className="hover:underline">Venues</a>
            <a href="#contact" className="hover:underline">Concierge</a>
            <button onClick={() => onNavigateToPortal('member')} className="hover:underline">Member Pass</button>
          </div>
        </div>
      </footer>

    </div>
  );
};
