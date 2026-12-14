/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { RedemptionTicket, Deal, Member } from '../../types/club';
import { generateRedemptionCode } from '../../services/clubService';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { X, Clock, AlertTriangle, ShieldCheck, RefreshCw, Copy, Check } from 'lucide-react';

interface RedemptionModalProps {
  deal: Deal;
  member: Member;
  onClose: () => void;
  onTicketCreated: (ticket: RedemptionTicket) => void;
}

export const RedemptionModal: React.FC<RedemptionModalProps> = ({
  deal,
  member,
  onClose,
  onTicketCreated
}) => {
  const [ticketState, setTicketState] = useState<{ ticket: RedemptionTicket | null; error: string | null }>({ ticket: null, error: null });
  const [loading, setLoading] = useState<boolean>(true);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [copied, setCopied] = useState<boolean>(false);

  const ticket = ticketState.ticket;
  const error = ticketState.error;

  const generateCode = async () => {
    setLoading(true);
    try {
      const result = await generateRedemptionCode(deal.id);
      if (result.success && result.ticket) {
        setTicketState({ ticket: result.ticket, error: null });
        setTimeLeft(60);
        onTicketCreated(result.ticket);
        try {
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        } catch (e) {}
      } else {
        setTicketState({ ticket: null, error: result.error || 'Failed to generate code.' });
      }
    } catch (err: any) {
      setTicketState({ ticket: null, error: err.message || 'Failed to generate code.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateCode();
  }, [deal.id]);

  const handleGenerate = () => {
    generateCode();
  };

  useEffect(() => {
    if (!ticket) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [ticket?.id]);

  const copyCodeToClipboard = () => {
    if (!ticket) return;
    navigator.clipboard.writeText(ticket.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isExpired = timeLeft === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-[#171214] border-2 border-[#C8963E]/60 rounded-3xl shadow-2xl p-6 sm:p-8 text-[#F5F2EB] overflow-hidden">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#0E0E0E] border border-[#3B2B1B] flex items-center justify-center text-[#B8AFA2] hover:text-[#F5F2EB]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-center pb-6 border-b border-[#3B2B1B]">
          <span className="text-[10px] uppercase font-mono tracking-widest text-[#E0A94E] px-3 py-1 rounded-full bg-[#3B2B1B] border border-[#E0A94E]/30">
            Live 60-Second Redemption Pass
          </span>
          <h3 className="text-xl font-serif font-bold text-[#F5F2EB] mt-3">
            {deal.venueName}
          </h3>
          <p className="text-xs text-[#B8AFA2] font-semibold mt-1">
            {deal.title}
          </p>
        </div>

        {error ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-amber-300">{error}</p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-[#3B2B1B] hover:bg-[#3B2B1B]/80 text-[#F5F2EB] rounded-xl text-xs font-bold uppercase"
            >
              Close
            </button>
          </div>
        ) : ticket ? (
          <div className="py-6 space-y-6">
            
            {/* Countdown Bar & Timer */}
            <div className="bg-[#0E0E0E] border border-[#3B2B1B] rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-mono text-[#B8AFA2]">
                <Clock className={`w-4 h-4 ${isExpired ? 'text-red-400' : 'text-[#E0A94E] animate-pulse'}`} />
                <span>{isExpired ? 'Code Expired' : 'Expires in:'}</span>
              </div>
              <div className={`text-lg font-mono font-black ${isExpired ? 'text-red-400' : 'text-[#E0A94E]'}`}>
                00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
              </div>
            </div>

            {/* Shrinking Progress Bar */}
            <div className="w-full bg-[#0E0E0E] h-1.5 rounded-full overflow-hidden border border-[#3B2B1B]">
              <div
                className={`h-full transition-all duration-1000 ${isExpired ? 'bg-red-500' : 'bg-gradient-to-r from-[#E0A94E] to-[#D97724]'}`}
                style={{ width: `${(timeLeft / 60) * 100}%` }}
              />
            </div>

            {/* QR Code and 6-Digit Code Box */}
            <div className="bg-[#0E0E0E] border-2 border-[#3B2B1B] rounded-3xl p-6 flex flex-col items-center justify-center space-y-4 relative">
              
              {!isExpired ? (
                <>
                  <div className="bg-white p-3 rounded-2xl shadow-xl">
                    <QRCodeSVG
                      value={ticket.qrNonce}
                      size={160}
                      level="H"
                      includeMargin={false}
                    />
                  </div>

                  <div className="text-center">
                    <p className="text-[10px] uppercase font-mono text-[#B8AFA2]">Staff Validation Code</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-3xl font-mono font-black tracking-widest text-[#E0A94E]">
                        {ticket.code.slice(0, 3)} {ticket.code.slice(3)}
                      </span>
                      <button
                        onClick={copyCodeToClipboard}
                        className="p-2 rounded-xl bg-[#171214] border border-[#3B2B1B] text-[#B8AFA2] hover:text-[#F5F2EB]"
                        title="Copy code"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-7 h-7" />
                  </div>
                  <h4 className="text-lg font-serif font-bold text-[#F5F2EB]">Code Expired</h4>
                  <p className="text-xs text-[#B8AFA2]">60-second validity window elapsed to prevent screenshot sharing.</p>
                  <button
                    onClick={handleGenerate}
                    className="px-6 py-3 bg-gradient-to-r from-[#E0A94E] to-[#D97724] text-[#0E0E0E] font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg flex items-center space-x-2 mx-auto"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Generate Fresh Code</span>
                  </button>
                </div>
              )}

            </div>

            {/* Explanation Note */}
            <p className="text-[11px] text-center text-[#B8AFA2] leading-relaxed">
              Present this code or scan the QR at <strong className="text-[#F5F2EB]">{deal.venueName}</strong> floor host. Single-use only.
            </p>

          </div>
        ) : null}

        <div className="pt-4 border-t border-[#3B2B1B] flex justify-end">
          <button
            onClick={onClose}
            className="w-full py-3 bg-[#3B2B1B] hover:bg-[#3B2B1B]/80 text-[#F5F2EB] font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
          >
            Done / Close
          </button>
        </div>

      </div>
    </div>
  );
};
