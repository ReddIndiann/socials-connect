import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  QrCode,
  Save,
  StickyNote,
  Trash2,
  Truck,
  User,
  Wifi,
  XCircle,
} from 'lucide-react';
import { db } from '../firebase';
import { CardOrder, OrderStatus, PaymentStatus, UserProfile } from '../types';
import { AboutPage } from './PublicProfileView';
import { NfcCardPreview } from './NfcCardPreview';

interface AdminOrderDetailProps {
  order: CardOrder;
  nfcBaseUrl?: string;
  onBack: () => void;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  onUpdateOrder?: (id: string, patch: Partial<CardOrder>) => Promise<void> | void;
  onDeleteOrder?: (order: CardOrder) => void;
}

const PRODUCTION_ORIGIN = 'https://eazzzyconnect.com';

const STEPS: {
  id: OrderStatus;
  label: string;
  desc: string;
  icon: typeof Clock;
}[] = [
  {
    id: 'pending',
    label: 'Pending',
    desc: 'Order received & awaiting NFC programming',
    icon: Clock,
  },
  {
    id: 'programmed',
    label: 'Programmed',
    desc: 'NFC link written & artwork ready',
    icon: Wifi,
  },
  {
    id: 'shipped',
    label: 'Shipped',
    desc: 'Dispatched for pay-on-delivery',
    icon: Truck,
  },
  {
    id: 'delivered',
    label: 'Delivered',
    desc: 'Handed to customer',
    icon: PackageCheck,
  },
];

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  programmed: 'bg-blue-50 text-blue-800 border-blue-200',
  shipped: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  delivered: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

function getProductionNfcUrl(
  order: CardOrder,
  baseUrl?: string
): { url: string; normalizedFromLocal: boolean } {
  const targetOrigin = (baseUrl || PRODUCTION_ORIGIN).replace(/\/+$/, '');
  const isLocal = /localhost|127\.0\.0\.1/i.test(order.profileUrl || '');
  return {
    url: `${targetOrigin}/?u=${order.handle}`,
    normalizedFromLocal: isLocal,
  };
}

