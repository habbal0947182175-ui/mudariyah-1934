// Pure client-side image compressor for reliable, instant Firestore storage
// (avoids requiring separate Firebase Storage bucket setup/rules).

const MAX_DATA_URL_LENGTH = 450_000; // ~335 KB binary, safely below Firestore 1 MB limit

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذّر قراءة ملف الصورة.'));
      }
    };
    reader.onerror = () => reject(new Error('تعذّر قراءة ملف الصورة.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذّر معالجة الصورة المختارة. تأكد أنها صورة صالحة.'));
    img.src = src;
  });
}

function isAllowedRasterDataUrl(url: string): boolean {
  return (
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/png;base64,') ||
    url.startsWith('data:image/webp;base64,')
  );
}

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
const HEIC_EXT_REGEX = /\.(heic|heif)$/i;

export async function compressImageForUpload(
  file: File,
  folder: 'logo' | 'posts' | 'activities' | 'gallery' | 'milestones'
): Promise<string> {
  const mime = (file.type || '').toLowerCase();
  const name = file.name || '';

  if (mime === 'image/svg+xml' || /\.svg$/i.test(name)) {
    throw new Error('يرجى استخدام صورة بصيغة PNG أو JPG أو WebP (ملفات SVG غير مدعومة).');
  }
  if (mime === 'image/heic' || mime === 'image/heif' || HEIC_EXT_REGEX.test(name)) {
    throw new Error('صيغة HEIC غير مدعومة للرفع المباشر. يرجى حفظ الصورة بصيغة JPG أو PNG ثم المحاولة مجددًا.');
  }
  if (!mime.startsWith('image/') && !IMAGE_EXT_REGEX.test(name)) {
    throw new Error('يرجى اختيار ملف صورة صالح (JPG أو PNG أو WebP).');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('حجم ملف الصورة كبير جدًا (الحد الأقصى 20 ميغابايت قبل الضغط).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const isLogo = folder === 'logo';
  const rawIsSafeAndFits = isAllowedRasterDataUrl(rawDataUrl) && rawDataUrl.length <= MAX_DATA_URL_LENGTH;

  // Keep crisp small transparent PNG logos directly
  if (isLogo && (mime === 'image/png' || /\.png$/i.test(name)) && rawIsSafeAndFits) {
    return rawDataUrl;
  }

  let img: HTMLImageElement;
  try {
    img = await loadImage(rawDataUrl);
  } catch {
    if (rawIsSafeAndFits) {
      return rawDataUrl;
    }
    throw new Error('تعذّر معالجة الصورة المختارة. تأكد أنها بصيغة JPG أو PNG أو WebP.');
  }

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) {
    if (rawIsSafeAndFits) return rawDataUrl;
    throw new Error('تعذّر قراءة أبعاد الصورة.');
  }

  // Try progressively smaller sizes and qualities until safely under Firestore limit
  const attempts: Array<{ maxDim: number; mime: string; quality: number }> = isLogo
    ? [
        { maxDim: 512, mime: 'image/png', quality: 0.92 },
        { maxDim: 512, mime: 'image/webp', quality: 0.85 },
        { maxDim: 420, mime: 'image/jpeg', quality: 0.82 },
        { maxDim: 320, mime: 'image/jpeg', quality: 0.72 },
        { maxDim: 240, mime: 'image/jpeg', quality: 0.62 },
      ]
    : [
        { maxDim: 1200, mime: 'image/webp', quality: 0.8 },
        { maxDim: 1000, mime: 'image/jpeg', quality: 0.78 },
        { maxDim: 840, mime: 'image/jpeg', quality: 0.72 },
        { maxDim: 680, mime: 'image/jpeg', quality: 0.62 },
        { maxDim: 540, mime: 'image/jpeg', quality: 0.55 },
        { maxDim: 420, mime: 'image/jpeg', quality: 0.48 },
        { maxDim: 340, mime: 'image/jpeg', quality: 0.4 },
      ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (rawIsSafeAndFits) return rawDataUrl;
    throw new Error('تعذّر تهيئة معالج الصور في المتصفح.');
  }

  for (const attempt of attempts) {
    const scale = Math.min(1, attempt.maxDim / Math.max(naturalW, naturalH));
    const width = Math.max(1, Math.round(naturalW * scale));
    const height = Math.max(1, Math.round(naturalH * scale));
    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);
    if (attempt.mime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    try {
      const out = canvas.toDataURL(attempt.mime, attempt.quality);
      if (isAllowedRasterDataUrl(out) && out.length <= MAX_DATA_URL_LENGTH) {
        return out;
      }
    } catch {
      // continue to next attempt
    }
  }

  if (rawIsSafeAndFits) {
    return rawDataUrl;
  }

  throw new Error('الصورة كبيرة جدًا بعد الضغط. يرجى اختيار صورة أصغر أو لصق رابطها المباشر.');
}
