import { useState } from 'react';
import { CheckCircle2, AlertCircle, Pencil, Trash2, Plus, Eye, EyeOff } from 'lucide-react';
import {
  deleteGalleryPhoto,
  saveGalleryPhoto,
  toggleGalleryStatus,
  type GalleryInput,
} from '../../lib/contentService';
import { formatAdminErrorAr } from '../../lib/firebase';
import { ImageFieldInput } from '../ImageFieldInput';
import { ResilientImage } from '../ResilientImage';
import { LIMITS } from '../../lib/validation';
import type { GalleryPhotoItem, PublishStatus } from '../../types/content';

interface AdminGalleryTabProps {
  photos: GalleryPhotoItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: GalleryInput = {
  title: '',
  caption: '',
  dateLabel: '',
  imageUrl: '',
  status: 'draft',
};

export function AdminGalleryTab({ photos, onRefresh }: AdminGalleryTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<GalleryInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  function startNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setFeedback(null);
  }

  function startEdit(item: GalleryPhotoItem) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      caption: item.caption,
      dateLabel: item.dateLabel,
      imageUrl: item.imageUrl,
      status: item.status,
    });
    setShowForm(true);
    setFeedback(null);
  }

  async function handleSave(statusOverride?: PublishStatus) {
    setSaving(true);
    setFeedback(null);
    try {
      const payload = statusOverride ? { ...form, status: statusOverride } : form;
      await saveGalleryPhoto(payload, editingId ?? undefined);
      await onRefresh();
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        type: 'success',
        text:
          payload.status === 'published'
            ? 'تمت إضافة ونشر الصورة في المعرض.'
            : 'تم حفظ الصورة كمسودة.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حفظ الصورة.'),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: GalleryPhotoItem) {
    setFeedback(null);
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await toggleGalleryStatus(item.id, next);
      await onRefresh();
      setFeedback({
        type: 'success',
        text: next === 'published' ? 'تم نشر الصورة للزوار.' : 'تم إخفاء الصورة كمسودة.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر تحديث الحالة.'),
      });
    }
  }

  async function handleDelete(id: string) {
    setFeedback(null);
    try {
      await deleteGalleryPhoto(id);
      setConfirmDeleteId(null);
      await onRefresh();
      setFeedback({ type: 'success', text: 'تم حذف الصورة من المعرض.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حذف الصورة.'),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#8F1D24]">معرض الصور</h2>
          <p className="text-sm text-[#5C464C] mt-1 tabular-nums">
            إجمالي الصور: {photos.length} · المنشورة:{' '}
            {photos.filter((p) => p.status === 'published').length}
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>إضافة صورة</span>
          </button>
        )}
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

      {showForm && (
        <div className="bg-white border border-[#E4D5C3] p-6 space-y-5 max-w-3xl">
          <div className="flex items-center justify-between border-b border-[#E4D5C3] pb-3">
            <h3 className="font-display text-2xl font-bold text-[#24161A]">
              {editingId ? 'تعديل الصورة' : 'إضافة صورة جديدة للمعرض'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="text-sm text-[#5C464C] hover:text-[#8F1D24] cursor-pointer"
            >
              إلغاء
            </button>
          </div>

          <ImageFieldInput
            label="الصورة"
            value={form.imageUrl}
            onChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
            folder="gallery"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="photoTitle" className="block text-sm font-medium text-[#24161A]">
                عنوان الصورة <span className="text-[#8F1D24]">*</span>
              </label>
              <input
                id="photoTitle"
                type="text"
                maxLength={LIMITS.galleryTitle}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="photoDate" className="block text-sm font-medium text-[#24161A]">
                التاريخ أو السنة
              </label>
              <input
                id="photoDate"
                type="text"
                maxLength={LIMITS.galleryDateLabel}
                value={form.dateLabel}
                onChange={(e) => setForm((prev) => ({ ...prev, dateLabel: e.target.value }))}
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm tabular-nums focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="photoCaption" className="block text-sm font-medium text-[#24161A]">
              وصف الصورة (اختياري)
            </label>
            <textarea
              id="photoCaption"
              rows={2}
              maxLength={LIMITS.galleryCaption}
              value={form.caption}
              onChange={(e) => setForm((prev) => ({ ...prev, caption: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
            />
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

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#E4D5C3]">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('published')}
              className="px-6 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'جارٍ الحفظ...' : 'حفظ ونشر في المعرض'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-6 py-2.5 border border-[#4B2672]/40 text-[#4B2672] text-sm font-medium hover:bg-[#4B2672] hover:text-[#FFF8EF] cursor-pointer disabled:opacity-60"
            >
              حفظ كمسودة
            </button>
          </div>
        </div>
      )}

      {photos.length === 0 ? (
        <div className="bg-white border border-[#E4D5C3] p-8 text-center text-sm text-[#5C464C]">
          لا توجد صور في المعرض بعد. اضغط على «إضافة صورة» للبدء.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo) => (
            <div key={photo.id} className="bg-white border border-[#E4D5C3] flex flex-col">
              <div className="aspect-[4/3] bg-[#F7EEE2] border-b border-[#E4D5C3]">
                <ResilientImage
                  src={photo.imageUrl}
                  alt={photo.title}
                  className="w-full h-full"
                />
              </div>
              <div className="p-4 flex flex-col flex-1 gap-2">
                <p className="text-xs text-[#5C464C] tabular-nums">
                  {photo.status === 'published' ? 'منشورة' : 'مسودة'}
                  {photo.dateLabel && ` · ${photo.dateLabel}`}
                </p>
                <h3 className="font-display text-lg font-bold text-[#24161A] truncate">
                  {photo.title}
                </h3>
                <div className="mt-auto pt-3 border-t border-[#E4D5C3]/70 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggle(photo)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#4B2672]/30 text-[#4B2672] hover:bg-[#4B2672] hover:text-[#FFF8EF] cursor-pointer"
                  >
                    {photo.status === 'published' ? (
                      <>
                        <EyeOff className="w-3 h-3" aria-hidden="true" />
                        <span>إخفاء</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        <span>نشر</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(photo)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E4D5C3] hover:bg-[#F7EEE2] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    <span>تعديل</span>
                  </button>
                  {confirmDeleteId === photo.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDelete(photo.id)}
                        className="px-2.5 py-1 text-xs bg-[#8F1D24] text-[#FFF8EF] cursor-pointer"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1 text-xs border border-[#E4D5C3] cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(photo.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#8F1D24]/25 text-[#8F1D24] hover:bg-[#8F1D24]/5 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
