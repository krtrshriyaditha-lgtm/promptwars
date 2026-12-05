/**
 * KinShield Stage 02 ("The Hook") Manipulation & Voice-Clone Scam Analyzer.
 * Works 100% locally with zero API keys required, with optional Gemini enhancement.
 */

const SIGNAL_RULES = [
  {
    id: 'urgency',
    category: 'Urgency & Panic Pressure',
    severity: 'high',
    weight: 26,
    whyItMatters:
      'Scammers create a fake countdown so you act before thinking or calling someone else to check.',
    patterns: [
      /\bright now\b/gi,
      /\bimmediately\b/gi,
      /\bwithin \d+ (min|minute|minutes|sec|seconds|hour)\b/gi,
      /\bdon'?t hang up\b/gi,
      /\bdo not hang up\b/gi,
      /\bstay on the (line|call|phone)\b/gi,
      /\bhurry\b/gi,
      /\bno time\b/gi,
      /\btoo late\b/gi,
      /\bemergency\b/gi,
      /\burgent(ly)?\b/gi,
      /\bquick(ly)?\b/gi,
      /\bplease fast\b/gi,
      /\bjaldi\b/gi,
    ],
  },
  {
    id: 'secrecy',
    category: 'Secrecy & Isolation',
    severity: 'high',
    weight: 28,
    whyItMatters:
      'Real family emergencies welcome help. Scammers tell you to keep it secret so nobody can warn you.',
    patterns: [
      /\bdon'?t tell\b/gi,
      /\bdo not tell\b/gi,
      /\bkeep (this|it) (a )?secret\b/gi,
      /\bbetween us\b/gi,
      /\bdon'?t call (mom|dad|anyone|home|police|them)\b/gi,
      /\bdo not call (anyone|them)\b/gi,
      /\bnobody (can|should) know\b/gi,
      /\bdon'?t inform\b/gi,
      /\bconfidential\b/gi,
      /\bkisi ko mat\b/gi,
    ],
  },
  {
    id: 'payment',
    category: 'Unverified Payment / Bypass Request',
    severity: 'high',
    weight: 30,
    whyItMatters:
      'Asking for instant UPI, a friend’s account, or an OTP during a panic call is the #1 sign of fraud.',
    patterns: [
      /\bupi\b/gi,
      /\bgpay\b/gi,
      /\bgoogle pay\b/gi,
      /\bphonepe\b/gi,
      /\bpaytm\b/gi,
      /\bsend money\b/gi,
      /\btransfer\b/gi,
      /\bqr code\b/gi,
      /\botp\b/gi,
      /\bfriend'?s (number|account|upi)\b/gi,
      /\bnew (number|account)\b/gi,
      /\bbail\b/gi,
      /\bfine\b/gi,
      /\bdeposit\b/gi,
      /\b(?:rs\.?|inr|₹)\s?\d[\d,]*/gi,
      /\b\d[\d,]*\s?(?:rupees|rs|inr|lakhs?)\b/gi,
    ],
  },
  {
    id: 'crisis',
    category: 'High-Stress Emergency Bait',
    severity: 'medium',
    weight: 20,
    whyItMatters:
      'AI voice-clone scams almost always use a shocking crisis—like an accident, arrest, or hospital—to trigger fear.',
    patterns: [
      /\baccident\b/gi,
      /\bhospital\b/gi,
      /\bicu\b/gi,
      /\barrested\b/gi,
      /\bpolice station\b/gi,
      /\bcbi\b/gi,
      /\bncb\b/gi,
      /\bkidnap(ped)?\b/gi,
      /\bcustoms\b/gi,
      /\bparcel\b/gi,
      /\bdrugs\b/gi,
      /\bwarrant\b/gi,
      /\bbleeding\b/gi,
      /\bcrash(ed)?\b/gi,
    ],
  },
  {
    id: 'clone_excuse',
    category: 'Voice-Clone & Identity Excuses',
    severity: 'medium',
    weight: 22,
    whyItMatters:
      'Callers using cloned voices often blame a "bad signal", "broken phone", or "sore throat" to explain why they sound off or avoid video.',
    patterns: [
      /\bbattery (is )?(dying|low)\b/gi,
      /\bbad (signal|network|connection)\b/gi,
      /\bphone (is )?(broken|lost|stolen|damaged)\b/gi,
      /\bcalling from (a )?(friend|stranger|hospital|police)\b/gi,
      /\bcan'?t (video|do video)\b/gi,
      /\bcamera (is )?broken\b/gi,
      /\bvoice (sounds|is) (weird|different|hoarse)\b/gi,
      /\bthroat\b/gi,
    ],
  },
];

