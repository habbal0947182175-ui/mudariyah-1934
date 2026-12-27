import { useState } from 'react';
import { CheckCircle2, AlertCircle, Pencil, Trash2, Plus, Eye, EyeOff } from 'lucide-react';
import {
  deleteMilestone,
  saveMilestone,
  toggleMilestoneStatus,
  type MilestoneInput,
} from '../../lib/contentService';
import { formatAdminErrorAr } from '../../lib/firebase';
import { ImageFieldInput } from '../ImageFieldInput';
import { LIMITS } from '../../lib/validation';
import type { MilestoneItem, PublishStatus } from '../../types/content';

interface AdminMilestonesTabProps {
  milestones: MilestoneItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: MilestoneInput = {
  year: '',
  sortYear: 1934,
  title: '',
  description: '',
  imageUrl: '',
  status: 'draft',
};

export function AdminMilestonesTab({ milestones, onRefresh }: AdminMilestonesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<MilestoneInput>(EMPTY_FORM);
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

  function startEdit(item: MilestoneItem) {
    setEditingId(item.id);
    setForm({
      year: item.year,
      sortYear: item.sortYear,
      title: item.title,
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
      await saveMilestone(payload, editingId ?? undefined);
      await onRefresh();
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        type: 'success',
        text:
          payload.status === 'published'
            ? 'تم حفظ ونشر المحطة التاريخية.'
            : 'تم حفظ المحطة كمسودة.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حفظ المحطة التاريخية.'),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: MilestoneItem) {
    setFeedback(null);
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await toggleMilestoneStatus(item.id, next);
      await onRefresh();
      setFeedback({
        type: 'success',
        text: next === 'published' ? 'تم نشر المحطة للزوار.' : 'تم إخفاء المحطة كمسودة.',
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
      await deleteMilestone(id);
      setConfirmDeleteId(null);
      await onRefresh();
      setFeedback({ type: 'success', text: 'تم حذف المحطة التاريخية.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حذف المحطة.'),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#8F1D24]">
            تاريخ الفوج والمحطات
          </h2>
          <p className="text-sm text-[#5C464C] mt-1 tabular-nums">
            سنة التأسيس (1934) مثبّتة تلقائيًا. المحطات المضافة: {milestones.length}
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>إضافة محطة تاريخية</span>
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
              {editingId ? 'تعديل المحطة التاريخية' : 'إضافة محطة تاريخية جديدة'}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="msYear" className="block text-sm font-medium text-[#24161A]">
                السنة / الفترة المعروضة <span className="text-[#8F1D24]">*</span>
              </label>
              <input
                id="msYear"
                type="text"
                maxLength={LIMITS.milestoneYear}
                value={form.year}
                onChange={(e) => {
                  const val = e.target.value;
                  const parsed = parseInt(val, 10);
                  setForm((prev) => ({
                    ...prev,
                    year: val,
                    sortYear: !Number.isNaN(parsed) && parsed >= 1800 && parsed <= 2200 ? parsed : prev.sortYear,
                  }));
                }}
                placeholder="مثال: 1952"
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm tabular-nums focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="msSortYear" className="block text-sm font-medium text-[#24161A]">
                سنة الترتيب الرقمية
              </label>
              <input
                id="msSortYear"
                type="number"
                min={1800}
                max={2200}
                value={form.sortYear}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, sortYear: Number(e.target.value) || 1934 }))
                }
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm tabular-nums focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="msTitle" className="block text-sm font-medium text-[#24161A]">
              عنوان المحطة <span className="text-[#8F1D24]">*</span>
            </label>
            <input
              id="msTitle"
              type="text"
              maxLength={LIMITS.milestoneTitle}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="msDesc" className="block text-sm font-medium text-[#24161A]">
              التفاصيل
            </label>
            <textarea
              id="msDesc"
              rows={4}
              maxLength={LIMITS.milestoneDescription}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <ImageFieldInput
            label="صورة أرشيفية (اختياري)"
            value={form.imageUrl}
            onChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
            folder="milestones"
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
              {saving ? 'جارٍ الحفظ...' : 'حفظ ونشر المحطة'}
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
        {milestones.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5C464C]">
            لم تُضف محطات تاريخية إضافية بعد. اضغط على «إضافة محطة تاريخية» لتوثيق مسيرة الفوج.
          </p>
        ) : (
          milestones.map((item) => (
            <div
              key={item.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-[#5C464C] tabular-nums">
                  {item.status === 'published' ? 'منشورة' : 'مسودة'} · السنة: {item.year}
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E4D5C3] hover:bg-[#F7EEE2] cursor-pointer"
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
