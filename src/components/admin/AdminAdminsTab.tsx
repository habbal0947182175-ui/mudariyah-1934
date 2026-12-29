import { useEffect, useState } from 'react';
import { Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  addAdminEmail,
  fetchAdminEmails,
  fetchAdmins,
  removeAdminEmail,
  removeAdminMember,
} from '../../lib/contentService';
import { formatAdminErrorAr } from '../../lib/firebase';
import type { AdminEmailMemberItem, AdminMemberItem } from '../../types/content';
import { PRIMARY_ADMIN_EMAIL } from '../../types/content';

export function AdminAdminsTab() {
  const [emailAdmins, setEmailAdmins] = useState<AdminEmailMemberItem[]>([]);
  const [legacyAdmins, setLegacyAdmins] = useState<AdminMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  async function load(clearFeedback = false) {
    setLoading(true);
    if (clearFeedback) setFeedback(null);
    try {
      const [emailsRes, legacyRes] = await Promise.allSettled([
        fetchAdminEmails(),
        fetchAdmins(),
      ]);
      if (emailsRes.status === 'fulfilled') setEmailAdmins(emailsRes.value);
      if (legacyRes.status === 'fulfilled') setLegacyAdmins(legacyRes.value);
      if (emailsRes.status === 'rejected') {
        setFeedback({
          type: 'error',
          text: formatAdminErrorAr(emailsRes.reason, 'تعذّر تحميل قائمة المدراء المصرّح لهم.'),
        });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleAddEmail(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await addAdminEmail(emailInput, labelInput);
      setEmailInput('');
      setLabelInput('');
      await load();
      setFeedback({
        type: 'success',
        text: 'تم منح صلاحية الإدارة لهذا البريد الإلكتروني. يمكنه الآن الدخول مباشرة بحساب Google الخاص به.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر إضافة المدير.'),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveEmail(email: string) {
    setFeedback(null);
    try {
      await removeAdminEmail(email);
      setConfirmDeleteKey(null);
      await load();
      setFeedback({ type: 'success', text: 'تمت إزالة صلاحية الإدارة لهذا البريد الإلكتروني.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: formatAdminErrorAr(error, 'تعذّر حذف المدير.'),
      });
    }
  }

  async function handleRemoveLegacy(id: string) {
    setFeedback(null);
    try {
      await removeAdminMember(id);
      setConfirmDeleteKey(null);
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
          . يمكنك هنا منح صلاحية الإدارة لأي شخص مباشرة بإضافة بريده الإلكتروني على Google من دون
          الحاجة لتسجيل دخوله مسبقًا.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 text-sm border ${
            feedback.type === 'success'
              ? 'bg-[#4B2672]/5 border-[#4B2672]/30 text-[#4B2672]'
              : 'bg-[#8F1D24]/5 border-[#8F1D24]/30 text-[#8F1D24]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
          {feedback.type === 'error' && (
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={loading}
              className="px-3 py-1 text-xs font-medium border border-[#8F1D24]/30 hover:bg-[#8F1D24]/10 transition-colors shrink-0 cursor-pointer disabled:opacity-60"
            >
              إعادة المحاولة
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleAddEmail} className="bg-white border border-[#E4D5C3] p-6 space-y-4">
        <h3 className="font-display text-xl font-bold text-[#24161A]">
          إضافة مدير عبر البريد الإلكتروني
        </h3>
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
          <label htmlFor="adminEmail" className="block text-sm font-medium text-[#24161A]">
            البريد الإلكتروني (Google)
          </label>
          <input
            id="adminEmail"
            type="email"
            dir="ltr"
            required
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="name@gmail.com"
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
          المدراء المضافون عبر البريد الإلكتروني ({emailAdmins.length})
        </div>
        {loading ? (
          <p className="px-5 py-6 text-sm text-[#5C464C]">جارٍ التحميل...</p>
        ) : emailAdmins.length === 0 ? (
          <p className="px-5 py-6 text-sm text-[#5C464C]">
            لا يوجد مدراء إضافيون مضافون بالبريد الإلكتروني حاليًا — الحساب الرئيسي فقط يمتلك صلاحية
            التعديل.
          </p>
        ) : (
          emailAdmins.map((member) => {
            const key = `email:${member.id}`;
            return (
              <div key={member.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#24161A]">{member.label}</p>
                  <p dir="ltr" className="text-xs text-[#5C464C] truncate">
                    {member.email || member.id}
                  </p>
                </div>
                {confirmDeleteKey === key ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRemoveEmail(member.email || member.id)}
                      className="px-3 py-1.5 bg-[#8F1D24] text-[#FFF8EF] text-xs font-medium cursor-pointer"
                    >
                      تأكيد الإزالة
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(null)}
                      className="px-3 py-1.5 border border-[#E4D5C3] text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteKey(key)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#8F1D24] border border-[#8F1D24]/25 hover:bg-[#8F1D24]/5 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إزالة</span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {legacyAdmins.length > 0 && (
        <div className="bg-white border border-[#E4D5C3] divide-y divide-[#E4D5C3]">
          <div className="px-5 py-3.5 bg-[#F7EEE2]/60 text-xs font-medium text-[#5C464C]">
            مدراء سابقون عبر UID ({legacyAdmins.length})
          </div>
          {legacyAdmins.map((member) => {
            const key = `uid:${member.id}`;
            return (
              <div key={member.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#24161A]">{member.label}</p>
                  <p dir="ltr" className="text-xs text-[#5C464C] truncate">
                    {member.id}
                  </p>
                </div>
                {confirmDeleteKey === key ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRemoveLegacy(member.id)}
                      className="px-3 py-1.5 bg-[#8F1D24] text-[#FFF8EF] text-xs font-medium cursor-pointer"
                    >
                      تأكيد الإزالة
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(null)}
                      className="px-3 py-1.5 border border-[#E4D5C3] text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteKey(key)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#8F1D24] border border-[#8F1D24]/25 hover:bg-[#8F1D24]/5 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إزالة</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
