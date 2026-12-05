import React, { useState } from 'react';
import { KeyRound, Plus, Trash2, Phone, ShieldCheck } from 'lucide-react';

export default function SafeWordVault({ contacts, onAddContact, onDeleteContact }) {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [phone, setPhone] = useState('');
  const [safeWord, setSafeWord] = useState('');
  const [backupQuestion, setBackupQuestion] = useState('');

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
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
        <div className="flex items-start gap-3">
          <KeyRound className="mt-0.5 h-6 w-6 shrink-0 text-indigo-700" />
          <div>
            <h2 className="text-lg font-extrabold text-indigo-950">
              Family Safe-Word Vault
            </h2>
            <p className="mt-1 text-sm text-indigo-900">
              AI can clone a loved one&apos;s voice from just 5 seconds of social
              media audio—but it <strong>cannot guess a secret safe-word</strong>.
              Set a simple word with your parents and children. Saved privately in
              your browser.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Existing Contacts */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Saved Family Members ({contacts.length})
          </h3>
          {contacts.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-slate-900">
                      {c.name}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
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
                <strong className="font-extrabold">{c.safeWord}</strong>
              </div>
              {c.backupQuestion && (
                <p className="mt-2 text-xs text-slate-600">
                  <strong>Backup Question:</strong> {c.backupQuestion}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Add New Safe-Word */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-sky-700" />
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
