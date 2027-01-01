import { useState } from 'react';
import { Check, Nfc, Radio, Smartphone, Wifi } from 'lucide-react';

interface NfcScannerProps {
  profileHandle: string;
  onTagScanned?: (url: string) => void;
}

interface NdefRecordLike {
  recordType: string;
  data?: DataView;
}

interface NdefReadingEventLike {
  serialNumber: string;
  message: { records: NdefRecordLike[] };
}

interface NdefReaderLike {
  scan: () => Promise<void>;
  write: (message: { records: Array<{ recordType: string; data: string }> }) => Promise<void>;
  onreading: ((event: NdefReadingEventLike) => void) | null;
  onreadingerror: (() => void) | null;
}

declare global {
  interface Window {
    NDEFReader?: new () => NdefReaderLike;
  }
}

export function NfcScanner({ profileHandle, onTagScanned }: NfcScannerProps) {
  const [status, setStatus] = useState<'idle' | 'scanning' | 'writing' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [scannedUrl, setScannedUrl] = useState('');

  const isSupported = typeof window !== 'undefined' && 'NDEFReader' in window;
  const profileUrl = `https://eazzzyconnect.com/${profileHandle || 'username'}`;

  const handleScan = async () => {
    if (!window.NDEFReader) {
      setStatus('error');
      setMessage('Web NFC is only supported in Chrome on Android. On iOS, tap the card directly against the top of your phone.');
      return;
    }

    try {
      setStatus('scanning');
      setMessage('Hold an NFC card or tag near the back of your device…');
      const ndef = new window.NDEFReader();
      await ndef.scan();

      ndef.onreading = (event) => {
        const decoder = new TextDecoder();
        let foundUrl = '';
        for (const record of event.message.records) {
          if (record.recordType === 'url' && record.data) {
            foundUrl = decoder.decode(record.data);
            break;
          }
        }
        setStatus('success');
        setScannedUrl(foundUrl || `Tag ID: ${event.serialNumber}`);
        setMessage(foundUrl ? `Scanned URL: ${foundUrl}` : `Scanned NFC tag (${event.serialNumber})`);
        if (foundUrl) onTagScanned?.(foundUrl);
      };

      ndef.onreadingerror = () => {
        setStatus('error');
        setMessage('Could not read NFC tag. Try holding it steady for a moment.');
      };
    } catch (err: unknown) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Failed to start NFC scan.');
    }
  };

  const handleWrite = async () => {
    if (!window.NDEFReader) {
      setStatus('error');
      setMessage('Web NFC writing requires Chrome on Android.');
      return;
    }

    try {
      setStatus('writing');
      setMessage(`Tap a blank NTAG215 card to write ${profileUrl}…`);
      const ndef = new window.NDEFReader();
      await ndef.write({
        records: [{ recordType: 'url', data: profileUrl }],
      });
      setStatus('success');
      setMessage(`Successfully wrote ${profileUrl} to your NFC card!`);
    } catch (err: unknown) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Failed to write to NFC tag.');
    }
  };

  return (
    <div className="rounded-2xl border border-[#D6E0EE] bg-white p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#60A5FA]/10 text-[#60A5FA]">
            <Nfc className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold text-[#021849]">
              NFC Scanner &amp; Writer
            </h2>
            <p className="text-xs text-[#4A5D7A]">
              {isSupported
                ? 'Web NFC ready — scan or program an NTAG215 card.'
                : 'Works natively on Chrome (Android). iOS reads NFC tags automatically.'}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] font-medium ${
            isSupported
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-[#F4F7FB] text-[#4A5D7A] border border-[#D6E0EE]'
          }`}
        >
          {isSupported ? 'WEB NFC READY' : 'DESKTOP / IOS'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={handleScan}
          disabled={status === 'scanning' || status === 'writing'}
          className="inline-flex items-center gap-2 rounded-xl bg-[#021849] px-4 py-2.5 text-xs font-medium text-[#F4F7FB] transition hover:bg-[#072466] disabled:opacity-60 cursor-pointer"
        >
          <Radio className="h-3.5 w-3.5 text-[#60A5FA]" />
          {status === 'scanning' ? 'Scanning…' : 'Scan NFC Card'}
        </button>

        <button
          type="button"
          onClick={handleWrite}
          disabled={status === 'scanning' || status === 'writing'}
          className="inline-flex items-center gap-2 rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-4 py-2.5 text-xs font-semibold text-[#021849] transition hover:bg-[#EAF0F8] disabled:opacity-60 cursor-pointer"
        >
          <Wifi className="h-3.5 w-3.5 rotate-90 text-[#60A5FA]" />
          {status === 'writing' ? 'Tap card to write…' : 'Write Profile to Card'}
        </button>
      </div>

      {message && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            status === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : status === 'error'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-[#D6E0EE] bg-[#F4F7FB] text-[#021849]'
          }`}
        >
          {status === 'success' ? (
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          ) : (
            <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="break-words">{message}</p>
            {scannedUrl && scannedUrl.startsWith('http') && (
              <a
                href={scannedUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block font-semibold underline underline-offset-2"
              >
                Open scanned link
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
