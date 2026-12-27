import { useEffect, useState } from 'react';
import { Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { addAdminMember, fetchAdmins, removeAdminMember } from '../../lib/contentService';
import { formatAdminErrorAr } from '../../lib/firebase';
import type { AdminMemberItem } from '../../types/content';
import { PRIMARY_ADMIN_EMAIL } from '../../types/content';

export function AdminAdminsTab() {
  const [admins, setAdmins] = useState<AdminMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uidInput, setUidInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  async function load() {
    setLoading(true);
    try {
      const items = await fetchAdmins();
      setAdmins(items);
    } catch {
      setFeedback({ type: 'error', text: 'تعذّر تحميل قائمة المدراء المصرّح لهم.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await addAdminMember(uidInput, labelInput);
      setUidInput('');
      setLabelInput('');
      await load();
      setFeedback({ type: 'success', text: 'تمت إضافة المدير المصرّح له بنجاح.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر إضافة المدير.'),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    setFeedback(null);
    try {
      await removeAdminMember(id);
      setConfirmDeleteId(null);
      await load();
      setFeedback({ type: 'success', text: 'تمت إزالة صلاحية الإدارة لهذا الحساب.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حذف المدير.'),
      });
    }
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#8F1D24] mb-1">
          المدراء المصرّح لهم
        </h2>
        <p className="text-sm text-[#5C464C] leading-relaxed">
          الحساب الرئيسي المعتمد تلقائيًا هو:{' '}
          <span dir="ltr" className="font-medium text-[#24161A]">
            {PRIMARY_ADMIN_EMAIL}
          </span>
          . يمكنك هنا منح صلاحية الإدارة لقائد آخر عبر إدخال معرّف حسابه في Firebase (UID).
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

      <form onSubmit={handleAdd} className="bg-white border border-[#E4D5C3] p-6 space-y-4">
        <h3 className="font-display text-xl font-bold text-[#24161A]">إضافة مدير جديد</h3>
        <div className="space-y-1.5">
          <label htmlFor="adminLabel" className="block text-sm font-medium text-[#24161A]">
            الاسم التوضيحي
          </label>
          <input
            id="adminLabel"
            type="text"
            required
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="مثال: مسؤول الإعلام في الفوج"
            className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="adminUid" className="block text-sm font-medium text-[#24161A]">
            معرّف المستخدم (UID)
          </label>
          <input
            id="adminUid"
            type="text"
            dir="ltr"
            required
            value={uidInput}
            onChange={(e) => setUidInput(e.target.value)}
            placeholder="Firebase Auth UID"
            className="w-full px-3.5 py-2.5 bg-[#FFF8EF]/50 border border-[#E4D5C3] text-sm focus:outline-none focus:border-[#8F1D24]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-[#4B2672] text-[#FFF8EF] text-sm font-medium hover:bg-[#371A56] transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? 'جارٍ الإضافة...' : 'منح صلاحية الإدارة'}
        </button>
      </form>

      <div className="bg-white border border-[#E4D5C3] divide-y divide-[#E4D5C3]">
        <div className="px-5 py-3.5 bg-[#F7EEE2]/60 text-xs font-medium text-[#5C464C]">
          المدراء المضافون ({admins.length})
        </div>
        {loading ? (
          <p className="px-5 py-6 text-sm text-[#5C464C]">جارٍ التحميل...</p>
        ) : admins.length === 0 ? (
          <p className="px-5 py-6 text-sm text-[#5C464C]">
            لا يوجد مدراء إضافيون حاليًا — الحساب الرئيسي فقط يمتلك صلاحية التعديل.
          </p>
        ) : (
          admins.map((member) => (
            <div key={member.id} className="px-5 py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#24161A]">{member.label}</p>
                <p dir="ltr" className="text-xs text-[#5C464C] truncate">
                  {member.id}
                </p>
              </div>
              {confirmDeleteId === member.id ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRemove(member.id)}
                    className="px-3 py-1.5 bg-[#8F1D24] text-[#FFF8EF] text-xs font-medium cursor-pointer"
                  >
                    تأكيد الإزالة
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-3 py-1.5 border border-[#E4D5C3] text-xs cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(member.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#8F1D24] border border-[#8F1D24]/25 hover:bg-[#8F1D24]/5 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إزالة</span>
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
