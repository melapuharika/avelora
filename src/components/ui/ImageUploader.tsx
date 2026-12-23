import React, { useRef, useState } from 'react';
import { Crop, Trash2, Upload } from 'lucide-react';
import { api } from '@/lib/api';

interface ImageUploaderProps {
  label: string;
  value?: string;
  onChange: (dataUrl: string | undefined, assetId?: string) => void;
  helperText?: string;
}

const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  label,
  value,
  onChange,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Explicit user-initiated crop state
  const [cropOpen, setCropOpen] = useState(false);
  const [cropScale, setCropScale] = useState(1);
  const [cropOffsetX, setCropOffsetX] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);

  const handleFile = async (file: File) => {
    setError(null);
    if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
      setError('Please upload a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('Image must be 2 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });

      const base64 = dataUrl.split(',')[1] ?? '';
      const uploaded = await api.assets.upload({
        filename: file.name,
        mimeType: file.type as 'image/png' | 'image/jpeg' | 'image/webp',
        dataBase64: base64,
      });

      // Preserve original image untouched
      onChange(dataUrl, uploaded.assetId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const applyConfirmedCrop = async () => {
    if (!value) return;
    const img = new Image();
    img.src = value;
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
    });

    const size = Math.min(img.width, img.height);
    const cropSize = size / cropScale;
    const sx = Math.max(0, Math.min(img.width - cropSize, (img.width - cropSize) / 2 + cropOffsetX));
    const sy = Math.max(0, Math.min(img.height - cropSize, (img.height - cropSize) / 2 + cropOffsetY));

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(cropSize);
    canvas.height = Math.round(cropSize);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, canvas.width, canvas.height);
      const croppedDataUrl = canvas.toDataURL('image/png');
      const base64 = croppedDataUrl.split(',')[1] ?? '';
      try {
        const uploaded = await api.assets.upload({
          filename: 'cropped-image.png',
          mimeType: 'image/png',
          dataBase64: base64,
        });
        onChange(croppedDataUrl, uploaded.assetId);
      } catch {
        onChange(croppedDataUrl);
      }
    }
    setCropOpen(false);
  };

  return (
    <div>
      <span className="block text-xs font-medium">{label}</span>
      {helperText && (
        <p className="mt-0.5 text-[11px] text-charcoal-500 dark:text-beige-300">{helperText}</p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-4">
        {value ? (
          <div className="relative h-24 w-24 overflow-hidden rounded-xl border border-beige-200 bg-ivory-100 dark:border-navy-700 dark:bg-navy-800">
            <img
              src={value}
              alt={label}
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-xl border border-dashed border-beige-300 bg-ivory-50 text-xs text-charcoal-500 dark:border-navy-700 dark:bg-navy-900">
            No image
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="avelora-btn-secondary px-3.5 py-2 text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading...' : value ? 'Replace Original' : 'Upload Image'}
          </button>

          {value && (
            <>
              <button
                type="button"
                onClick={() => {
                  setCropScale(1);
                  setCropOffsetX(0);
                  setCropOffsetY(0);
                  setCropOpen(true);
                }}
                className="avelora-btn-secondary px-3.5 py-2 text-xs"
              >
                <Crop className="h-3.5 w-3.5" />
                Crop (Optional)
              </button>
              <button
                type="button"
                onClick={() => onChange(undefined, undefined)}
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </>
          )}
        </div>
      </div>

      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}

      {cropOpen && value && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
        >
          <div className="avelora-card w-full max-w-md p-6">
            <h3 className="font-display text-base font-semibold">Crop Preview (Optional)</h3>
            <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
              Your original image is never altered without your confirmation.
            </p>

            <div className="mt-4 flex justify-center">
              <div className="relative h-48 w-48 overflow-hidden rounded-xl border border-beige-300 bg-ivory-100 dark:border-navy-700 dark:bg-navy-800">
                <img
                  src={value}
                  alt="Crop preview"
                  className="h-full w-full object-contain transition-transform"
                  style={{
                    transform: `scale(${cropScale}) translate(${cropOffsetX}px, ${cropOffsetY}px)`,
                  }}
                />
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <label className="block">
                Zoom ({cropScale.toFixed(1)}x)
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.1}
                  value={cropScale}
                  onChange={(e) => setCropScale(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label className="block">
                Horizontal Offset
                <input
                  type="range"
                  min={-80}
                  max={80}
                  step={5}
                  value={cropOffsetX}
                  onChange={(e) => setCropOffsetX(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label className="block">
                Vertical Offset
                <input
                  type="range"
                  min={-80}
                  max={80}
                  step={5}
                  value={cropOffsetY}
                  onChange={(e) => setCropOffsetY(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setCropOpen(false)} className="avelora-btn-secondary text-xs">
                Cancel
              </button>
              <button type="button" onClick={() => void applyConfirmedCrop()} className="avelora-btn-primary text-xs">
                Confirm Crop
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
