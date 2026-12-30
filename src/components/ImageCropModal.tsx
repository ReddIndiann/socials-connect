import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Move, X, ZoomIn, ZoomOut } from 'lucide-react';

export type CropTarget = 'avatar' | 'cover';

export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) {
    return 'Please choose an image file (JPG, PNG, or WebP).';
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return 'Image is too large. Please pick a file under 10 MB.';
  }
  return null;
}

export function readImageFileForCrop(file: File): Promise<{ src: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const validationError = validateImageFile(file);
    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read the selected image.'));
        return;
      }
      const src = reader.result;
      const img = new Image();
      img.onload = () => {
        if (!img.naturalWidth || !img.naturalHeight) {
          reject(new Error('Could not decode this image. Try JPG, PNG, or WebP.'));
          return;
        }
        resolve({ src, width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => {
        reject(new Error('Unsupported image format (such as HEIC). Please try JPG, PNG, or WebP.'));
      };
      img.src = src;
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export function getInitials(name?: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface ImageCropModalProps {
  imageSrc: string;
  naturalWidth: number;
  naturalHeight: number;
  target: CropTarget;
  onCancel: () => void;
  onConfirm: (dataUrl: string) => void;
}

export function ImageCropModal({
  imageSrc,
  naturalWidth,
  naturalHeight,
  target,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const isAvatar = target === 'avatar';
  // Viewport dimensions in CSS px
  const frameWidth = isAvatar ? 280 : 340;
  const frameHeight = isAvatar ? 280 : 170;

  // Base scale so image always covers the crop viewport at zoom = 1
  const baseScale = Math.max(frameWidth / naturalWidth, frameHeight / naturalHeight);

  const [zoom, setZoom] = useState(1);
  // Default slightly upward bias for portraits so faces/heads stay framed nicely
  const initialMaxOffsetY = Math.max(0, (naturalHeight * baseScale - frameHeight) / 2);
  const [offset, setOffset] = useState<{ x: number; y: number }>(() => ({
    x: 0,
    y: isAvatar ? Math.min(initialMaxOffsetY, initialMaxOffsetY * 0.25) : 0,
  }));
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const dragStartRef = useRef<{ pointerX: number; pointerY: number; startX: number; startY: number } | null>(
    null
  );

  const clampOffset = (x: number, y: number, currentZoom: number) => {
    const renderedW = naturalWidth * baseScale * currentZoom;
    const renderedH = naturalHeight * baseScale * currentZoom;
    const maxX = Math.max(0, (renderedW - frameWidth) / 2);
    const maxY = Math.max(0, (renderedH - frameHeight) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom));
  }, [zoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(clampOffset(dragStartRef.current.startX + dx, dragStartRef.current.startY + dy, zoom));
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleApply = () => {
    setSaving(true);
    const img = new Image();
    img.onload = () => {
      const outW = isAvatar ? 512 : 1200;
      const outH = isAvatar ? 512 : 600;
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setSaving(false);
        return;
      }

      const scale = baseScale * zoom;
      const renderedW = naturalWidth * scale;
      const renderedH = naturalHeight * scale;

      // Top-left of the image inside the frame coordinate space
      const imgLeft = (frameWidth - renderedW) / 2 + offset.x;
      const imgTop = (frameHeight - renderedH) / 2 + offset.y;

      // Source rectangle in original image pixels
      const sx = Math.max(0, -imgLeft / scale);
      const sy = Math.max(0, -imgTop / scale);
      const sw = Math.min(naturalWidth - sx, frameWidth / scale);
      const sh = Math.min(naturalHeight - sy, frameHeight / scale);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

      const maxBytes = isAvatar ? 220_000 : 340_000;
      let quality = 0.82;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > maxBytes && quality > 0.45) {
        quality = Math.max(0.45, +(quality - 0.1).toFixed(2));
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      setSaving(false);
      onConfirm(dataUrl);
    };
    img.onerror = () => setSaving(false);
    img.src = imageSrc;
  };

  const renderedW = naturalWidth * baseScale * zoom;
  const renderedH = naturalHeight * baseScale * zoom;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isAvatar ? 'Adjust profile photo' : 'Adjust cover photo'}
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0f172a]">
              {isAvatar ? 'Adjust Profile Photo' : 'Adjust Cover Photo'}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <Move className="h-3 w-3" />
              Drag to reposition, zoom to frame
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close cropper"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Crop Frame */}
        <div className="flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: frameWidth, height: frameHeight }}
            className={`relative overflow-hidden bg-slate-900 select-none touch-none ${
              isAvatar ? 'rounded-2xl' : 'rounded-xl'
            } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
            <img
              src={imageSrc}
              alt="Crop preview"
              draggable={false}
              style={{
                width: renderedW,
                height: renderedH,
                left: (frameWidth - renderedW) / 2 + offset.x,
                top: (frameHeight - renderedH) / 2 + offset.y,
              }}
              className="pointer-events-none absolute max-w-none"
            />

            {/* Subtle visual guide overlay */}
            {isAvatar ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/30"
              >
                <div className="h-full w-full rounded-full border-2 border-dashed border-white/60 shadow-[0_0_0_999px_rgba(15,23,42,0.35)]" />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl border-2 border-dashed border-white/60"
              />
            )}
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0f172a] cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom level"
            className="h-1.5 flex-1 accent-[#0f172a] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0f172a] cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e293b] disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            Use Photo
          </button>
        </div>
      </div>
    </div>
  );
}
