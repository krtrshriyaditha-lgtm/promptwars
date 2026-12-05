import React, { useState, useRef } from 'react';
import {
  KeyRound,
  Plus,
  Trash2,
  Phone,
  ShieldCheck,
  Printer,
  Copy,
  Check,
  Contact,
  Upload,
  Lock,
  Mic,
  Square,
  Volume2,
} from 'lucide-react';
import {
  isContactPickerSupported,
  pickPhoneContacts,
  parseVcfContacts,
} from '../utils/contactHelper';
import {
  isMediaRecorderSupported,
  buildVoiceSampleFromBlob,
} from '../utils/voiceRecorder';

export default function SafeWordVault({
  contacts,
  onAddContact,
  onImportContacts,
  onUpdateContactVoice,
  onDeleteContact,
}) {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [phone, setPhone] = useState('');
  const [safeWord, setSafeWord] = useState('');
  const [backupQuestion, setBackupQuestion] = useState('');
  const [copiedCard, setCopiedCard] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [recordingContactId, setRecordingContactId] = useState(null);
  const [voiceError, setVoiceError] = useState('');
  const vcfInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const voiceUploadRefs = useRef({});

  const startRecordingForContact = async (contactId) => {
    setVoiceError('');
    if (!isMediaRecorderSupported()) {
      setVoiceError(
        'Microphone recording is not supported in this browser. You can upload an existing voice clip instead.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const sample = await buildVoiceSampleFromBlob(blob, 'family-voice.webm');
        onUpdateContactVoice?.(contactId, sample);
        setRecordingContactId(null);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingContactId(contactId);
      // Auto-stop after 12 seconds so encrypted storage stays compact
      setTimeout(() => {
        if (recorder.state === 'recording') {
          recorder.stop();
        }
      }, 12000);
    } catch {
      setVoiceError('Microphone permission denied or unavailable.');
      setRecordingContactId(null);
    }
  };

  const stopRecordingForContact = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleUploadContactVoice = async (contactId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVoiceError('');
    try {
      const sample = await buildVoiceSampleFromBlob(file, file.name);
      onUpdateContactVoice?.(contactId, sample);
    } catch {
      setVoiceError('Could not process that voice file.');
    }
  };

  const handlePhoneContactImport = async () => {
    setImportStatus('');
    try {
      const picked = await pickPhoneContacts();
      if (picked.length > 0) {
        onImportContacts?.(picked);
        setImportStatus(
          `Imported ${picked.length} contact(s) from your phone.`
        );
      }
    } catch (err) {
      setImportStatus(err.message);
    }
  };

  const handleVcfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus('');
    try {
      const text = await file.text();
      const parsed = parseVcfContacts(text);
      if (parsed.length === 0) {
        setImportStatus('No contacts found in that .vcf file.');
        return;
      }
      onImportContacts?.(parsed);
      setImportStatus(`Imported ${parsed.length} contact(s) from ${file.name}.`);
    } catch {
      setImportStatus('Could not read that .vcf file.');
    }
  };

  const handlePrintFridgeCard = () => {
    window.print();
  };

  const handleCopySetup = () => {
    const lines = [
      'KinShield Family Safe-Word Card',
      'If someone calls claiming an emergency and asks for money:',
      '1. Hang up or put them on hold.',
      '2. Ask for our secret safe-word:',
      ...contacts.map(
        (c) =>
          `- ${c.name} (${c.relation}): Safe-Word "${c.safeWord}"${c.phone ? ` | Real Number: ${c.phone}` : ''}`
      ),
      '3. India Cybercrime Helpline: 1930 (cybercrime.gov.in)',
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !safeWord.trim()) return;
    onAddContact({
      id: `c-${Date.now()}`,
      name: name.trim(),
      relation: relation.trim() || 'Family',
      phone: phone.trim(),
      safeWord: safeWord.trim(),
      backupQuestion: backupQuestion.trim(),
    });
    setName('');
    setRelation('');
    setPhone('');
    setSafeWord('');
    setBackupQuestion('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="no-print rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-6 w-6 shrink-0 text-indigo-700" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-indigo-950">
                  Family Safe-Word Vault
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <Lock className="h-3 w-3" />
                  AES-256 Encrypted Locally
                </span>
              </div>
              <p className="mt-1 max-w-xl text-sm text-indigo-900">
                AI can clone a loved one&apos;s voice from just 5 seconds of
                social media audio—but it{' '}
                <strong>cannot guess a secret safe-word</strong>. Set a simple
                word with your parents and children. Encrypted on your device.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePhoneContactImport}
              title={
                isContactPickerSupported()
                  ? 'Import from Android Phone Contacts'
                  : 'Works on Android Chrome HTTPS; or use Import .vcf'
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
            >
              <Contact className="h-4 w-4 text-amber-400" />
              Import Phone Contacts
            </button>
            <button
              type="button"
              onClick={() => vcfInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-bold text-indigo-900 transition hover:bg-indigo-100"
            >
              <Upload className="h-4 w-4" />
              Import .vcf
            </button>
            <input
              ref={vcfInputRef}
              type="file"
              accept=".vcf,text/vcard"
              onChange={handleVcfUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={handlePrintFridgeCard}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-800"
            >
              <Printer className="h-4 w-4" />
              Print Fridge Card
            </button>
            <button
              type="button"
              onClick={handleCopySetup}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-bold text-indigo-900 transition hover:bg-indigo-100"
            >
              {copiedCard ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  Copied Card
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy for WhatsApp
                </>
              )}
            </button>
          </div>
        </div>
        {importStatus && (
          <p className="mt-3 rounded-xl bg-white/90 px-3 py-2 text-xs font-semibold text-indigo-950">
            {importStatus}
          </p>
        )}
      </div>

      {/* Printable Fridge Card (visible when printing, or previewable) */}
      <div className="hidden rounded-2xl border-2 border-slate-900 bg-white p-6 print:block">
        <h2 className="text-xl font-extrabold text-slate-900">
          KinShield — Family Emergency Safe-Word Card
        </h2>
        <p className="mt-1 text-sm text-slate-700">
          If someone calls with an urgent accident, arrest, or hospital story
          and asks for money: <strong>HANG UP</strong>, then verify using the
          secret safe-word below.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {contacts.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-300 p-3 text-sm"
            >
              <p className="font-bold text-slate-900">
                {c.name} ({c.relation})
              </p>
              {c.phone && <p className="text-slate-700">Phone: {c.phone}</p>}
              <p className="mt-1 font-bold text-slate-900">
                Safe-Word: {c.safeWord}
              </p>
              {c.backupQuestion && (
                <p className="mt-0.5 text-xs text-slate-600">
                  Backup: {c.backupQuestion}
                </p>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 border-t border-slate-200 pt-3 text-xs font-bold text-slate-800">
          India National Cybercrime Helpline: 1930 | https://cybercrime.gov.in
        </p>
      </div>

      <div className="no-print grid gap-6 md:grid-cols-2">
        {/* Existing Contacts */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Saved Family Members ({contacts.length})
          </h3>
          {voiceError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {voiceError}
            </p>
          )}
          {contacts.map((c) => {
            const isRecordingThis = recordingContactId === c.id;
            return (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {c.name}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {c.relation}
                    </span>
                  </div>
                  {c.phone && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <Phone className="h-3.5 w-3.5" />
                      {c.phone}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteContact(c.id)}
                  aria-label={`Remove ${c.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Secret Safe-Word:
                </span>{' '}
                <strong className="font-extrabold">
                  {c.safeWord || 'Not set yet (add one with family!)'}
                </strong>
              </div>
              {c.backupQuestion && (
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  <strong>Backup Question:</strong> {c.backupQuestion}
                </p>
              )}

              {/* Real Voice Sample Recording / Upload */}
              <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <Volume2 className="h-3.5 w-3.5 text-sky-600" />
                    Real Voice Reference
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isRecordingThis ? (
                      <button
                        type="button"
                        onClick={stopRecordingForContact}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white animate-gentle-pulse"
                      >
                        <Square className="h-3 w-3 fill-current" />
                        Stop Recording
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startRecordingForContact(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800 dark:bg-sky-700 dark:hover:bg-sky-600"
                      >
                        <Mic className="h-3 w-3 text-amber-400" />
                        {c.voiceSample ? 'Re-record' : 'Record Voice'}
                      </button>
                    )}
                    {c.voiceSample?.dataUrl && !isRecordingThis && (
                      <button
                        type="button"
                        onClick={() => onUpdateContactVoice?.(c.id, null)}
                        aria-label={`Delete ${c.name}'s recorded voice`}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete Voice
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => voiceUploadRefs.current[c.id]?.click()}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Upload className="h-3 w-3" />
                      Upload Clip
                    </button>
                    <input
                      ref={(el) => {
                        voiceUploadRefs.current[c.id] = el;
                      }}
                      type="file"
                      accept="audio/*"
                      onChange={(e) => handleUploadContactVoice(c.id, e)}
                      className="hidden"
                    />
                  </div>
                </div>
                {c.voiceSample?.dataUrl ? (
                  <div className="mt-2 space-y-1">
                    <audio
                      controls
                      src={c.voiceSample.dataUrl}
                      className="h-8 w-full"
                    />
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Encrypted voice baseline saved
                      {c.voiceSample.durationSeconds
                        ? ` (${c.voiceSample.durationSeconds}s • Variance: ${c.voiceSample.loudnessVariation})`
                        : ''}
                      .
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Record 5–10s of {c.name}&apos;s real voice so you can
                    compare during a suspicious call.
                  </p>
                )}
              </div>
            </div>
            );
          })}
        </div>

        {/* Add New Safe-Word */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-5 w-5 text-sky-700 dark:text-sky-400" />
            Add a Family Safe-Word
          </h3>
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Meera"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Relation
                </label>
                <input
                  type="text"
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                  placeholder="e.g., Mother / Son"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Real Phone Number (for 1-tap callback)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Secret Family Safe-Word *
              </label>
              <input
                type="text"
                required
                value={safeWord}
                onChange={(e) => setSafeWord(e.target.value)}
                placeholder="e.g., Filter Coffee"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Backup Memory Question (Optional)
              </label>
              <input
                type="text"
                value={backupQuestion}
                onChange={(e) => setBackupQuestion(e.target.value)}
                placeholder="e.g., Where did we go on our last trip?"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Save to Family Vault
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
