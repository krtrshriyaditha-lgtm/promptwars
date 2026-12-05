import React, { useState, useRef } from 'react';
import {
  MessageSquareWarning,
  Upload,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import { analyzeTranscript } from '../utils/scamAnalyzer';
import { analyzeAudioFile } from '../utils/audioAnalyzer';
import { findMatchingContact } from '../utils/contactHelper';

export default function StageOneTriage({
  contacts,
  seniorMode,
  onEscalateToStageTwo,
}) {
  const [messageText, setMessageText] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [unknownNumber, setUnknownNumber] = useState(true);
  const [avoidsVideo, setAvoidsVideo] = useState(false);
  const [audioReport, setAudioReport] = useState(null);
  const [audioError, setAudioError] = useState('');
  const fileInputRef = useRef(null);

  const matchedContact = findMatchingContact(senderNumber, contacts);
  const hasNumber = senderNumber.replace(/\D/g, '').length >= 6;
  const isStrangerNumber = hasNumber && !matchedContact;

  const baseAnalysis = analyzeTranscript(messageText, audioReport, {
    isStranger: isStrangerNumber || unknownNumber,
    callerNumber: senderNumber || 'Unknown number',
    matchedContact,
  });
  const approachBonus = avoidsVideo ? 22 : 0;
  const combinedScore = Math.min(
    100,
    baseAnalysis.riskScore + (messageText.trim() || audioReport || isStrangerNumber ? approachBonus : 0)
  );

  const approachLevel =
    combinedScore >= 55 ? 'high' : combinedScore >= 25 ? 'medium' : 'low';

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioError('');
    try {
      const report = await analyzeAudioFile(file);
      setAudioReport(report);
    } catch (err) {
      setAudioError(err.message || 'Could not decode this audio clip.');
    }
  };

  const firstContact = contacts[0] || null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-900 dark:bg-sky-900/50 dark:text-sky-200">
          Stage 01: The Approach
        </span>
        <h2
          className={`mt-2 font-extrabold tracking-tight text-slate-900 dark:text-white ${
            seniorMode ? 'text-2xl' : 'text-xl'
          }`}
        >
          Just got a suspicious WhatsApp message, voice note, or unknown call?
        </h2>
        <p
          className={`mt-1 text-slate-600 dark:text-slate-300 ${
            seniorMode ? 'text-base' : 'text-sm'
          }`}
        >
          Check it here <strong>before</strong> you call them back or reply.
        </p>

        {/* Quick Caller Number Check against Contacts */}
        <div className="mt-4">
          <label
            htmlFor="stage1-number"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500"
          >
            Sender / Caller Number (Stranger Check)
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <input
              id="stage1-number"
              type="tel"
              value={senderNumber}
              onChange={(e) => {
                setSenderNumber(e.target.value);
                if (e.target.value.replace(/\D/g, '').length >= 6) {
                  setUnknownNumber(!findMatchingContact(e.target.value, contacts));
                }
              }}
              placeholder="Paste number e.g. +91 98000 44120"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {hasNumber && (
              <span
                className={`rounded-xl px-3 py-2 text-xs font-extrabold ${
                  isStrangerNumber
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {isStrangerNumber
                  ? 'STRANGER (Not in Contacts)'
                  : `Saved: ${matchedContact.name}`}
              </span>
            )}
          </div>
        </div>

        {/* Quick 2-tap Approach Context */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setUnknownNumber((v) => !v)}
            className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs font-bold transition ${
              unknownNumber
                ? 'border-amber-400 bg-amber-50 text-amber-950'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <span>Sent from a new / unknown number?</span>
            <span className="rounded-md bg-white px-2 py-0.5 shadow-xs">
              {unknownNumber ? 'YES' : 'NO'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAvoidsVideo((v) => !v)}
            className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs font-bold transition ${
              avoidsVideo
                ? 'border-amber-400 bg-amber-50 text-amber-950'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <span>Says &ldquo;phone broken&rdquo; or avoids video?</span>
            <span className="rounded-md bg-white px-2 py-0.5 shadow-xs">
              {avoidsVideo ? 'YES' : 'NO'}
            </span>
          </button>
        </div>

        {/* Message / Voice Note Input */}
        <div className="mt-4 space-y-3">
          <textarea
            rows={4}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Paste the WhatsApp/SMS message here (e.g., 'Hi Mom, my phone broke, messaging from a friend's number, need ₹20,000 urgently...')"
            className={`w-full rounded-xl border border-slate-300 bg-white p-3.5 text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white ${
              seniorMode ? 'text-base' : 'text-sm'
            }`}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-sky-700" />
              Check WhatsApp Voice Note
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleAudioUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() =>
                setMessageText(
                  "Hi Mom, my phone fell and broke so I'm messaging from a friend's number. Can't do video call right now. I need ₹22,000 urgently for hospital bill, please send to this new UPI ID and don't tell Dad."
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              <HelpCircle className="h-4 w-4" />
              Try Sample Approach Message
            </button>
          </div>

          {audioError && (
            <p className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-900">
              {audioError}
            </p>
          )}
        </div>
      </div>

      {/* Stage 01 Result Card */}
      {(messageText.trim() || audioReport) && (
        <div
          className={`rounded-2xl border-2 p-5 shadow-sm ${
            approachLevel === 'high'
              ? 'border-rose-300 bg-rose-50 text-rose-950'
              : approachLevel === 'medium'
                ? 'border-amber-300 bg-amber-50 text-amber-950'
                : 'border-emerald-300 bg-emerald-50 text-emerald-950'
          }`}
        >
          <div className="flex items-start gap-3">
            {approachLevel === 'high' ? (
              <ShieldAlert className="h-7 w-7 shrink-0 text-rose-600" />
            ) : approachLevel === 'medium' ? (
              <AlertTriangle className="h-7 w-7 shrink-0 text-amber-600" />
            ) : (
              <ShieldCheck className="h-7 w-7 shrink-0 text-emerald-600" />
            )}
            <div>
              <span className="inline-block rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-extrabold uppercase">
                Stage 01 Approach Risk: {combinedScore}/100
              </span>
              <h3 className="mt-1 text-lg font-extrabold">
                {approachLevel === 'high'
                  ? 'Likely Impersonation Approach — Do NOT Reply'
                  : approachLevel === 'medium'
                    ? 'Suspicious Approach — Verify Before Replying'
                    : 'Looks Low Risk — Still Confirm on Saved Number'}
              </h3>
              <p className="mt-1 text-sm">
                {approachLevel === 'high'
                  ? 'Scammers start with a "broken phone / new number" story to bypass your saved contact list.'
                  : 'Never trust a new number claiming to be family without calling their original saved number.'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {firstContact?.phone && (
                  <a
                    href={`tel:${firstContact.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <PhoneCall className="h-4 w-4 text-amber-400" />
                    Call Real {firstContact.name} ({firstContact.phone})
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onEscalateToStageTwo(messageText)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
                >
                  <MessageSquareWarning className="h-4 w-4 text-rose-600" />
                  Already on a Call? Open Stage 02 Shield
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
