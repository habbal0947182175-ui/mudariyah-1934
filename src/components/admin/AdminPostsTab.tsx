import { useState } from 'react';
import { CheckCircle2, AlertCircle, Pencil, Trash2, Plus, Eye, EyeOff } from 'lucide-react';
import { deletePost, savePost, togglePostStatus, type PostInput } from '../../lib/contentService';
import { formatAdminErrorAr } from '../../lib/firebase';
import { ImageFieldInput } from '../ImageFieldInput';
import { LIMITS } from '../../lib/validation';
import type { PostItem, PublishStatus } from '../../types/content';

interface AdminPostsTabProps {
  posts: PostItem[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: PostInput = {
  title: '',
  summary: '',
  content: '',
  category: '',
  dateLabel: '',
  imageUrl: '',
  status: 'draft',
};

export function AdminPostsTab({ posts, onRefresh }: AdminPostsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<PostInput>(EMPTY_FORM);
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

  function startEdit(item: PostItem) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      summary: item.summary,
      content: item.content,
      category: item.category,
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
      await savePost(payload, editingId ?? undefined);
      await onRefresh();
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        type: 'success',
        text:
          payload.status === 'published'
            ? 'تم حفظ ونشر الخبر على الموقع.'
            : 'تم حفظ الخبر كمسودة خاصة في لوحة الإدارة.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حفظ المنشور.'),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: PostItem) {
    setFeedback(null);
    const next: PublishStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await togglePostStatus(item.id, next);
      await onRefresh();
      setFeedback({
        type: 'success',
        text: next === 'published' ? 'تم نشر المنشور للزوار.' : 'تم إخفاء المنشور وتحويله لمسودة.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر تحديث حالة النشر.'),
      });
    }
  }

  async function handleDelete(id: string) {
    setFeedback(null);
    try {
      await deletePost(id);
      setConfirmDeleteId(null);
      await onRefresh();
      setFeedback({ type: 'success', text: 'تم حذف المنشور.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حذف المنشور.'),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#8F1D24]">
            الأخبار والمنشورات
          </h2>
          <p className="text-sm text-[#5C464C] mt-1 tabular-nums">
            إجمالي العناصر: {posts.length} · المنشورة:{' '}
            {posts.filter((p) => p.status === 'published').length}
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>إضافة خبر جديد</span>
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
              {editingId ? 'تعديل المنشور' : 'إنشاء خبر أو منشور جديد'}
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
            <label htmlFor="postTitle" className="block text-sm font-medium text-[#24161A]">
              العنوان <span className="text-[#8F1D24]">*</span>
            </label>
            <input
              id="postTitle"
              type="text"
              maxLength={LIMITS.postTitle}
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="postCategory" className="block text-sm font-medium text-[#24161A]">
                التصنيف
              </label>
              <input
                id="postCategory"
                type="text"
                maxLength={LIMITS.postCategory}
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                placeholder="مثال: أخبار، بيان، إعلان"
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="postDate" className="block text-sm font-medium text-[#24161A]">
                التاريخ المعروض
              </label>
              <input
                id="postDate"
                type="text"
                maxLength={LIMITS.postDateLabel}
                value={form.dateLabel}
                onChange={(e) => setForm((prev) => ({ ...prev, dateLabel: e.target.value }))}
                placeholder="مثال: 15 كانون الثاني 2026"
                className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="postSummary" className="block text-sm font-medium text-[#24161A]">
              ملخص قصير (اختياري)
            </label>
            <textarea
              id="postSummary"
              rows={2}
              maxLength={LIMITS.postSummary}
              value={form.summary}
              onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="postContent" className="block text-sm font-medium text-[#24161A]">
              النص الكامل <span className="text-[#8F1D24]">*</span>
            </label>
            <textarea
              id="postContent"
              rows={6}
              maxLength={LIMITS.postContent}
              value={form.content}
              onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm leading-relaxed focus:outline-none focus:border-[#8F1D24]"
            />
          </div>

          <ImageFieldInput
            label="صورة المنشور (اختياري)"
            value={form.imageUrl}
            onChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
            folder="posts"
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
        {posts.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5C464C]">
            لا توجد أخبار أو منشورات مضافة بعد. اضغط على «إضافة خبر جديد» للبدء.
          </p>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-[#5C464C] tabular-nums">
                  {post.status === 'published' ? 'منشور للزوار' : 'مسودة (مخفي عن الزوار)'}
                  {post.category && ` · ${post.category}`}
                  {post.dateLabel && ` · ${post.dateLabel}`}
                </p>
                <h3 className="font-display text-xl font-bold text-[#24161A] truncate">
                  {post.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggle(post)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#4B2672]/30 text-[#4B2672] hover:bg-[#4B2672] hover:text-[#FFF8EF] transition-colors cursor-pointer"
                >
                  {post.status === 'published' ? (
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
                  onClick={() => startEdit(post)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E4D5C3] text-[#24161A] hover:bg-[#F7EEE2] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تعديل</span>
                </button>
                {confirmDeleteId === post.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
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
                    onClick={() => setConfirmDeleteId(post.id)}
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
