import React, { useState } from 'react';
import { X, Sparkles, Type } from 'lucide-react';

export default function SettingsModal({
  isOpen,
  onClose,
  apiKey,
  onSaveApiKey,
  seniorMode,
  onToggleSeniorMode,
}) {
  const [draftKey, setDraftKey] = useState(apiKey);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            KinShield Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Senior Mode Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
            <div className="flex items-start gap-3">
              <Type className="mt-0.5 h-5 w-5 text-sky-700" />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Senior-Friendly Large Text
                </p>
                <p className="text-xs text-slate-500">
                  Increases font size and contrast for elderly parents.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleSeniorMode}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                seniorMode ? 'bg-sky-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  seniorMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Optional Gemini API Key */}
          <form onSubmit={handleSave} className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-violet-600" />
              <span>Optional: Gemini API Key</span>
            </div>
            <p className="text-xs text-slate-600">
              KinShield&apos;s local AI engine works 100% without a key. Add a
              Gemini key if you also want cloud LLM nuance checking (stored
              only in your browser).
            </p>
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="AIza..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
              >
                Save Settings
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