function collectMatches(text, patterns) {
  const found = new Set();
  for (const regex of patterns) {
    const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
    const re = new RegExp(regex.source, flags);
    let match;
    while ((match = re.exec(text)) !== null) {
      if (match[0]) {
        found.add(match[0].trim());
      }
      if (match.index === re.lastIndex) {
        re.lastIndex += 1;
      }
    }
  }
  return Array.from(found);
}

export function analyzeTranscript(rawText, audioReport = null, callerStatus = null) {
  const text = (rawText || '').trim();
  const signals = [];
  let totalScore = 0;
  const allMatchedPhrases = [];

  if (callerStatus?.isStranger) {
    totalScore += 25;
    signals.push({
      id: 'stranger_number',
      category: 'Unknown / Stranger Number',
      severity: 'high',
      matchedPhrases: [callerStatus.callerNumber || 'Unlisted number'],
      whyItMatters:
        'This number is NOT in your saved contacts. Voice-clone scammers use unknown numbers and claim their phone is broken.',
    });
  }

  if (text.length > 0) {
    for (const rule of SIGNAL_RULES) {
      const matches = collectMatches(text, rule.patterns);
      if (matches.length > 0) {
        // Diminishing returns for multiple matches within the same category
        const categoryScore = Math.min(
          rule.weight + (matches.length - 1) * 5,
          rule.weight + 12
        );
        totalScore += categoryScore;
        allMatchedPhrases.push(...matches);
        signals.push({
          id: rule.id,
          category: rule.category,
          severity: rule.severity,
          matchedPhrases: matches,
          whyItMatters: rule.whyItMatters,
        });
      }
    }
  }

  // Factor in acoustic anomalies if an audio file was analyzed
  if (audioReport && audioReport.anomalyScore > 0) {
    totalScore += Math.round(audioReport.anomalyScore * 0.35);
    if (audioReport.flags.length > 0) {
      signals.push({
        id: 'audio_anomaly',
        category: 'Audio & Speech Cadence Signals',
        severity: audioReport.anomalyScore >= 45 ? 'high' : 'medium',
        matchedPhrases: audioReport.flags,
        whyItMatters:
          'Synthetic or spliced voice clips often have unnaturally flat volume or abrupt dead-air pauses.',
      });
    }
  }

  const riskScore = Math.min(100, Math.max(0, totalScore));

  let riskLevel = 'low';
  let headline = 'Low Risk: No Panic or Scam Hooks Detected';
  let summary =
    'This message does not show common emergency-scam pressure tactics. Still verify if anything feels unusual.';

  if (riskScore >= 55) {
    riskLevel = 'high';
    headline = 'STOP & VERIFY: High-Risk Panic Scam Pattern';
    summary =
      'Multiple psychological hooks detected (urgency, secrecy, or instant payment). Do NOT send money before calling your family member directly.';
  } else if (riskScore >= 25) {
    riskLevel = 'medium';
    headline = 'Caution: Pressure or Emergency Signals Found';
    summary =
      'This has some warning signs of an impersonation scam. Slow down and ask your family safe-word before acting.';
  } else if (text.length === 0 && !audioReport && !callerStatus?.isStranger) {
    headline = 'Ready to Check a Call or Message';
    summary =
      'Listen live, upload a voice note, or paste what the caller said to spot manipulation hooks.';
  }

  return {
    riskScore,
    riskLevel,
    headline,
    summary,
    signals,
    matchedPhrases: Array.from(new Set(allMatchedPhrases)),
    whatToSay:
      riskLevel === 'high'
        ? '"I hear you, and I want to help—but I am hanging up right now and calling you back on your saved number."'
        : riskLevel === 'medium'
          ? '"Before I do anything, tell me our family safe-word so I know it is really you."'
          : '"Let’s catch up properly—call me on video when you have a moment."',
  };
}

/**
 * Optional Gemini 2.5 Flash deep analysis when the user supplies an API key.
 */
export async function analyzeWithGemini(transcript, apiKey) {
  if (!apiKey || !transcript?.trim()) return null;

  const prompt = `You are KinShield, an anti-scam protector for elderly parents and non-tech-savvy users in India.
Analyze this call transcript or voice-note text for Stage 02 ("The Hook") AI voice-clone / family emergency scam tactics (false urgency, secrecy, isolation, UPI/payment bypass, fake arrest/accident, excuses for sounding different).

Transcript:
"""
${transcript.trim()}
"""

Respond ONLY with valid JSON matching this schema:
{
  "aiRiskLevel": "high" | "medium" | "low",
  "aiVerdict": "One calm, clear sentence for a panicked parent",
  "tactics": ["Short bullet 1", "Short bullet 2"],
  "verificationQuestion": "One specific question to expose an AI voice clone or impostor"
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API returned ${response.status}`);
  }

  const data = await response.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) return null;
  return JSON.parse(raw);
}
