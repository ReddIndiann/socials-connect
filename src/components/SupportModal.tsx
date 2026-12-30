import { useEffect, useState } from 'react';
import { Check, LifeBuoy, Mail, MessageCircle, Send, X } from 'lucide-react';
import { AppSettingsConfig, SupportMessage } from '../types';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  appSettings: AppSettingsConfig;
  user?: { id: string; email: string; displayName: string } | null;
  handle?: string;
  onSubmitMessage: (
    msg: Omit<SupportMessage, 'id' | 'status' | 'createdAt'>
  ) => Promise<void>;
}

const TOPICS = [
  'NFC Card Order',
  'Profile & Handle Help',
  'Custom Logo / Bulk Order',
  'Technical Issue',
  'Other',
];

export function SupportModal({
  isOpen,
  onClose,
  appSettings,
  user,
  handle,
  onSubmitMessage,
}: SupportModalProps) {
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (!name && user?.displayName) setName(user.displayName);
      if (!email && user?.email) setEmail(user.email);
      setError('');
      setSent(false);
    }
  }, [isOpen, user?.displayName, user?.email]);

  if (!isOpen) return null;

  const waDigits = (appSettings.supportWhatsapp || '').replace(/[^\d]/g, '');
  const waHref =
    waDigits.length >= 7
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Hi eazzzyconnect support, I need help with my account${handle ? ` (@${handle})` : ''}.`
        )}`
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError('');
    setSending(true);
    try {
      await onSubmitMessage({
        name: name.trim(),
        email: email.trim(),
        ...(handle?.trim() ? { handle: handle.trim().toLowerCase() } : {}),
        topic,
        message: message.trim(),
      });
      setSent(true);
      setMessage('');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Could not send your message. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Contact support"
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0f172a] text-white">
              <LifeBuoy className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0f172a]">
                Contact &amp; Support
              </h2>
              <p className="text-xs text-slate-500">
                Questions about NFC cards, orders, or your page? We&apos;re here to help.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close support dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Direct Quick Channels (when configured in Admin Settings) */}
        {(waHref || appSettings.supportEmail) && (
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            )}
            {appSettings.supportEmail && (
              <a
                href={`mailto:${appSettings.supportEmail}`}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#0f172a] transition hover:bg-slate-100"
              >
                <Mail className="h-4 w-4 text-[#2563eb]" />
                {appSettings.supportEmail}
              </a>
            )}
          </div>
        )}

        {/* Contact Form */}
        {sent ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Check className="h-5 w-5" />
            </span>
            <p className="text-sm font-bold text-emerald-950">Message sent!</p>
            <p className="text-xs text-emerald-800">
              Thanks for reaching out. Our team has received your message and will reply shortly.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Daniel Kojo"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Topic</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Message</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help…"
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:border-[#0f172a] focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? 'Sending…' : 'Send Message'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
