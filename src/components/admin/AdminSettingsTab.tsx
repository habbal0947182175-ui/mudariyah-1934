import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { saveSiteSettings } from '../../lib/contentService';
import { formatAdminErrorAr } from '../../lib/firebase';
import { ImageFieldInput } from '../ImageFieldInput';
import { TroopEmblem } from '../TroopEmblem';
import { LIMITS } from '../../lib/validation';
import type { SiteSettings } from '../../types/content';

interface AdminSettingsTabProps {
  settings: SiteSettings;
  onSaved: () => Promise<void>;
}

export function AdminSettingsTab({ settings, onSaved }: AdminSettingsTabProps) {
  const [form, setForm] = useState<Omit<SiteSettings, 'updatedAt' | 'updatedBy'>>({
    troopName: settings.troopName,
    foundingYear: settings.foundingYear,
    heroSubtitle: settings.heroSubtitle,
    aboutText: settings.aboutText,
    logoUrl: settings.logoUrl,
    contactAddress: settings.contactAddress,
    contactPhone: settings.contactPhone,
    contactEmail: settings.contactEmail,
    facebookUrl: settings.facebookUrl,
    instagramUrl: settings.instagramUrl,
    whatsappUrl: settings.whatsappUrl,
    youtubeUrl: settings.youtubeUrl,
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setForm({
      troopName: settings.troopName,
      foundingYear: settings.foundingYear,
      heroSubtitle: settings.heroSubtitle,
      aboutText: settings.aboutText,
      logoUrl: settings.logoUrl,
      contactAddress: settings.contactAddress,
      contactPhone: settings.contactPhone,
      contactEmail: settings.contactEmail,
      facebookUrl: settings.facebookUrl,
      instagramUrl: settings.instagramUrl,
      whatsappUrl: settings.whatsappUrl,
      youtubeUrl: settings.youtubeUrl,
    });
  }, [settings]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await saveSiteSettings(form);
      await onSaved();
      setFeedback({ type: 'success', text: 'تم حفظ ونشر إعدادات الموقع والشعار بنجاح.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حفظ الإعدادات.'),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-3xl">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#8F1D24] mb-1">
          الشعار والبيانات الأساسية
        </h2>
        <p className="text-sm text-[#5C464C]">
          كل تعديل هنا يظهر مباشرةً على الصفحة الرئيسية للزوار فور الضغط على حفظ ونشر.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2.5 px-4 py-3 text-sm border ${
            feedback.type === 'success'
              ? 'bg-[#4B2672]/5 border-[#4B2672]/30 text-[#4B2672]'
              : 'bg-[#8F1D24]/5 border-[#8F1D24]/30 text-[#8F1D24]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Emblem Section */}
      <div className="bg-white border border-[#E4D5C3] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="border border-[#E4D5C3] p-3 bg-[#FFF8EF]">
            <TroopEmblem logoUrl={form.logoUrl} size="lg" />
          </div>
          <div className="flex-1 w-full">
            <ImageFieldInput
              label="شعار الفوج الرسمي"
              value={form.logoUrl}
              onChange={(logoUrl) => setForm((prev) => ({ ...prev, logoUrl }))}
              folder="logo"
              hint="يظهر شعار الفوج الرسمي المرفق افتراضيًا وكاملًا من دون قص. يمكنك استبداله هنا برفع صورة أخرى أو وضع رابط مباشر."
            />
          </div>
        </div>
      </div>

      {/* Identity & About */}
      <div className="bg-white border border-[#E4D5C3] p-6 space-y-5">
        <h3 className="font-display text-2xl font-bold text-[#24161A]">الهوية والتعريف</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="troopName" className="block text-sm font-medium text-[#24161A]">
              اسم الفوج
            </label>
            <input
              id="troopName"
              type="text"
              required
              maxLength={LIMITS.troopName}
              value={form.troopName}
              onChange={(e) => setForm((prev) => ({ ...prev, troopName: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="foundingYear" className="block text-sm font-medium text-[#24161A]">
              سنة التأسيس
            </label>
            <input
              id="foundingYear"
              type="text"
              required
              maxLength={LIMITS.foundingYear}
              value={form.foundingYear}
              onChange={(e) => setForm((prev) => ({ ...prev, foundingYear: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm tabular-nums focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="heroSubtitle" className="block text-sm font-medium text-[#24161A]">
            سطر تعريفي مختصر في الواجهة الرئيسية
          </label>
          <textarea
            id="heroSubtitle"
            rows={2}
            maxLength={LIMITS.heroSubtitle}
            value={form.heroSubtitle}
            onChange={(e) => setForm((prev) => ({ ...prev, heroSubtitle: e.target.value }))}
            placeholder="اتركه فارغًا لعرض العبارة التعريفية الأساسية فقط."
            className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="aboutText" className="block text-sm font-medium text-[#24161A]">
            نص قسم «عن الفوج»
          </label>
          <textarea
            id="aboutText"
            rows={7}
            maxLength={LIMITS.aboutText}
            value={form.aboutText}
            onChange={(e) => setForm((prev) => ({ ...prev, aboutText: e.target.value }))}
            placeholder="اكتب هنا النبذة التعريفية المعتمدة عن الفوج الأول (المضرية) في حمص..."
            className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
          />
          <p className="text-xs text-[#5C464C] tabular-nums">
            {form.aboutText.length} / {LIMITS.aboutText} حرفًا
          </p>
        </div>
      </div>

      {/* Contact & Social */}
      <div className="bg-white border border-[#E4D5C3] p-6 space-y-5">
        <h3 className="font-display text-2xl font-bold text-[#24161A]">بيانات وروابط التواصل</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="contactAddress" className="block text-sm font-medium text-[#24161A]">
              العنوان
            </label>
            <input
              id="contactAddress"
              type="text"
              maxLength={LIMITS.contactAddress}
              value={form.contactAddress}
              onChange={(e) => setForm((prev) => ({ ...prev, contactAddress: e.target.value }))}
              placeholder="مثال: حمص، ..."
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="contactPhone" className="block text-sm font-medium text-[#24161A]">
              رقم الهاتف
            </label>
            <input
              id="contactPhone"
              type="text"
              dir="ltr"
              maxLength={LIMITS.contactPhone}
              value={form.contactPhone}
              onChange={(e) => setForm((prev) => ({ ...prev, contactPhone: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm tabular-nums focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="contactEmail" className="block text-sm font-medium text-[#24161A]">
              البريد الإلكتروني
            </label>
            <input
              id="contactEmail"
              type="email"
              dir="ltr"
              maxLength={LIMITS.contactEmail}
              value={form.contactEmail}
              onChange={(e) => setForm((prev) => ({ ...prev, contactEmail: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E4D5C3]">
          <div className="space-y-1.5">
            <label htmlFor="facebookUrl" className="block text-sm font-medium text-[#24161A]">
              رابط فيسبوك
            </label>
            <input
              id="facebookUrl"
              type="url"
              dir="ltr"
              maxLength={LIMITS.socialUrl}
              value={form.facebookUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, facebookUrl: e.target.value }))}
              placeholder="https://facebook.com/..."
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="instagramUrl" className="block text-sm font-medium text-[#24161A]">
              رابط إنستغرام
            </label>
            <input
              id="instagramUrl"
              type="url"
              dir="ltr"
              maxLength={LIMITS.socialUrl}
              value={form.instagramUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, instagramUrl: e.target.value }))}
              placeholder="https://instagram.com/..."
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="whatsappUrl" className="block text-sm font-medium text-[#24161A]">
              رابط واتساب
            </label>
            <input
              id="whatsappUrl"
              type="url"
              dir="ltr"
              maxLength={LIMITS.socialUrl}
              value={form.whatsappUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, whatsappUrl: e.target.value }))}
              placeholder="https://wa.me/..."
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="youtubeUrl" className="block text-sm font-medium text-[#24161A]">
              رابط يوتيوب
            </label>
            <input
              id="youtubeUrl"
              type="url"
              dir="ltr"
              maxLength={LIMITS.socialUrl}
              value={form.youtubeUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, youtubeUrl: e.target.value }))}
              placeholder="https://youtube.com/..."
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>
        </div>
      </div>

      {feedback?.type === 'error' && (
        <div
          role="alert"
          className="flex items-center gap-2.5 px-4 py-3 text-sm border bg-[#8F1D24]/5 border-[#8F1D24]/30 text-[#8F1D24]"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      <div>
        <button
          type="submit"
          disabled={saving}
          className="px-8 py-3 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? 'جارٍ الحفظ...' : 'حفظ ونشر الإعدادات'}
        </button>
      </div>
    </form>
  );
}
