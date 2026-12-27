import { useState } from 'react';
import { CheckCircle2, AlertCircle, Pencil, Trash2, Plus, Eye, EyeOff } from 'lucide-react';
import {
  deleteActivity,
  saveActivity,
  toggleActivityStatus,
  type ActivityInput,
} from '../../lib/contentService';
import { formatAdminErrorAr } from '../../lib/firebase';
import { ImageFieldInput } from '../ImageFieldInput';
import { LIMITS } from '../../lib/validation';
import type { ActivityItem, PublishStatus } from '../../types/content';

interface AdminActivitiesTabProps {
  activities: ActivityItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: ActivityInput = {
  title: '',
  category: '',
  dateLabel: '',
  location: '',
  summary: '',
  description: '',
  imageUrl: '',
  status: 'draft',
};

export function AdminActivitiesTab({ activities, onRefresh }: AdminActivitiesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ActivityInput>(EMPTY_FORM);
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

  function startEdit(item: ActivityItem) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category,
      dateLabel: item.dateLabel,
      location: item.location,
      summary: item.summary,
      description: item.description,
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
      await saveActivity(payload, editingId ?? undefined);
      await onRefresh();
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        type: 'success',
        text:
          payload.status === 'published'
            ? 'تم حفظ ونشر النشاط على الموقع.'
            : 'تم حفظ النشاط كمسودة.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حفظ النشاط.'),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: ActivityItem) {
    setFeedback(null);
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await toggleActivityStatus(item.id, next);
      await onRefresh();
      setFeedback({
        type: 'success',
        text: next === 'published' ? 'تم نشر النشاط للزوار.' : 'تم تحويل النشاط لمسودة.',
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
      await deleteActivity(id);
      setConfirmDeleteId(null);
      await onRefresh();
      setFeedback({ type: 'success', text: 'تم حذف النشاط.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حذف النشاط.'),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#8F1D24]">أنشطة الفوج</h2>
          <p className="text-sm text-[#5C464C] mt-1 tabular-nums">
            إجمالي الأنشطة: {activities.length} · المنشورة:{' '}
            {activities.filter((a) => a.status === 'published').length}
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>إضافة نشاط جديد</span>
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
              {editingId ? 'تعديل النشاط' : 'إضافة نشاط جديد'}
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

          <div className="space-y-1.5">
            <label htmlFor="actTitle" className="block text-sm font-medium text-[#24161A]">
              اسم النشاط <span className="text-[#8F1D24]">*</span>
            </label>
            <input
              id="actTitle"
              type="text"
              maxLength={LIMITS.activityTitle}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="actCategory" className="block text-sm font-medium text-[#24161A]">
                النوع / الفئة
              </label>
              <input
                id="actCategory"
                type="text"
                maxLength={LIMITS.activityCategory}
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                placeholder="مثال: كشفي، مخيم، تطوع"
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="actDate" className="block text-sm font-medium text-[#24161A]">
                التاريخ
              </label>
              <input
                id="actDate"
                type="text"
                maxLength={LIMITS.activityDateLabel}
                value={form.dateLabel}
                onChange={(e) => setForm((prev) => ({ ...prev, dateLabel: e.target.value }))}
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="actLocation" className="block text-sm font-medium text-[#24161A]">
                المكان
              </label>
              <input
                id="actLocation"
                type="text"
                maxLength={LIMITS.activityLocation}
                value={form.location}
                onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="actSummary" className="block text-sm font-medium text-[#24161A]">
              نبذة مختصرة
            </label>
            <textarea
              id="actSummary"
              rows={2}
              maxLength={LIMITS.activitySummary}
              value={form.summary}
              onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="actDesc" className="block text-sm font-medium text-[#24161A]">
              التفاصيل الكاملة
            </label>
            <textarea
              id="actDesc"
              rows={5}
              maxLength={LIMITS.activityDescription}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <ImageFieldInput
            label="صورة النشاط (اختياري)"
            value={form.imageUrl}
            onChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
            folder="activities"
          />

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
              {saving ? 'جارٍ الحفظ...' : 'حفظ ونشر على الموقع'}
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

      <div className="bg-white border border-[#E4D5C3] divide-y divide-[#E4D5C3]">
        {activities.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5C464C]">
            لا توجد أنشطة مضافة بعد. اضغط على «إضافة نشاط جديد» للبدء.
          </p>
        ) : (
          activities.map((item) => (
            <div
              key={item.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-[#5C464C] tabular-nums">
                  {item.status === 'published' ? 'منشور للزوار' : 'مسودة (مخفي عن الزوار)'}
                  {item.category && ` · ${item.category}`}
                  {item.dateLabel && ` · ${item.dateLabel}`}
                  {item.location && ` · ${item.location}`}
                </p>
                <h3 className="font-display text-xl font-bold text-[#24161A] truncate">
                  {item.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggle(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#4B2672]/30 text-[#4B2672] hover:bg-[#4B2672] hover:text-[#FFF8EF] cursor-pointer"
                >
                  {item.status === 'published' ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>إلغاء النشر</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>نشر الآن</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E4D5C3] text-[#24161A] hover:bg-[#F7EEE2] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تعديل</span>
                </button>
                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#8F1D24] text-[#FFF8EF] cursor-pointer"
                    >
                      تأكيد الحذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3 py-1.5 text-xs border border-[#E4D5C3] cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#8F1D24]/25 text-[#8F1D24] hover:bg-[#8F1D24]/5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>حذف</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
