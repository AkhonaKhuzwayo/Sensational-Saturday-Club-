/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserRole, MembershipTier, Venue, AccountCreationRole } from '../../types/club';
import { createAccountByRole, signInClubAccount, fetchVenues, fetchCurrentProfile } from '../../services/clubService';
import { X, Crown, Utensils, ShieldCheck, Mail, Lock, User, Check, Sparkles, KeyRound } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AuthModalProps {
  initialMode?: 'signin' | 'signup';
  initialTier?: MembershipTier;
  onClose: () => void;
  onSuccess: (role: UserRole) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode = 'signup',
  initialTier = 'free',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [roleType, setRoleType] = useState<AccountCreationRole>('member');

  // Form states
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [selectedTier, setSelectedTier] = useState<MembershipTier>(initialTier);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenueUuid, setSelectedVenueUuid] = useState<string>('');
  const [teamInviteCode, setTeamInviteCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTier(initialTier);
    if (initialTier) {
      setRoleType('member');
    }
  }, [initialTier]);

  useEffect(() => {
    fetchVenues().then(vens => {
      const active = vens.filter(v => v.is_active);
      setVenues(active);
      if (active.length > 0) {
        setSelectedVenueUuid(active[0].id);
      }
    });
  }, []);

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) return;

    if (roleType === 'venue_staff') {
      if (!selectedVenueUuid) {
        setErrorMsg('Please select your partner restaurant.');
        return;
      }
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      await createAccountByRole({
        email,
        password,
        fullName,
        role: roleType,
        selectedTier: roleType === 'member' ? selectedTier : 'free',
        venueId: roleType === 'venue_staff' ? selectedVenueUuid : undefined,
        teamInviteCode: roleType === 'admin' ? teamInviteCode : undefined
      });

      try {
        confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
      } catch (e) {}

      onSuccess(roleType === 'venue_staff' ? 'venue_staff' : roleType === 'admin' ? 'admin' : 'member');
    } catch (err: any) {
      setErrorMsg(err.message || 'Account registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSigninSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      await signInClubAccount(email, password);
      const profile = await fetchCurrentProfile();

      if (profile?.role === 'admin') {
        onSuccess('admin');
        return;
      }

      if (roleType === 'admin') {
        setErrorMsg('This account is not registered as an active Team Ops admin.');
        return;
      }

      const targetRole = profile?.role || roleType;
      onSuccess(
        targetRole === 'venue_staff'
          ? 'venue_staff'
          : targetRole === 'admin'
          ? 'admin'
          : 'member'
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Sign in failed. Check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-lg bg-[#171214] border-2 border-[#E5A93C]/50 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#F5F2EB] my-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#0E0E0E] border border-[#3B2B1B] flex items-center justify-center text-[#B8AFA2] hover:text-[#F5F2EB]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Tabs */}
        <div className="text-center pb-6 border-b border-[#3B2B1B] space-y-3">
          <div className="inline-flex items-center space-x-1.5 bg-[#0E0E0E] px-3 py-1 rounded-full border border-[#E5A93C]/30 text-[#E5A93C] text-[10px] uppercase font-mono tracking-widest">
            <Sparkles className="w-3 h-3" />
            <span>Sensational Saturday Club</span>
          </div>

          <div className="flex justify-center space-x-2 pt-2">
            <button
              onClick={() => setMode('signup')}
              className={`px-5 py-2 rounded-xl text-xs font-bold uppercase transition-all ${
                mode === 'signup'
                  ? 'bg-gradient-to-r from-[#E5A93C] to-[#D97724] text-[#0B0A09] shadow-md'
                  : 'bg-[#0E0E0E] text-[#B8AFA2] hover:text-[#F8F5F0]'
              }`}
            >
              Create Account
            </button>
            <button
              onClick={() => setMode('signin')}
              className={`px-5 py-2 rounded-xl text-xs font-bold uppercase transition-all ${
                mode === 'signin'
                  ? 'bg-gradient-to-r from-[#E5A93C] to-[#D97724] text-[#0B0A09] shadow-md'
                  : 'bg-[#0E0E0E] text-[#B8AFA2] hover:text-[#F8F5F0]'
              }`}
            >
              Sign In
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 bg-red-950/60 border border-red-500/50 rounded-xl text-xs text-red-200 text-center font-mono">
            {errorMsg}
          </div>
        )}

        {/* SIGN UP FORM */}
        {mode === 'signup' && (
          <form onSubmit={handleSignupSubmit} className="space-y-6 pt-6">
            
            {/* 3 Role Selector Toggle Cards */}
            <div className="space-y-2">
              <label className="block text-[10px] uppercase font-mono text-[#B8AFA2]">
                I am joining as...
              </label>
              <div className="grid grid-cols-3 gap-2">
                
                {/* User / Member */}
                <button
                  type="button"
                  onClick={() => setRoleType('member')}
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                    roleType === 'member'
                      ? 'bg-gradient-to-br from-[#1C1113] to-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0] shadow-lg'
                      : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2] hover:border-[#E5A93C]/40'
                  }`}
                >
                  <Crown className={`w-4 h-4 ${roleType === 'member' ? 'text-[#E5A93C]' : 'text-[#B8AFA2]'}`} />
                  <div className="mt-2">
                    <p className="font-serif font-bold text-xs text-[#F8F5F0]">Member</p>
                    <p className="text-[9px] text-[#B8AFA2] leading-tight mt-0.5">Diner pass & deals</p>
                  </div>
                </button>

                {/* Restaurant Staff */}
                <button
                  type="button"
                  onClick={() => setRoleType('venue_staff')}
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                    roleType === 'venue_staff'
                      ? 'bg-gradient-to-br from-[#1C1113] to-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0] shadow-lg'
                      : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2] hover:border-[#E5A93C]/40'
                  }`}
                >
                  <Utensils className={`w-4 h-4 ${roleType === 'venue_staff' ? 'text-[#E5A93C]' : 'text-[#B8AFA2]'}`} />
                  <div className="mt-2">
                    <p className="font-serif font-bold text-xs text-[#F8F5F0]">Staff</p>
                    <p className="text-[9px] text-[#B8AFA2] leading-tight mt-0.5">Verify venue passes</p>
                  </div>
                </button>

                {/* Sensational Saturday Team */}
                <button
                  type="button"
                  onClick={() => setRoleType('admin')}
                  className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                    roleType === 'admin'
                      ? 'bg-gradient-to-br from-[#1C1113] to-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0] shadow-lg'
                      : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2] hover:border-[#E5A93C]/40'
                  }`}
                >
                  <ShieldCheck className={`w-4 h-4 ${roleType === 'admin' ? 'text-[#E5A93C]' : 'text-[#B8AFA2]'}`} />
                  <div className="mt-2">
                    <p className="font-serif font-bold text-xs text-[#F8F5F0]">Team Ops</p>
                    <p className="text-[9px] text-[#B8AFA2] leading-tight mt-0.5">Dashboard & metrics</p>
                  </div>
                </button>

              </div>
            </div>

            {/* Common Fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8AFA2]" />
                  <input
                    type="text"
                    required
                    placeholder={roleType === 'member' ? 'Lethabo Mokoena' : roleType === 'venue_staff' ? 'Zola Staff' : 'Admin Director'}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-[#0E0E0E] border border-[#3B2B1B] rounded-xl pl-10 pr-4 py-3 text-xs text-[#F8F5F0] placeholder-[#B8AFA2]/40 focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">
                  {roleType === 'member' ? 'Email Address' : roleType === 'venue_staff' ? 'Work / Staff Email' : 'Team Email'}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8AFA2]" />
                  <input
                    type="email"
                    required
                    placeholder="lethabo@example.co.za"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0E0E0E] border border-[#3B2B1B] rounded-xl pl-10 pr-4 py-3 text-xs text-[#F8F5F0] placeholder-[#B8AFA2]/40 focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8AFA2]" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#0E0E0E] border border-[#3B2B1B] rounded-xl pl-10 pr-4 py-3 text-xs text-[#F8F5F0] placeholder-[#B8AFA2]/40 focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
              </div>

              {/* MEMBER: PLAN SELECTOR */}
              {roleType === 'member' && (
                <div className="space-y-2 pt-2">
                  <label className="block text-[10px] uppercase font-mono text-[#B8AFA2]">
                    Membership Plan Selection
                  </label>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div
                      onClick={() => setSelectedTier('free')}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        selectedTier === 'free'
                          ? 'bg-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0]'
                          : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2] hover:border-[#E5A93C]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#E5A93C]">Free Plan</span>
                        {selectedTier === 'free' && <Check className="w-3.5 h-3.5 text-[#E5A93C]" />}
                      </div>
                      <p className="text-[11px] font-mono font-bold text-[#F8F5F0] mt-1">R0.00 / mo</p>
                      <p className="text-[10px] text-[#B8AFA2] mt-1">1 restaurant discount per month (account required).</p>
                    </div>

                    <div
                      onClick={() => setSelectedTier('student')}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        selectedTier === 'student'
                          ? 'bg-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0]'
                          : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2] hover:border-[#E5A93C]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#E5A93C]">Student Plan</span>
                        {selectedTier === 'student' && <Check className="w-3.5 h-3.5 text-[#E5A93C]" />}
                      </div>
                      <p className="text-[11px] font-mono font-bold text-[#F8F5F0] mt-1">R50.00 / mo</p>
                      <p className="text-[10px] text-[#B8AFA2] mt-1">3 restaurant discounts per month (student-verified).</p>
                    </div>

                    <div
                      onClick={() => setSelectedTier('family')}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        selectedTier === 'family'
                          ? 'bg-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0]'
                          : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2] hover:border-[#E5A93C]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#E5A93C]">Family Plan</span>
                        {selectedTier === 'family' && <Check className="w-3.5 h-3.5 text-[#E5A93C]" />}
                      </div>
                      <p className="text-[11px] font-mono font-bold text-[#F8F5F0] mt-1">R100.00 / mo</p>
                      <p className="text-[10px] text-[#B8AFA2] mt-1">Up to 5 members · 5 discounts/mo each.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* RESTAURANT STAFF: SELECT YOUR RESTAURANT DROPDOWN */}
              {roleType === 'venue_staff' && (
                <div className="space-y-2 pt-2">
                  <label className="block text-[10px] uppercase font-mono text-[#B8AFA2]">
                    Select Your Restaurant <span className="text-[#E5A93C]">*</span>
                  </label>
                  <select
                    value={selectedVenueUuid}
                    onChange={(e) => setSelectedVenueUuid(e.target.value)}
                    required
                    className="w-full bg-[#0E0E0E] border border-[#3B2B1B] rounded-xl px-4 py-3 text-xs text-[#F8F5F0] focus:outline-none focus:border-[#E5A93C]"
                  >
                    {venues.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.restaurant_code}) — {v.area}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-[#B8AFA2]">Links your account to verify redemptions for this partner venue.</p>
                </div>
              )}

              {/* SENSATIONAL SATURDAY TEAM (ADMIN): INVITE CODE */}
              {roleType === 'admin' && (
                <div className="space-y-2 pt-2">
                  <label className="block text-[10px] uppercase font-mono text-[#B8AFA2]">
                    Team Access / Invite Code (Optional)
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8AFA2]" />
                    <input
                      type="text"
                      placeholder="SATURDAY-OPS-2026"
                      value={teamInviteCode}
                      onChange={(e) => setTeamInviteCode(e.target.value)}
                      className="w-full bg-[#0E0E0E] border border-[#3B2B1B] rounded-xl pl-10 pr-4 py-3 text-xs text-[#F8F5F0] placeholder-[#B8AFA2]/40 focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                  <p className="text-[10px] text-[#B8AFA2]">Grants access to Sensational Saturday Team Ops Dashboard.</p>
                </div>
              )}

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-[#E5A93C] to-[#D97724] hover:from-[#F3C66F] hover:to-[#e08329] text-[#0B0A09] font-bold text-xs uppercase tracking-[0.2em] rounded-xl shadow-lg transition-all"
            >
              {loading ? 'Creating Account...' : roleType === 'member' ? 'Create Account & Open Member Pass' : roleType === 'venue_staff' ? 'Register Staff & Open Venue Portal' : 'Register Team & Open Ops Dashboard'}
            </button>

          </form>
        )}

        {/* SIGN IN FORM */}
        {mode === 'signin' && (
          <form onSubmit={handleSigninSubmit} className="space-y-6 pt-6">
            <div className="space-y-2">
              <label className="block text-[10px] uppercase font-mono text-[#B8AFA2]">
                Portal Login Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRoleType('member')}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    roleType === 'member' ? 'bg-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0]' : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2]'
                  }`}
                >
                  <span className="text-[11px] font-bold">Member</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoleType('venue_staff')}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    roleType === 'venue_staff' ? 'bg-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0]' : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2]'
                  }`}
                >
                  <span className="text-[11px] font-bold">Staff</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoleType('admin')}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    roleType === 'admin' ? 'bg-[#3B2B1B]/40 border-[#E5A93C] text-[#F8F5F0]' : 'bg-[#0E0E0E] border-[#3B2B1B] text-[#B8AFA2]'
                  }`}
                >
                  <span className="text-[11px] font-bold">Team Ops</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="lethabo@example.co.za"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0E0E0E] border border-[#3B2B1B] rounded-xl px-4 py-3 text-xs text-[#F8F5F0] placeholder-[#B8AFA2]/40 focus:outline-none focus:border-[#E5A93C]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-[#B8AFA2] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0E0E0E] border border-[#3B2B1B] rounded-xl px-4 py-3 text-xs text-[#F8F5F0] placeholder-[#B8AFA2]/40 focus:outline-none focus:border-[#E5A93C]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-[#E5A93C] to-[#D97724] hover:from-[#F3C66F] hover:to-[#e08329] text-[#0B0A09] font-bold text-xs uppercase tracking-[0.2em] rounded-xl shadow-lg transition-all"
            >
              {loading ? 'Signing In...' : `Sign In to ${roleType === 'member' ? 'Member Pass' : roleType === 'venue_staff' ? 'Staff Portal' : 'Team Ops Dashboard'}`}
            </button>
          </form>
        )}

      </div>
    </div>
  );
};
