import React from 'react';
import { PhoneCall, PhoneOff, Shield, UserCheck } from 'lucide-react';

export default function IncomingCallModal({
  isOpen,
  scenario,
  onAnswerWithShield,
  onDeclineAndVerify,
}) {
  if (!isOpen || !scenario) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-4 text-white backdrop-blur-sm">
      <div className="flex w-full max-w-sm flex-col items-center justify-between rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-7 text-center shadow-2xl">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Shield className="h-3.5 w-3.5" />
            Simulated Incoming Call
          </span>
          <p className="pt-4 text-xs font-semibold uppercase tracking-widest text-slate-400">
            Unknown Number • +91 98XXX 44120
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            {scenario.callerClaim || 'Claiming to be: Family Member'}
          </h2>
          <p className="text-sm text-amber-200/90">
            KinShield noticed this number is NOT in your saved family contacts.
          </p>
        </div>

        {/* Pulsing Avatar */}
        <div className="my-10 flex h-28 w-28 items-center justify-center rounded-full border-4 border-amber-400/40 bg-slate-800 animate-gentle-pulse">
          <UserCheck className="h-12 w-12 text-amber-300" />
        </div>

        {/* Call Actions */}
        <div className="grid w-full grid-cols-2 gap-4">
          <button
            type="button"
            onClick={onDeclineAndVerify}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 py-4 font-bold text-white shadow-lg transition hover:bg-rose-700"
          >
            <PhoneOff className="h-6 w-6" />
            <span className="text-xs">Decline Safely</span>
          </button>

          <button
            type="button"
            onClick={onAnswerWithShield}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-4 font-bold text-white shadow-lg transition hover:bg-emerald-700"
          >
            <PhoneCall className="h-6 w-6" />
            <span className="text-xs">Answer w/ Shield</span>
          </button>
        </div>

        <p className="mt-4 text-[11px] text-slate-400">
          Tap &ldquo;Answer w/ Shield&rdquo; to hear the simulated voice-clone
          call and watch KinShield block Stage 02 in real time.
        </p>
      </div>
    </div>
  );
}
