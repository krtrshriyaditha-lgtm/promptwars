import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Shield,
  Mic,
  MicOff,
  Upload,
  KeyRound,
  Settings,
  RotateCcw,
  Type,
  Sparkles,
  Play,
  Square,
  PhoneIncoming,
  MessageSquareWarning,
  Download,
  UserX,
  UserCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { analyzeTranscript, analyzeWithGemini } from './utils/scamAnalyzer';
import { analyzeAudioFile } from './utils/audioAnalyzer';
import { findMatchingContact, normalizePhone } from './utils/contactHelper';
import { loadEncryptedVault, saveEncryptedVault } from './utils/vaultCrypto';
import {
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from './utils/speechHelper';
import { SCAM_SCENARIOS, DEFAULT_TRUSTED_CONTACTS } from './data/scenarios';
import InterventionPanel from './components/InterventionPanel';
import SafeWordVault from './components/SafeWordVault';
import SettingsModal from './components/SettingsModal';
import StageOneTriage from './components/StageOneTriage';
import IncomingCallModal from './components/IncomingCallModal';

const STORAGE_CONTACTS_KEY = 'kinshield_contacts_v1';
const STORAGE_API_KEY = 'kinshield_gemini_key';
const STORAGE_SENIOR_KEY = 'kinshield_senior_mode';
const STORAGE_THEME_KEY = 'kinshield_dark_mode';

export default function App() {
  // 'stage1' | 'stage2' | 'vault'
  const [activeTab, setActiveTab] = useState('stage2');
  const [callerNumber, setCallerNumber] = useState('');
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [audioReport, setAudioReport] = useState(null);
  const [audioError, setAudioError] = useState('');

  const [contacts, setContacts] = useState(DEFAULT_TRUSTED_CONTACTS);
  const [vaultHydrated, setVaultHydrated] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState(
    DEFAULT_TRUSTED_CONTACTS[0]?.id || ''
  );

  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(STORAGE_API_KEY) || ''
  );
  const [seniorMode, setSeniorMode] = useState(
    () => localStorage.getItem(STORAGE_SENIOR_KEY) === 'true'
  );
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem(STORAGE_THEME_KEY) === 'true'
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [geminiResult, setGeminiResult] = useState(null);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiError, setGeminiError] = useState('');
  const [playingScenarioId, setPlayingScenarioId] = useState(null);

  // PWA install prompt & Simulated Incoming Call
  const [installPrompt, setInstallPrompt] = useState(null);
  const [incomingCallOpen, setIncomingCallOpen] = useState(false);

  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () =>
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  useEffect(() => {
    let active = true;
    loadEncryptedVault(STORAGE_CONTACTS_KEY, DEFAULT_TRUSTED_CONTACTS)
      .then((loaded) => {
        if (!active) return;
        setContacts(loaded);
        if (loaded[0]?.id) {
          setSelectedContactId((prev) => prev || loaded[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setVaultHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!vaultHydrated) return;
    saveEncryptedVault(STORAGE_CONTACTS_KEY, contacts).catch(() => {});
  }, [contacts, vaultHydrated]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SENIOR_KEY, String(seniorMode));
  }, [seniorMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_THEME_KEY, String(darkMode));
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const matchedCallerContact = useMemo(
    () => findMatchingContact(callerNumber, contacts),
    [callerNumber, contacts]
  );
  const hasCallerNumber = callerNumber.replace(/\D/g, '').length >= 6;
  const isStrangerCaller = hasCallerNumber && !matchedCallerContact;

  const analysis = useMemo(
    () =>
      analyzeTranscript(transcript, audioReport, {
        isStranger: isStrangerCaller,
        callerNumber,
        matchedContact: matchedCallerContact,
      }),
    [transcript, audioReport, isStrangerCaller, callerNumber, matchedCallerContact]
  );

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const runGeminiCheck = async (textToAnalyze) => {
    if (!apiKey || !textToAnalyze.trim()) return;
    setGeminiLoading(true);
    setGeminiError('');
    try {
      const result = await analyzeWithGemini(textToAnalyze, apiKey);
      setGeminiResult(result);
    } catch (err) {
      setGeminiError(err.message || 'Request failed');
    } finally {
      setGeminiLoading(false);
    }
  };

  const toggleLiveListen = () => {
    setSpeechError('');
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError(
        'Live microphone listening is not supported in this browser. You can upload an audio clip or paste what the caller said below.'
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    let finalTranscript = transcript ? `${transcript.trim()} ` : '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += `${piece} `;
        } else {
          interim += piece;
        }
      }
      setTranscript(`${finalTranscript}${interim}`.trim());
    };

    recognition.onerror = (event) => {
      if (event.error !== 'aborted') {
        setSpeechError(
          `Microphone error (${event.error}). Check mic permissions or paste the message below.`
        );
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioError('');
    try {
      const report = await analyzeAudioFile(file);
      setAudioReport(report);
    } catch (err) {
      setAudioError(
        err.message || 'Could not decode this audio file. Try MP3, WAV, or M4A.'
      );
    }
  };

  const handleSelectScenario = (scenario) => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    stopSpeaking();
    setPlayingScenarioId(null);
    setAudioReport(null);
    setAudioError('');
    setGeminiResult(null);
    setTranscript(scenario.transcript);
    if (apiKey) {
      runGeminiCheck(scenario.transcript);
    }
  };

  const handlePlayScenarioAudio = (e, scenario) => {
    e.stopPropagation();
    if (playingScenarioId === scenario.id) {
      stopSpeaking();
      setPlayingScenarioId(null);
      return;
    }
    handleSelectScenario(scenario);
    setPlayingScenarioId(scenario.id);
    speakText(scenario.transcript, {
      rate: scenario.badge === 'Safe Example' ? 1.0 : 1.08,
      pitch: scenario.badge === 'Safe Example' ? 1.0 : 1.06,
      onEnd: () => setPlayingScenarioId(null),
      onError: () => setPlayingScenarioId(null),
    });
  };

  const handleClear = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    stopSpeaking();
    setPlayingScenarioId(null);
    setTranscript('');
    setAudioReport(null);
    setAudioError('');
    setSpeechError('');
    setGeminiResult(null);
    setGeminiError('');
  };

  const handleAddContact = (newContact) => {
    setContacts((prev) => [...prev, newContact]);
    if (!selectedContactId) setSelectedContactId(newContact.id);
  };

  const handleUpdateContactVoice = (contactId, voiceSample) => {
    setContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, voiceSample } : c))
    );
  };

  const handleImportContacts = (imported) => {
    setContacts((prev) => {
      const existingPhones = new Set(
        prev.map((c) => normalizePhone(c.phone)).filter(Boolean)
      );
      const fresh = imported.filter((c) => {
        const norm = normalizePhone(c.phone);
        return !norm || !existingPhones.has(norm);
      });
      return [...prev, ...fresh];
    });
  };

  const handleDeleteContact = (id) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSaveApiKey = (newKey) => {
    setApiKey(newKey);
    if (newKey) {
      localStorage.setItem(STORAGE_API_KEY, newKey);
    } else {
      localStorage.removeItem(STORAGE_API_KEY);
      setGeminiResult(null);
    }
  };

  const handleAnswerSimulatedCall = () => {
    const scenario = SCAM_SCENARIOS[0];
    setIncomingCallOpen(false);
    setActiveTab('stage2');
    setCallerNumber('+91 98000 44120');
    handleSelectScenario(scenario);
    if (isSpeechSynthesisSupported()) {
      setPlayingScenarioId(scenario.id);
      speakText(scenario.transcript, {
        rate: 1.08,
        pitch: 1.06,
        onEnd: () => setPlayingScenarioId(null),
        onError: () => setPlayingScenarioId(null),
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fb] pb-24 text-slate-900 transition-colors dark:bg-[#0b1120] dark:text-slate-100 md:pb-8">
      {/* Top App Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shadow-xs dark:bg-amber-400 dark:text-slate-950">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
                KinShield
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Cloned Voice &amp; Panic Scam Shield
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Desktop Navigation */}
            <nav className="hidden rounded-xl bg-slate-100 p-1 dark:bg-slate-800 md:flex">
              <button
                type="button"
                onClick={() => setActiveTab('stage1')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === 'stage1'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                01. New Message / Call
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('stage2')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === 'stage2'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                02. Active Call Shield
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('vault')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === 'vault'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                Safe-Word Vault
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setIncomingCallOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow-xs transition hover:bg-amber-300"
            >
              <PhoneIncoming className="h-3.5 w-3.5" />
              Simulate Call
            </button>

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-sky-700"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            )}

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {darkMode ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-slate-700" />
              )}
              <span className="hidden sm:inline">
                {darkMode ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSeniorMode((s) => !s)}
              title="Toggle Large Text for Elderly Parents"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                seniorMode
                  ? 'border-sky-600 bg-sky-50 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Type className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {seniorMode ? 'Large Text: ON' : 'Large Text'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {apiKey ? 'Gemini ON' : 'Settings'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
        {activeTab === 'vault' ? (
          <SafeWordVault
            contacts={contacts}
            onAddContact={handleAddContact}
            onImportContacts={handleImportContacts}
            onUpdateContactVoice={handleUpdateContactVoice}
            onDeleteContact={handleDeleteContact}
          />
        ) : activeTab === 'stage1' ? (
          <div className="mx-auto max-w-3xl">
            <StageOneTriage
              contacts={contacts}
              seniorMode={seniorMode}
              onEscalateToStageTwo={(msg) => {
                if (msg) setTranscript(msg);
                setActiveTab('stage2');
              }}
            />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Calm In-the-Moment Input */}
            <section className="space-y-5 lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-400/20 dark:text-amber-300">
                      Stage 02: Active Call Shield
                    </span>
                    <h2
                      className={`mt-2 font-extrabold tracking-tight text-slate-900 dark:text-white ${
                        seniorMode ? 'text-2xl' : 'text-xl'
                      }`}
                    >
                      On a scary emergency call right now?
                    </h2>
                    <p
                      className={`mt-1 text-slate-600 dark:text-slate-400 ${
                        seniorMode ? 'text-base' : 'text-sm'
                      }`}
                    >
                      Put the call on speaker and listen live, upload a voice
                      note, or paste what they said.
                    </p>
                  </div>
                </div>

                {/* Primary Live Listen + Audio Upload Actions */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={toggleLiveListen}
                    className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-3.5 font-bold shadow-xs transition ${
                      seniorMode ? 'text-base' : 'text-sm'
                    } ${
                      isListening
                        ? 'animate-gentle-pulse bg-rose-600 text-white hover:bg-rose-700'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="h-5 w-5" />
                        Stop Listening
                      </>
                    ) : (
                      <>
                        <Mic className="h-5 w-5 text-amber-400" />
                        Listen to Call Live
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3.5 font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${
                      seniorMode ? 'text-base' : 'text-sm'
                    }`}
                  >
                    <Upload className="h-5 w-5 text-sky-700" />
                    Upload Voice Note
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioUpload}
                    className="hidden"
                  />
                </div>

                {speechError && (
                  <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-900">
                    {speechError}
                  </p>
                )}
                {audioError && (
                  <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-900">
                    {audioError}
                  </p>
                )}

                {/* Caller Number / Stranger Check */}
                <div className="mt-4">
                  <label
                    htmlFor="stage2-caller-number"
                    className="text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    Caller&apos;s Number (Checks Your Contacts)
                  </label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <input
                      id="stage2-caller-number"
                      type="tel"
                      value={callerNumber}
                      onChange={(e) => setCallerNumber(e.target.value)}
                      placeholder="Optional: e.g. +91 98000 44120"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    {hasCallerNumber && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold ${
                          isStrangerCaller
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isStrangerCaller ? (
                          <>
                            <UserX className="h-4 w-4" />
                            STRANGER (Not in Contacts)
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-4 w-4" />
                            Saved: {matchedCallerContact.name}
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Transcript Textarea */}
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="caller-transcript"
                      className="text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      What the caller is saying
                    </label>
                    {(transcript || audioReport) && (
                      <button
                        type="button"
                        onClick={handleClear}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    )}
                  </div>
                  <textarea
                    id="caller-transcript"
                    rows={seniorMode ? 6 : 5}
                    value={transcript}
                    onChange={(e) => {
                      setTranscript(e.target.value);
                      setGeminiResult(null);
                    }}
                    placeholder="Example: 'Mom, I had an accident! Don't tell Dad, send ₹30,000 via UPI right now!'"
                    className={`mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white ${
                      seniorMode ? 'text-lg' : 'text-sm'
                    }`}
                  />

                  {apiKey && transcript.trim() && (
                    <button
                      type="button"
                      disabled={geminiLoading}
                      onClick={() => runGeminiCheck(transcript)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-60"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {geminiLoading
                        ? 'Running Gemini Check...'
                        : 'Run Gemini Deep Context Check'}
                    </button>
                  )}
                </div>

                {/* 1-Click Test Scenarios */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Try a Realistic Scam Scenario (1-Click Test)
                  </p>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {SCAM_SCENARIOS.map((sc) => {
                      const isPlaying = playingScenarioId === sc.id;
                      return (
                        <div
                          key={sc.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelectScenario(sc)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectScenario(sc);
                            }
                          }}
                          className="flex cursor-pointer flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-left transition hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-800"
                        >
                          <div>
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {sc.label}
                            </span>
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  sc.badge === 'Safe Example'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {sc.badge}
                              </span>
                              {isSpeechSynthesisSupported() && (
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    handlePlayScenarioAudio(e, sc)
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                                    isPlaying
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-white text-slate-700 shadow-xs hover:bg-slate-200'
                                  }`}
                                >
                                  {isPlaying ? (
                                    <>
                                      <Square className="h-3 w-3 fill-current" />
                                      Stop
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-3 w-3 fill-current" />
                                      Play Call
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Right Column: Live Risk Verdict & Calm Intervention */}
            <section className="lg:col-span-6">
              <InterventionPanel
                analysis={analysis}
                transcript={transcript}
                audioReport={audioReport}
                geminiResult={geminiResult}
                geminiLoading={geminiLoading}
                geminiError={geminiError}
                contacts={contacts}
                selectedContactId={selectedContactId}
                onSelectContact={setSelectedContactId}
                seniorMode={seniorMode}
              />
            </section>
          </div>
        )}
      </main>

      {/* Mobile Bottom App Navigation Bar */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('stage1')}
          className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-bold ${
            activeTab === 'stage1' ? 'text-sky-700' : 'text-slate-500'
          }`}
        >
          <MessageSquareWarning className="h-5 w-5" />
          <span>01. Approach</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stage2')}
          className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-bold ${
            activeTab === 'stage2' ? 'text-rose-700' : 'text-slate-500'
          }`}
        >
          <Mic className="h-5 w-5" />
          <span>02. Call Shield</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('vault')}
          className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-bold ${
            activeTab === 'vault' ? 'text-indigo-700' : 'text-slate-500'
          }`}
        >
          <KeyRound className="h-5 w-5" />
          <span>Safe-Words</span>
        </button>
      </nav>

      <IncomingCallModal
        isOpen={incomingCallOpen}
        scenario={SCAM_SCENARIOS[0]}
        onAnswerWithShield={handleAnswerSimulatedCall}
        onDeclineAndVerify={() => {
          setIncomingCallOpen(false);
          setActiveTab('vault');
        }}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
        seniorMode={seniorMode}
        onToggleSeniorMode={() => setSeniorMode((s) => !s)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
      />
    </div>
  );
}
