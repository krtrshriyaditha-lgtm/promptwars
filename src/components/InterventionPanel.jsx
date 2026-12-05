import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  PhoneCall,
  KeyRound,
  MessageSquareQuote,
  Copy,
  Check,
  Sparkles,
  Volume2,
  VolumeX,
  Timer,
  Share2,
} from 'lucide-react';
import {
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from '../utils/speechHelper';

function highlightText(text, phrases) {
  if (!text || !phrases || phrases.length === 0) return text;
  const escaped = phrases
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const isMatch = phrases.some((p) => p.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <mark
          key={idx}
          className="rounded bg-rose-200/80 px-1 py-0.5 font-semibold text-rose-950"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function InterventionPanel({
  analysis,
  transcript,
  audioReport,
  geminiResult,
  geminiLoading,
  geminiError,
  contacts,
  selectedContactId,
  onSelectContact,
  seniorMode,
}) {
  const [copied1930, setCopied1930] = useState(false);
  const [copiedAlert, setCopiedAlert] = useState(false);
  const [isSpeakingGuide, setIsSpeakingGuide] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(60);
  const [cooldownActive, setCooldownActive] = useState(false);

  const selectedContact =
    contacts.find((c) => c.id === selectedContactId) || contacts[0] || null;

  const isHigh = analysis.riskLevel === 'high';
  const isMedium = analysis.riskLevel === 'medium';
  const isEmpty = !transcript.trim() && !audioReport;

  // Start/reset 60-second cool-down timer whenever a medium/high risk verdict appears
  useEffect(() => {
    if (isHigh || isMedium) {
      setCooldownLeft(60);
      setCooldownActive(true);
    } else {
      setCooldownActive(false);
    }
  }, [isHigh, isMedium, transcript]);

  useEffect(() => {
    if (!cooldownActive || cooldownLeft <= 0) return;
    const timer = setInterval(() => {
      setCooldownLeft((prev) => {
        if (prev <= 1) {
          setCooldownActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownActive, cooldownLeft]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const handleToggleGuideSpeech = () => {
    if (isSpeakingGuide) {
      stopSpeaking();
      setIsSpeakingGuide(false);
      return;
    }
    const safeWordText = selectedContact
      ? `Ask them for your family safe-word: ${selectedContact.safeWord}.`
      : 'Ask a personal question only your real family member knows.';
    const script = `${analysis.headline}. Stop and take one breath. Do not open any payment app right now. Hang up or put them on hold. ${safeWordText} You can say: ${analysis.whatToSay}`;
    setIsSpeakingGuide(true);
    speakText(script, {
      rate: 0.92,
      pitch: 1.0,
      onEnd: () => setIsSpeakingGuide(false),
      onError: () => setIsSpeakingGuide(false),
    });
  };

  const familyAlertMessage = `KinShield Scam Alert: I just received a suspicious emergency call${
    selectedContact ? ` claiming to be ${selectedContact.name}` : ''
  }. KinShield flagged it (Risk Score: ${analysis.riskScore}/100). I am not sending any money—calling you directly to verify.`;

  const whatsappAlertUrl = `https://wa.me/?text=${encodeURIComponent(familyAlertMessage)}`;

  const copyFamilyAlert = () => {
    navigator.clipboard?.writeText(familyAlertMessage);
    setCopiedAlert(true);
    setTimeout(() => setCopiedAlert(false), 2000);
  };

  const copyHelpline = () => {
    navigator.clipboard?.writeText('1930');
    setCopied1930(true);
    setTimeout(() => setCopied1930(false), 2000);
  };

  if (isEmpty) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              How KinShield Protects You in the Moment
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              AI voice clones can sound <strong>exactly</strong> like your son,
              daughter, or relative. They work by making you panic so you send
              money before checking.
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-800">
                  1
                </span>
                <span>
                  Put the call on speaker & tap{' '}
                  <strong>Listen to Call Live</strong>, or paste what they said.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-800">
                  2
                </span>
                <span>
                  KinShield spots hidden pressure hooks (urgency, secrecy, UPI
                  bypass, voice excuses).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-800">
                  3
                </span>
                <span>
                  Use your <strong>Family Safe-Word</strong>—something an AI
                  voice clone can never guess.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const bannerStyles = isHigh
    ? 'border-rose-300 bg-rose-50 text-rose-950'
    : isMedium
      ? 'border-amber-300 bg-amber-50 text-amber-950'
      : 'border-emerald-300 bg-emerald-50 text-emerald-950';

  const badgeStyles = isHigh
    ? 'bg-rose-600 text-white'
    : isMedium
      ? 'bg-amber-500 text-slate-950'
      : 'bg-emerald-600 text-white';

  return (
    <div className="space-y-4">
      {/* Calm Verdict & Score Banner */}
      <div className={`rounded-2xl border-2 p-5 shadow-sm ${bannerStyles}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {isHigh ? (
              <ShieldAlert className="h-8 w-8 shrink-0 text-rose-600" />
            ) : isMedium ? (
              <AlertTriangle className="h-8 w-8 shrink-0 text-amber-600" />
            ) : (
              <ShieldCheck className="h-8 w-8 shrink-0 text-emerald-600" />
            )}
            <div>
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${badgeStyles}`}
              >
                Risk Score: {analysis.riskScore}/100
              </span>
              <h2
                className={`mt-1 font-extrabold tracking-tight ${
                  seniorMode ? 'text-2xl' : 'text-xl'
                }`}
              >
                {analysis.headline}
              </h2>
            </div>
          </div>

          {isSpeechSynthesisSupported() && (
            <button
              type="button"
              onClick={handleToggleGuideSpeech}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${
                isSpeakingGuide
                  ? 'bg-slate-900 text-amber-300'
                  : 'bg-white text-slate-900 hover:bg-slate-100'
              }`}
            >
              {isSpeakingGuide ? (
                <>
                  <VolumeX className="h-4 w-4" />
                  Stop Voice Guide
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-sky-700" />
                  Speak Instructions to Me
                </>
              )}
            </button>
          )}
        </div>

        {/* 60-Second Cool-Down Lock Timer */}
        {(isHigh || isMedium) && (
          <div
            className={`mt-4 rounded-xl border p-3.5 ${
              cooldownLeft > 0
                ? 'border-amber-300 bg-amber-100/80 text-amber-950'
                : 'border-emerald-300 bg-emerald-100/80 text-emerald-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Timer className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider">
                    {cooldownLeft > 0
                      ? '60-Second Panic Cool-Down Active'
                      : 'Cool-Down Complete — You Are in Control'}
                  </p>
                  <p className="text-xs font-medium">
                    {cooldownLeft > 0
                      ? 'Do NOT open GPay, PhonePe, Paytm, or any UPI app until this timer hits zero.'
                      : 'Take a breath and call your family member on their saved number.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-white/90 px-3 py-1 font-mono text-base font-extrabold text-slate-900">
                  00:{String(cooldownLeft).padStart(2, '0')}
                </span>
                {cooldownLeft === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCooldownLeft(60);
                      setCooldownActive(true);
                    }}
                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white"
                  >
                    Restart
                  </button>
                )}
              </div>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
              <div
                className={`h-full transition-all duration-1000 ${
                  cooldownLeft > 0 ? 'bg-amber-600' : 'bg-emerald-600'
                }`}
                style={{ width: `${((60 - cooldownLeft) / 60) * 100}%` }}
              />
            </div>
          </div>
        )}

        <p
          className={`mt-3 leading-relaxed ${
            seniorMode ? 'text-lg font-medium' : 'text-sm font-medium'
          }`}
        >
          {analysis.summary}
        </p>

        {/* High / Medium Risk Calm 3-Step Intervention */}
        {(isHigh || isMedium) && (
          <div className="mt-4 rounded-xl border border-white/70 bg-white/90 p-4 text-slate-900 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Do This Right Now — Before Sending Any Money
            </p>
            <div className="mt-3 space-y-3">
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">
                  1
                </span>
                <div>
                  <p className="font-bold text-slate-900">
                    Stop &amp; Hang Up (or Put Them on Hold)
                  </p>
                  <p className="text-sm text-slate-600">
                    A real emergency will still be there in 60 seconds. Do not
                    let them keep you on the line.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">
                  2
                </span>
                <div className="w-full">
                  <p className="font-bold text-slate-900">
                    Verify Using Your Family Safe-Word
                  </p>
                  {selectedContact ? (
                    <div className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
                          <KeyRound className="h-4 w-4 text-indigo-700" />
                          <span>
                            Checking: {selectedContact.name} (
                            {selectedContact.relation})
                          </span>
                        </div>
                        {contacts.length > 1 && (
                          <select
                            aria-label="Select family member to verify"
                            value={selectedContact.id}
                            onChange={(e) => onSelectContact(e.target.value)}
                            className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-xs font-medium text-indigo-900"
                          >
                            {contacts.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} ({c.relation})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-indigo-900">
                        Ask them:{' '}
                        <strong className="rounded bg-white px-1.5 py-0.5 text-indigo-950">
                          &ldquo;What is our safe-word?&rdquo;
                        </strong>{' '}
                        (Expected:{' '}
                        <span className="font-bold text-indigo-700">
                          {selectedContact.safeWord}
                        </span>
                        )
                      </p>
                      {selectedContact.backupQuestion && (
                        <p className="mt-1 text-xs text-indigo-800">
                          Backup question: {selectedContact.backupQuestion}
                        </p>
                      )}
                      {selectedContact.voiceSample?.dataUrl && (
                        <div className="mt-2.5 rounded-lg border border-indigo-200 bg-white/80 p-2.5">
                          <p className="text-xs font-bold text-indigo-950">
                            Compare with {selectedContact.name}&apos;s Real Voice:
                          </p>
                          <audio
                            controls
                            src={selectedContact.voiceSample.dataUrl}
                            className="mt-1.5 h-8 w-full"
                          />
                          {audioReport &&
                            selectedContact.voiceSample.loudnessVariation != null && (
                              <p className="mt-1 text-[11px] font-medium text-indigo-900">
                                Real baseline variance:{' '}
                                <strong>
                                  {selectedContact.voiceSample.loudnessVariation}
                                </strong>{' '}
                                vs. suspicious clip:{' '}
                                <strong>{audioReport.loudnessVariation}</strong>
                              </p>
                            )}
                        </div>
                      )}
                      {selectedContact.phone && (
                        <a
                          href={`tel:${selectedContact.phone.replace(/\s+/g, '')}`}
                          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-800"
                        >
                          <PhoneCall className="h-4 w-4" />
                          Call {selectedContact.name} Directly (
                          {selectedContact.phone})
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600">
                      Ask a personal question only your real family member knows
                      (e.g., a childhood pet or family nickname).
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">
                  3
                </span>
                <div>
                  <p className="font-bold text-slate-900">
                    Exact Words You Can Say Right Now
                  </p>
                  <div className="mt-1.5 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-800">
                    <MessageSquareQuote className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                    <span>{analysis.whatToSay}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 1-Tap Break the Isolation: Alert Family on WhatsApp */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <span className="text-xs font-semibold text-slate-600">
                Scammers say &ldquo;don&apos;t tell anyone.&rdquo; Break the
                isolation:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsappAlertUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Alert Family on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={copyFamilyAlert}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copiedAlert ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Alert
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Optional Gemini AI Deep Insight */}
      {(geminiLoading || geminiResult || geminiError) && (
        <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-4 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-violet-900">
            <Sparkles className="h-4 w-4 text-violet-700" />
            <span>Gemini AI Deep Context Check</span>
          </div>
          {geminiLoading && (
            <p className="mt-2 text-sm text-violet-800">
              Analyzing subtle manipulation cues with Gemini...
            </p>
          )}
          {geminiError && (
            <p className="mt-2 text-xs text-rose-700">
              Could not reach Gemini ({geminiError}). Local KinShield protection
              is still active above.
            </p>
          )}
          {geminiResult && (
            <div className="mt-2 space-y-2 text-sm text-violet-950">
              <p className="font-semibold">{geminiResult.aiVerdict}</p>
              {Array.isArray(geminiResult.tactics) &&
                geminiResult.tactics.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5 text-xs text-violet-900">
                    {geminiResult.tactics.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                )}
              {geminiResult.verificationQuestion && (
                <p className="rounded-lg bg-white/80 p-2 text-xs font-medium text-violet-900">
                  <strong>Suggested Check:</strong>{' '}
                  {geminiResult.verificationQuestion}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Audio Telemetry Card (when audio uploaded) */}
      {audioReport && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Volume2 className="h-5 w-5 text-sky-700" />
              <span>Voice Clip Acoustic Check: {audioReport.fileName}</span>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {audioReport.durationSeconds}s
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-700">{audioReport.verdict}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-slate-50 p-2">
              <div className="text-slate-500">Silence Ratio</div>
              <div className="font-bold text-slate-900">
                {audioReport.silencePercent}%
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <div className="text-slate-500">Loudness Variance</div>
              <div className="font-bold text-slate-900">
                {audioReport.loudnessVariation}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <div className="text-slate-500">Anomaly Score</div>
              <div className="font-bold text-slate-900">
                {audioReport.anomalyScore}/100
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Highlighted Transcript & Spotted Tactics */}
      {analysis.signals.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Why KinShield Flagged This ({analysis.signals.length}{' '}
            {analysis.signals.length === 1 ? 'Hook' : 'Hooks'} Found)
          </h3>

          {transcript.trim() && (
            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {highlightText(transcript, analysis.matchedPhrases)}
            </div>
          )}

          <div className="mt-4 space-y-3">
            {analysis.signals.map((sig) => (
              <div
                key={sig.id}
                className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {sig.category}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase ${
                      sig.severity === 'high'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {sig.severity} risk
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{sig.whyItMatters}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {sig.matchedPhrases.map((phrase, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700"
                    >
                      &ldquo;{phrase}&rdquo;
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* India Cybercrime Helpline Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-900 px-5 py-4 text-white">
        <div>
          <p className="text-sm font-bold">
            Already sent money or shared an OTP?
          </p>
          <p className="text-xs text-slate-300">
            Call India&apos;s National Cybercrime Helpline immediately to freeze
            the transfer.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyHelpline}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
          >
            {copied1930 ? (
              <>
                <Check className="h-4 w-4" />
                Copied 1930
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Helpline: 1930
              </>
            )}
          </button>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            cybercrime.gov.in
          </a>
        </div>
      </div>
    </div>
  );
}