function buildWhatsAppHref(phone: string, text: string): string | null {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function AdminOrderDetail({
  order,
  nfcBaseUrl,
  onBack,
  onUpdateStatus,
  onUpdateOrder,
  onDeleteOrder,
}: AdminOrderDetailProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [customerProfile, setCustomerProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [noteDraft, setNoteDraft] = useState(order.adminNote || '');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    setNoteDraft(order.adminNote || '');
  }, [order.id, order.adminNote]);

  const { url: nfcUrl, normalizedFromLocal } = getProductionNfcUrl(order, nfcBaseUrl);
  const stepIndex = STEPS.findIndex((s) => s.id === order.status);
  const qty = order.quantity && order.quantity > 1 ? order.quantity : 1;
  const currency = order.currency || 'GH₵';
  const totalText =
    typeof order.totalAmount === 'number' && order.totalAmount > 0
      ? `${currency} ${order.totalAmount.toLocaleString()}`
      : order.cardName;
  const paymentStatus: PaymentStatus = order.paymentStatus || 'unpaid';

  const waTemplates = [
    {
      label: 'Confirm Order',
      href: buildWhatsAppHref(
        order.phone,
        `Hi ${order.shippingName}, this is eazzzyconnect confirming your order for ${qty}× ${order.cardName} (@${order.handle}). Total on delivery: ${totalText}. Please confirm your delivery location: ${order.shippingAddress}.`
      ),
    },
    {
      label: 'Card Ready',
      href: buildWhatsAppHref(
        order.phone,
        `Hi ${order.shippingName}, great news! Your eazzzyconnect NFC card (@${order.handle}) is programmed and ready for dispatch. When is a good time to deliver to ${order.shippingAddress}?`
      ),
    },
    {
      label: 'Out for Delivery',
      href: buildWhatsAppHref(
        order.phone,
        `Hi ${order.shippingName}, your eazzzyconnect card is out for delivery today! Total payable on delivery (Cash or MoMo): ${totalText}. Our rider will call shortly.`
      ),
    },
    {
      label: 'Delivered',
      href: buildWhatsAppHref(
        order.phone,
        `Thank you for choosing eazzzyconnect, ${order.shippingName}! Your NFC card for @${order.handle} is live. You can edit your links anytime at ${nfcUrl.replace(/\/\?u=.*/, '')}.`
      ),
    },
  ].filter((t): t is { label: string; href: string } => Boolean(t.href));

  const handleSaveNote = async () => {
    if (!onUpdateOrder) return;
    setSavingNote(true);
    try {
      await onUpdateOrder(order.id, { adminNote: noteDraft.trim() });
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 2000);
    } finally {
      setSavingNote(false);
    }
  };

  useEffect(() => {
    QRCode.toDataURL(nfcUrl, { width: 300, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [nfcUrl]);

  useEffect(() => {
    let cancelled = false;
    setLoadingProfile(true);
    setCustomerProfile(null);
    const handle = (order.handle || '').trim().toLowerCase();
    if (!handle) {
      setLoadingProfile(false);
      return;
    }
    const fetchProfile = async () => {
      try {
        let current = handle;
        for (let hop = 0; hop < 4; hop++) {
          const snap = await getDoc(doc(db, 'profiles', current));
          if (cancelled || !snap.exists()) {
            if (!cancelled) setCustomerProfile(null);
            break;
          }
          const data = snap.data() as UserProfile;
          if (data.redirectTo && data.redirectTo !== current) {
            current = data.redirectTo.trim().toLowerCase();
            continue;
          }
          setCustomerProfile(data);
          break;
        }
      } catch {
        if (!cancelled) setCustomerProfile(null);
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };
    void fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [order.handle]);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const nextStatus: OrderStatus | null =
    order.status === 'pending'
      ? 'programmed'
      : order.status === 'programmed'
        ? 'shipped'
        : order.status === 'shipped'
          ? 'delivered'
          : null;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-[#0f172a] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Card Orders
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0f172a]">
              {order.shippingName}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[order.status]}`}
            >
              {order.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Order <span className="font-mono-tech text-slate-700">#{order.id.slice(-6)}</span> ·{' '}
            <span className="font-medium text-slate-700">{order.cardName}</span> · @{order.handle} ·{' '}
            {order.createdAt}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onDeleteOrder && (
            <button
              type="button"
              onClick={() => onDeleteOrder(order)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Order
            </button>
          )}
          {nextStatus ? (
            <button
              type="button"
              onClick={() => onUpdateStatus(order.id, nextStatus)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1e293b] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              {nextStatus === 'programmed'
                ? 'Mark as Programmed'
                : nextStatus === 'shipped'
                  ? 'Mark as Shipped'
                  : 'Mark as Delivered'}
            </button>
          ) : order.status === 'cancelled' ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              <XCircle className="h-4 w-4 text-red-600" />
              Order Cancelled
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Delivered{order.deliveredAt ? ` · ${order.deliveredAt}` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Fulfillment Process Stepper */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0f172a]">Fulfillment Process</h2>
            <p className="text-xs text-slate-500">
              Click any stage to update this order&apos;s fulfillment status in real time.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(order.id, 'cancelled')}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel Order
              </button>
            )}
            <span className="font-mono-tech text-[11px] font-semibold text-slate-500">
              {order.status === 'cancelled'
                ? 'Cancelled'
                : `Step ${Math.max(1, stepIndex + 1)} of ${STEPS.length}`}
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isCompleted = stepIndex >= 0 && idx < stepIndex;
            const isCurrent = stepIndex >= 0 && idx === stepIndex;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onUpdateStatus(order.id, step.id)}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${isCurrent
                  ? 'border-[#0f172a] bg-slate-900 text-white shadow-sm'
                  : isCompleted
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 hover:bg-emerald-50'
                    : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300 hover:bg-white'
                  }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isCurrent
                    ? 'bg-white/15 text-white'
                    : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white text-slate-400 border border-slate-200'
                    }`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold">
                    0{idx + 1}. {step.label}
                  </p>
                  <p
                    className={`mt-0.5 text-[11px] leading-snug ${isCurrent
                      ? 'text-slate-300'
                      : isCompleted
                        ? 'text-emerald-800/80'
                        : 'text-slate-500'
                      }`}
                  >
                    {step.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Details, NFC Programming & Artwork */}
        <div className="space-y-6 lg:col-span-7">
          {/* Customer & Shipping Details */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <h2 className="font-display text-sm font-bold text-[#0f172a]">
              Customer &amp; Delivery Details
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <User className="h-3.5 w-3.5" />
                  Recipient
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0f172a]">{order.shippingName}</p>
                <p className="mt-0.5 font-mono-tech text-xs text-slate-500">@{order.handle}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <CreditCard className="h-3.5 w-3.5" />
                  Card Selection &amp; Total
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0f172a]">
                  {order.cardName}
                  {qty > 1 ? ` × ${qty}` : ''}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {typeof order.totalAmount === 'number' && order.totalAmount > 0 ? (
                    <>
                      Total COD:{' '}
                      <span className="font-mono-tech font-semibold text-[#0f172a]">
                        {currency} {order.totalAmount.toLocaleString()}
                      </span>
                      {order.deliveryFee ? ` (incl. ${currency} ${order.deliveryFee} delivery)` : ''}
                    </>
                  ) : (
                    'Pay on Delivery'
                  )}
                </p>
              </div>
            </div>

            {/* Payment Collection Tracker */}
            {onUpdateOrder && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    <Banknote className="h-3.5 w-3.5" />
                    Payment Status (COD)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Mark how payment was collected upon delivery.
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                  {(
                    [
                      ['unpaid', 'Unpaid'],
                      ['cash', 'Paid · Cash'],
                      ['momo', 'Paid · MoMo'],
                    ] as Array<[PaymentStatus, string]>
                  ).map(([val, label]) => {
                    const active = paymentStatus === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => void onUpdateOrder(order.id, { paymentStatus: val })}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? val === 'unpaid'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-600 text-white'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Phone + Quick Contact Actions */}
            <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    <Phone className="h-3.5 w-3.5" />
                    Phone Number
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#0f172a]">{order.phone}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText('phone', order.phone)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedKey === 'phone' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedKey === 'phone' ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={`tel:${order.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                </div>
              </div>

              {waTemplates.length > 0 && (
                <div className="border-t border-slate-200/70 pt-2.5">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    1-Tap WhatsApp Updates
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {waTemplates.map((tpl) => (
                      <a
                        key={tpl.label}
                        href={tpl.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3 w-3" />
                        {tpl.label}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Internal Admin / Dispatch Note */}
            {onUpdateOrder && (
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    <StickyNote className="h-3.5 w-3.5" />
                    Internal Dispatch / Rider Note
                  </label>
                  {noteSaved && (
                    <span className="text-[11px] font-semibold text-emerald-600">Saved!</span>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="e.g. Rider Kwesi dispatched 2pm, logo approved on WhatsApp…"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#0f172a] outline-none focus:border-[#0f172a]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingNote || noteDraft.trim() === (order.adminNote || '').trim()}
                    onClick={() => void handleSaveNote()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1e293b] disabled:opacity-40 cursor-pointer"
                  >
                    <Save className="h-3 w-3" />
                    {savingNote ? 'Saving…' : 'Save Note'}
                  </button>
                </div>
              </div>
            )}

            {/* Delivery Address */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <MapPin className="h-3.5 w-3.5" />
                  Delivery Location / Address
                </p>
                <p className="mt-1 text-sm font-medium text-[#0f172a] break-words">
                  {order.shippingAddress}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText('address', order.shippingAddress)}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:self-center cursor-pointer"
              >
                {copiedKey === 'address' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedKey === 'address' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* NFC Programming & QR Backup */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0f172a]">
                  NFC Programming &amp; QR Code
                </h2>
                <p className="text-xs text-slate-500">
                  Write this URL to the NFC chip using NFC Tools and print the QR backup if needed.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
              <div className="flex items-center gap-2 min-w-0">
                <Wifi className="h-4 w-4 shrink-0 rotate-90 text-[#2563eb]" />
                <span className="truncate font-mono-tech text-xs font-semibold text-[#0f172a]">
                  {nfcUrl}
                </span>
              </div>
              {normalizedFromLocal && (
                <p className="text-[11px] text-amber-700">
                  Auto-converted from local test URL ({order.profileUrl}) to the live production URL so the card works everywhere.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText('nfc', nfcUrl)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] cursor-pointer"
                >
                  {copiedKey === 'nfc' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied NFC Link
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy NFC Link
                    </>
                  )}
                </button>
                <a
                  href={nfcUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Public Page
                </a>
              </div>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <img
                    src={qrDataUrl}
                    alt={`QR code for @${order.handle}`}
                    className="h-20 w-20 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#0f172a]">
                      <QrCode className="h-3.5 w-3.5 text-[#2563eb]" />
                      Printable QR Backup
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      High-contrast PNG ready for the back of the card.
                    </p>
                  </div>
                </div>
                <a
                  href={qrDataUrl}
                  download={`${order.handle || 'card'}-qr.png`}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0f172a] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download QR
                </a>
              </div>
            )}
          </div>

          {/* Card Artwork & Customer Images */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#0f172a]">
              <ImageIcon className="h-4 w-4 text-[#2563eb]" />
              Card Artwork &amp; Print Specifications
            </h2>

            {/* Live Card Mockup + Print Specs */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <NfcCardPreview
                cardId={order.cardId}
                printStyle={order.cardPrintStyle || (order.logoUrl ? 'name-and-logo' : 'name-only')}
                printName={order.cardPrintName || order.displayName || order.shippingName}
                printTitle={order.cardPrintTitle}
                handle={order.handle}
                logoUrl={order.logoUrl}
                qrDataUrl={qrDataUrl}
                allowFlip
                compact
              />

              {(order.cardPrintStyle || order.cardPrintName || order.cardPrintTitle) && (
                <div className="grid gap-2.5 border-t border-slate-200/80 pt-3 sm:grid-cols-3">
                  {order.cardPrintStyle && (
                    <div className="rounded-lg border border-slate-200/70 bg-white px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Print Layout
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#0f172a]">
                        {order.cardPrintStyle === 'name-and-logo'
                          ? 'Name + Logo'
                          : order.cardPrintStyle === 'logo-only'
                            ? 'Logo Only'
                            : 'Name Only'}
                      </p>
                    </div>
                  )}
                  {order.cardPrintName && (
                    <div className="rounded-lg border border-slate-200/70 bg-white px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Name on Card
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#0f172a]">
                        {order.cardPrintName}
                      </p>
                    </div>
                  )}
                  {order.cardPrintTitle && (
                    <div className="rounded-lg border border-slate-200/70 bg-white px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Title / Company
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#0f172a]">
                        {order.cardPrintTitle}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Custom Card Logo */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-[#0f172a]">Custom Print Logo</p>
                  <p className="text-[11px] text-slate-500">
                    {order.logoUrl
                      ? 'Uploaded by the customer for card printing.'
                      : order.cardId === 'custom-logo'
                        ? 'Custom logo card requested — no logo file attached yet.'
                        : `${order.cardName} — no custom logo required.`}
                  </p>
                </div>
                {order.logoUrl && (
                  <a
                    href={order.logoUrl}
                    download={`${order.handle || 'card'}-logo.png`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1e293b]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Logo
                  </a>
                )}
              </div>
              {order.logoUrl && (
                <div className="mt-3 flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6">
                  <img
                    src={order.logoUrl}
                    alt={`${order.shippingName} custom logo`}
                    className="max-h-36 max-w-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* Customer Profile & Cover Photos */}
            {(customerProfile?.avatarUrl || customerProfile?.coverUrl) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {customerProfile?.avatarUrl && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#0f172a]">Profile Photo</p>
                      <a
                        href={customerProfile.avatarUrl}
                        download={`${order.handle || 'profile'}-avatar.jpg`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563eb] hover:underline"
                      >
                        <Download className="h-3 w-3" />
                        Download
                      </a>
                    </div>
                    <img
                      src={customerProfile.avatarUrl}
                      alt={customerProfile.displayName}
                      className="h-28 w-28 rounded-2xl object-cover border border-slate-200 bg-white"
                    />
                  </div>
                )}

                {customerProfile?.coverUrl && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#0f172a]">Cover Banner</p>
                      <a
                        href={customerProfile.coverUrl}
                        download={`${order.handle || 'profile'}-cover.jpg`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563eb] hover:underline"
                      >
                        <Download className="h-3 w-3" />
                        Download
                      </a>
                    </div>
                    <img
                      src={customerProfile.coverUrl}
                      alt={`${customerProfile.displayName} cover`}
                      className="h-28 w-full rounded-xl object-cover border border-slate-200 bg-white"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Profile Page Preview */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0f172a]">
                  Live Tap Destination
                </h2>
                <p className="text-[11px] text-slate-500">
                  What opens when this NFC card is tapped
                </p>
              </div>
              {customerProfile && (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-slate-600">
                  {customerProfile.links.length} links · {customerProfile.nfcTaps ?? 0} taps
                </span>
              )}
            </div>

            {loadingProfile ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-xs text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2563eb]" />
                Loading @{order.handle}&apos;s profile…
              </div>
            ) : customerProfile ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 shadow-xs">
                <AboutPage profile={customerProfile} frame previewOnly />
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
                <p className="font-semibold">No saved profile found for @{order.handle}</p>
                <p className="mt-1 text-[11px] text-amber-800/90">
                  The customer may not have published their profile yet. Ask them to save their page
                  before programming the card.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
