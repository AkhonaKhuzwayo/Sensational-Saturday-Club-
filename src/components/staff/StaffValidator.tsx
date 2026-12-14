/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import confetti from 'canvas-confetti';
import {
  StaffUser,
  RedemptionTicket,
  MemberPassValidationResult,
  Profile,
  Venue,
} from '../../types/club';
import {
  validatePassOrTicketCode,
  confirmStaffMemberRedemption,
  fetchTeamRedemptionTickets,
  fetchAllAccountsForTeam,
  fetchVenues,
  getMemberPassCode,
} from '../../services/clubService';
import {
  Utensils,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Camera,
  Keyboard,
  ShieldCheck,
  UserCheck,
  Sparkles,
  RefreshCw,
  VideoOff,
  Lock,
} from 'lucide-react';

interface StaffValidatorProps {
  activeStaff: StaffUser;
  onTicketConfirmed: () => void;
  allowVenueSwitch?: boolean;
}

type TerminalMode = 'manual' | 'camera';

export const StaffValidator: React.FC<StaffValidatorProps> = ({
  activeStaff,
  onTicketConfirmed,
  allowVenueSwitch = false,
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

  const [terminalMode, setTerminalMode] = useState<TerminalMode>('manual');
  const [codeInput, setCodeInput] = useState<string>('');
  const [validating, setValidating] = useState<boolean>(false);
  const [confirming, setConfirming] = useState<boolean>(false);

  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>(staff.venueId);

  const [validation, setValidation] = useState<MemberPassValidationResult | null>(null);
  const [selectedDiscountLabel, setSelectedDiscountLabel] = useState<string>('');
  const [savingsZarInput, setSavingsZarInput] = useState<string>('150');

  const [resultMessage, setResultMessage] = useState<{
    success: boolean;
    text: string;
    ticket?: RedemptionTicket;
  } | null>(null);

  // Camera scanner state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Quick testing helper data
  const [pendingTickets, setPendingTickets] = useState<RedemptionTicket[]>([]);
  const [memberAccounts, setMemberAccounts] = useState<Profile[]>([]);

  const effectiveVenueId = allowVenueSwitch ? selectedVenueId || staff.venueId : staff.venueId;
  const effectiveVenue = venues.find((v) => v.id === effectiveVenueId);
  const displayVenueName = effectiveVenue?.name || staff.venueName;
  const displayVenueCode = effectiveVenue?.restaurant_code || staff.restaurantCode;

  useEffect(() => {
    setSelectedVenueId(staff.venueId);
  }, [staff.venueId]);

  const loadQuickTestData = async () => {
    try {
      const [tix, accs, vens] = await Promise.all([
        fetchTeamRedemptionTickets({ status: 'pending' }),
        fetchAllAccountsForTeam(),
        fetchVenues(),
      ]);
      setPendingTickets(tix);
      setMemberAccounts(accs.filter((a) => a.role === 'member'));
      setVenues(vens.filter((v) => v.is_active));
      if (allowVenueSwitch && !selectedVenueId && vens.length > 0) {
        setSelectedVenueId(vens[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadQuickTestData();
  }, [activeStaff.venueId]);

  const stopCamera = () => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const runValidation = async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) return;

    setValidating(true);
    setResultMessage(null);
    setValidation(null);

    try {
      const res = await validatePassOrTicketCode(trimmed, effectiveVenueId);
      setValidation(res);
      if (res.valid) {
        setSelectedDiscountLabel(res.eligible_discount_label || 'Member Club Privilege');
        setSavingsZarInput(String(res.suggested_savings_zar ?? 150));
      }
    } catch (err: any) {
      setValidation({
        valid: false,
        mode: 'member_pass',
        error: err.message || 'Validation failed. Please check internet connection.',
      });
    } finally {
      setValidating(false);
    }
  };

  const startCameraScanner = async () => {
    setCameraError(null);
    stopCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is not supported in this browser. Use Manual Code Entry instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }

      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.height = video.videoHeight;
          canvas.width = video.videoWidth;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const qrResult = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (qrResult && qrResult.data) {
              stopCamera();
              setCodeInput(qrResult.data);
              runValidation(qrResult.data);
              return;
            }
          }
        }
        animFrameRef.current = requestAnimationFrame(tick);
      };

      animFrameRef.current = requestAnimationFrame(tick);
    } catch (err: any) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access or switch to Manual Code Entry.'
          : 'Unable to access device camera. Switch to Manual Code Entry to type the pass code.'
      );
      stopCamera();
    }
  };

  useEffect(() => {
    if (terminalMode === 'camera') {
      startCameraScanner();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [terminalMode]);

  const handleManualValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    await runValidation(codeInput);
  };

  const handleConfirmRedemption = async () => {
    if (!validation || !validation.valid) return;
    setConfirming(true);
    setResultMessage(null);

    try {
      const res = await confirmStaffMemberRedemption({
        validation,
        staffId: staff.id,
        staffName: staff.name,
        venueId: effectiveVenueId,
        savingsZar: Number(savingsZarInput) || validation.suggested_savings_zar || 150,
        discountLabel: selectedDiscountLabel,
      });

      if (res.success && res.ticket) {
        setResultMessage({
          success: true,
          text: `Redemption confirmed for ${res.member_name || res.ticket.memberName}! R ${res.savings_zar ?? res.ticket.savings} saved at ${displayVenueName}.`,
          ticket: res.ticket,
        });
        setValidation(null);
        setCodeInput('');
        await loadQuickTestData();
        onTicketConfirmed();

        try {
          confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
        } catch {}
      } else {
        setResultMessage({
          success: false,
          text: res.error || 'Could not confirm redemption.',
        });
      }
    } catch (err: any) {
      setResultMessage({
        success: false,
        text: err.message || 'Redemption failed.',
      });
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Assigned Venue Header */}
      <div className="bg-[#111827] border border-[#374151] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-white">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center text-[#111827] shadow-lg shrink-0">
            <Utensils className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#F59E0B]">
              <span className="uppercase tracking-wider">
                {allowVenueSwitch ? 'Team Ops Scanner Terminal' : 'Assigned Restaurant Terminal'}
              </span>
              {displayVenueCode && (
                <>
                  <span className="text-[#9CA3AF]">·</span>
                  <span className="font-bold">{displayVenueCode}</span>
                </>
              )}
              {!allowVenueSwitch && (
                <>
                  <span className="text-[#9CA3AF]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#9CA3AF]">
                    <Lock className="w-3 h-3 text-[#F59E0B]" /> Locked to Venue
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl font-serif font-bold text-white mt-0.5">
              {displayVenueName}
            </h2>
            <p className="text-xs text-[#9CA3AF] font-mono mt-0.5">
              Operator: <strong className="text-white">{staff.name}</strong> ({staff.email})
            </p>
          </div>
        </div>

        {allowVenueSwitch && venues.length > 0 && (
          <div className="w-full sm:w-64">
            <label className="block text-[10px] uppercase font-mono text-[#475569] mb-1">
              Redeeming Venue
            </label>
            <select
              value={effectiveVenueId}
              onChange={(e) => {
                setSelectedVenueId(e.target.value);
                setValidation(null);
              }}
              className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#E5A93C]"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.restaurant_code})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Scan & Redeem Member Pass Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] shadow-sm border border-[#E2E8F0] rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
            <div>
              <h3 className="text-xl font-serif font-bold text-[#0F172A]">
                Scan / Enter Member QR Code
              </h3>
              <p className="text-xs text-[#475569]">
                Verify active tier (Free, Student, or Family), remaining monthly discounts, and log redemption.
              </p>
            </div>

            {/* 2 Mode Switcher: Camera QR Scanner | Manual Code Entry */}
            <div className="flex space-x-1.5 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] self-start shrink-0">
              <button
                type="button"
                onClick={() => setTerminalMode('camera')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase flex items-center space-x-1.5 whitespace-nowrap transition-all ${
                  terminalMode === 'camera'
                    ? 'bg-gradient-to-r from-[#E5A93C] to-[#D97724] text-[#0B0A09]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Camera QR</span>
              </button>
              <button
                type="button"
                onClick={() => setTerminalMode('manual')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase flex items-center space-x-1.5 whitespace-nowrap transition-all ${
                  terminalMode === 'manual'
                    ? 'bg-gradient-to-r from-[#E5A93C] to-[#D97724] text-[#0B0A09]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Manual Code</span>
              </button>
            </div>
          </div>

          {/* MODE 1: CAMERA QR SCANNER */}
          {terminalMode === 'camera' && (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-[#F8FAFC] border-2 border-[#E2E8F0] aspect-video max-h-[320px] flex items-center justify-center">
                <video
                  ref={videoRef}
                  className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                  muted
                  playsInline
                />
                <canvas ref={canvasRef} className="hidden" />

                {cameraActive && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 border-2 border-[#E5A93C] rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-center justify-center">
                      <QrCode className="w-8 h-8 text-[#C87D55]/60 animate-pulse" />
                    </div>
                  </div>
                )}

                {!cameraActive && !cameraError && (
                  <div className="p-6 text-center space-y-2">
                    <RefreshCw className="w-6 h-6 text-[#C87D55] animate-spin mx-auto" />
                    <p className="text-xs font-mono text-[#475569]">Initializing device camera...</p>
                  </div>
                )}

                {cameraError && (
                  <div className="p-6 text-center space-y-3 max-w-md">
                    <VideoOff className="w-8 h-8 text-amber-400 mx-auto" />
                    <p className="text-xs text-amber-200 font-mono">{cameraError}</p>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={startCameraScanner}
                        className="px-4 py-2 rounded-xl bg-[#E2E8F0] text-[#C87D55] text-xs font-bold uppercase"
                      >
                        Retry Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => setTerminalMode('manual')}
                        className="px-4 py-2 rounded-xl bg-[#E5A93C] text-[#0B0A09] text-xs font-bold uppercase"
                      >
                        Switch to Manual Entry
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODE 2: MANUAL CODE ENTRY */}
          {terminalMode === 'manual' && (
            <form onSubmit={handleManualValidate} className="space-y-4">
              <div>
                <label className="block text-xs uppercase font-mono text-[#475569] mb-2">
                  Member Pass Code or 6-Digit Ticket Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. SS-PASS-PROF01 or 849204"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  className="w-full bg-[#F8FAFC] border-2 border-[#E2E8F0] focus:border-[#E5A93C] rounded-xl px-5 py-4 text-lg sm:text-xl font-mono tracking-wider text-[#C87D55] text-center placeholder-[#B8AFA2]/30 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={validating || !codeInput.trim()}
                className={`w-full py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest shadow-lg transition-all flex items-center justify-center space-x-2 ${
                  validating || !codeInput.trim()
                    ? 'bg-[#E2E8F0] text-[#475569] cursor-not-allowed'
                    : 'bg-gradient-to-r from-[#E5A93C] to-[#D97724] hover:from-[#f5bc5a] hover:to-[#e08329] text-[#0B0A09]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{validating ? 'Validating Member Pass...' : 'Verify Tier & Check Quota'}</span>
              </button>
            </form>
          )}

          {/* VALIDATION RESULT CARD */}
          {validation && (
            <div
              className={`rounded-2xl border p-5 space-y-4 animate-fade-in ${
                validation.valid
                  ? 'bg-[#F8FAFC] border-[#E2E8F0]'
                  : 'bg-red-950/40 border-red-500/50'
              }`}
            >
              {!validation.valid ? (
                <div className="flex items-start space-x-3 text-red-200">
                  <AlertTriangle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm">Pass Validation Denied</p>
                    <p className="text-xs mt-1">{validation.error}</p>
                    {validation.member && (
                      <p className="text-[11px] font-mono text-[#475569] mt-2">
                        Member: {validation.member.full_name} · Tier:{' '}
                        {String(validation.member.tier).toUpperCase()} · {validation.remaining_redemptions}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-mono uppercase text-emerald-400">
                          Active Subscription Verified
                        </p>
                        <h4 className="text-lg font-serif font-bold text-[#0F172A]">
                          {validation.member?.full_name}
                        </h4>
                      </div>
                    </div>
                    <div className="text-left sm:text-right font-mono">
                      <span className="text-xs font-bold uppercase text-[#C87D55]">
                        {String(validation.member?.tier || 'free').toUpperCase()} PLAN
                      </span>
                      <p className="text-[11px] text-[#475569]">
                        {validation.remaining_redemptions}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                    <div className="bg-white border border-[#E2E8F0] shadow-sm border border-[#E2E8F0] rounded-xl p-3">
                      <p className="text-[10px] uppercase text-[#475569]">Remaining Monthly Discounts</p>
                      <p className="text-[#0F172A] font-bold mt-0.5">
                        {validation.remaining_redemptions}
                      </p>
                    </div>
                    <div className="bg-white border border-[#E2E8F0] shadow-sm border border-[#E2E8F0] rounded-xl p-3">
                      <p className="text-[10px] uppercase text-[#475569]">Tagged Restaurant</p>
                      <p className="text-[#C87D55] font-bold mt-0.5">
                        {displayVenueName} ({displayVenueCode || 'ACTIVE'})
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-mono text-[#475569]">
                      Eligible Discount / Special Applied
                    </label>
                    <input
                      type="text"
                      value={selectedDiscountLabel}
                      onChange={(e) => setSelectedDiscountLabel(e.target.value)}
                      className="w-full bg-white border border-[#E2E8F0] shadow-sm border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-xs text-[#0F172A] focus:outline-none focus:border-[#E5A93C]"
                    />

                    {validation.menu_specials && validation.menu_specials.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {validation.menu_specials.slice(0, 4).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedDiscountLabel(
                                `${m.item_name} — ${m.member_discount_label || 'Club Special'}`
                              );
                              setSavingsZarInput(String(Math.max(50, Math.round(m.price_zar * 0.25))));
                            }}
                            className="text-[10px] font-mono px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] shadow-sm hover:bg-[#E2E8F0] border border-[#E2E8F0] text-[#C87D55]"
                          >
                            {m.item_name} (R{m.price_zar})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <div>
                      <label className="block text-[10px] uppercase font-mono text-[#475569] mb-1">
                        Member Savings Recorded (ZAR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={savingsZarInput}
                        onChange={(e) => setSavingsZarInput(e.target.value)}
                        className="w-full bg-white border border-[#E2E8F0] shadow-sm border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-emerald-400 focus:outline-none focus:border-[#E5A93C]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmRedemption}
                      disabled={confirming}
                      className="py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-[#0B0A09] font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center space-x-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{confirming ? 'Logging Redemption...' : 'Confirm & Log Redemption'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Confirmation Feedback Banner */}
          {resultMessage && (
            <div
              className={`p-5 rounded-2xl border flex items-start space-x-3 animate-fade-in ${
                resultMessage.success
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                  : 'bg-red-950/40 border-red-500/50 text-red-200'
              }`}
            >
              {resultMessage.success ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-bold text-sm">
                  {resultMessage.success ? 'Redemption Logged in public.redemptions!' : 'Redemption Error'}
                </p>
                <p className="text-xs">{resultMessage.text}</p>

                {resultMessage.ticket && (
                  <div className="mt-3 pt-3 border-t border-emerald-500/30 grid grid-cols-2 gap-2 text-xs font-mono">
                    <div>
                      Member: <strong className="text-[#0F172A]">{resultMessage.ticket.memberName}</strong>
                    </div>
                    <div>
                      Tier:{' '}
                      <strong className="text-[#C87D55]">
                        {String(resultMessage.ticket.memberTier).toUpperCase()}
                      </strong>
                    </div>
                    <div>
                      Privilege: <strong className="text-[#0F172A]">{resultMessage.ticket.dealTitle}</strong>
                    </div>
                    <div>
                      Savings: <strong className="text-emerald-400">R {resultMessage.ticket.savings}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quick Lookup Helper */}
        <div className="bg-white border border-[#E2E8F0] shadow-sm border border-[#E2E8F0] rounded-2xl p-6 shadow-xl space-y-5">
          <div>
            <h4 className="text-sm font-serif font-bold text-[#0F172A]">Quick Lookup Helper</h4>
            <p className="text-[11px] text-[#475569]">
              Select any active member pass or pending code to test verification:
            </p>
          </div>

          <div className="space-y-2.5 max-h-[210px] overflow-y-auto pr-1">
            <p className="text-[10px] font-mono uppercase text-[#C87D55]">Active Member Passes</p>
            {memberAccounts.slice(0, 5).map((m) => {
              const pCode = getMemberPassCode(m);
              return (
                <div
                  key={m.id}
                  onClick={() => {
                    setTerminalMode('manual');
                    setCodeInput(pCode);
                    runValidation(pCode);
                  }}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#E2E8F0] p-3 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-serif font-bold text-[#0F172A] truncate">
                      {m.full_name}
                    </p>
                    <p className="text-[10px] font-mono text-[#475569] uppercase">{m.tier} Plan</p>
                  </div>
                  <div className="bg-[#E2E8F0] text-[#C87D55] px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold shrink-0">
                    {pCode}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1 pt-2 border-t border-[#E2E8F0]">
            <p className="text-[10px] font-mono uppercase text-[#C87D55]">Pending 6-Digit Tickets</p>
            {pendingTickets.map((pt) => (
              <div
                key={pt.id}
                onClick={() => {
                  setTerminalMode('manual');
                  setCodeInput(pt.code);
                  runValidation(pt.code);
                }}
                className="bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#E2E8F0] p-3 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-serif font-bold text-[#0F172A] truncate">
                    {pt.memberName}
                  </p>
                  <p className="text-[10px] text-[#475569] truncate">{pt.dealTitle}</p>
                </div>
                <div className="bg-[#E2E8F0] text-[#C87D55] px-2.5 py-1 rounded-lg text-xs font-mono font-bold shrink-0">
                  {pt.code}
                </div>
              </div>
            ))}

            {pendingTickets.length === 0 && (
              <p className="text-[11px] text-[#475569] py-2">
                No pending 6-digit tickets. Use an Active Member Pass above or scan a QR pass.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
