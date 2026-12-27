import { useId, useRef, useState } from 'react';
import { CheckCircle2, Upload, X } from 'lucide-react';
import { uploadImageAsset } from '../lib/contentService';
import { isRasterDataUrl } from '../lib/validation';
import { ResilientImage } from './ResilientImage';

interface ImageFieldInputProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: 'logo' | 'posts' | 'activities' | 'gallery' | 'milestones';
  required?: boolean;
  hint?: string;
}

export function ImageFieldInput({
  label,
  value,
  onChange,
  folder,
  required = false,
  hint,
}: ImageFieldInputProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const isUploadedFile = isRasterDataUrl(value);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadImageAsset(file, folder);
      onChange(url);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'تعذّر تجهيز الصورة.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-medium text-[#24161A]">
          {label}
          {required && <span className="text-[#8F1D24] mr-1">*</span>}
        </label>
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleFileSelect}
            className="sr-only"
          />
          <label
            htmlFor={inputId}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#4B2672] text-[#FFF8EF] hover:bg-[#371A56] transition-colors cursor-pointer select-none ${
              uploading ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {uploading ? 'جارٍ تجهيز الصورة...' : isUploadedFile ? 'تغيير الصورة' : 'رفع من الجهاز'}
            </span>
          </label>
          {value.trim() && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="إزالة الصورة"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#8F1D24] border border-[#8F1D24]/25 hover:bg-[#8F1D24]/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مسح</span>
            </button>
          )}
        </div>
      </div>

      {isUploadedFile ? (
        <div className="flex items-center gap-2 px-3.5 py-2.5 bg-[#4B2672]/5 border border-[#4B2672]/25 text-xs text-[#4B2672]">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>تم رفع الصورة وضغطها بنجاح — اضغط «حفظ ونشر» لتثبيتها على الموقع.</span>
        </div>
      ) : (
        <input
          type="url"
          dir="ltr"
          value={value}
          onChange={(e) => {
            setUploadError(null);
            onChange(e.target.value);
          }}
          placeholder="أو الصق رابط صورة مباشر https://..."
          className="w-full px-3.5 py-2.5 bg-white border border-[#E4D5C3] text-sm text-[#24161A] placeholder:text-[#5C464C]/55 focus:outline-none focus:border-[#8F1D24]"
        />
      )}

      {hint && <p className="text-xs text-[#5C464C] leading-relaxed">{hint}</p>}
      {uploadError && (
        <p className="text-xs text-[#8F1D24] bg-[#8F1D24]/5 border border-[#8F1D24]/25 px-3 py-2 leading-relaxed">
          {uploadError}
        </p>
      )}

      {value.trim() && (
        <div className="bg-white border border-[#E4D5C3] p-2 inline-flex items-center justify-center max-w-xs">
          <ResilientImage
            src={value}
            alt={label}
            fit="contain"
            className="max-h-40 w-auto"
          />
        </div>
      )}
    </div>
  );
}
