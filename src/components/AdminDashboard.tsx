import { useState } from 'react';
import { ArrowRight, LogOut, ShieldAlert, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TroopEmblem } from './TroopEmblem';
import { AdminPostsTab } from './admin/AdminPostsTab';
import { AdminActivitiesTab } from './admin/AdminActivitiesTab';
import { AdminGalleryTab } from './admin/AdminGalleryTab';
import { AdminMilestonesTab } from './admin/AdminMilestonesTab';
import { AdminSettingsTab } from './admin/AdminSettingsTab';
import { AdminAdminsTab } from './admin/AdminAdminsTab';
import type {
  ActivityItem,
  GalleryPhotoItem,
  MilestoneItem,
  PostItem,
  SiteSettings,
} from '../types/content';

type AdminTab = 'posts' | 'activities' | 'gallery' | 'milestones' | 'settings' | 'admins';

interface AdminDashboardProps {
  settings: SiteSettings;
  posts: PostItem[];
  activities: ActivityItem[];
  gallery: GalleryPhotoItem[];
  milestones: MilestoneItem[];
  loadingContent: boolean;
  onRefresh: () => Promise<void>;
  onBackToSite: () => void;
}

export function AdminDashboard({
  settings,
  posts,
  activities,
  gallery,
  milestones,
  loadingContent,
  onRefresh,
  onBackToSite,
}: AdminDashboardProps) {
  const {
    user,
    authReady,
    adminCheckDone,
    isAdmin,
    isPrimaryAdmin,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('posts');

  if (!authReady || (user && !adminCheckDone)) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#FFF8EF] flex items-center justify-center p-6 text-center"
      >
        <p className="text-sm text-[#5C464C]">جارٍ التحقق من حالة الدخول والصلاحيات...</p>
      </div>
    );
  }

  // Unauthenticated view: protected login screen
  if (!user) {
    return (
      <div
        dir="rtl"
        translate="no"
        className="notranslate min-h-screen bg-[#FFF8EF] text-[#24161A] flex flex-col"
      >
        <div className="max-w-[1200px] w-full mx-auto px-5 sm:px-8 h-16 flex items-center justify-between border-b border-[#E4D5C3]">
          <span className="font-display text-lg font-bold text-[#8F1D24]">
            {settings.troopName}
          </span>
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B2672] hover:text-[#8F1D24] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة للموقع العام</span>
          </button>
        </div>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-6">
            <div className="flex justify-center">
              <TroopEmblem logoUrl={settings.logoUrl} size="md" />
            </div>

            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B2672] mb-2">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>منطقة مخصّصة للإدارة</span>
              </p>
              <h1 className="font-display text-3xl font-bold text-[#8F1D24]">
                تسجيل دخول المدير
              </h1>
              <p className="text-sm text-[#5C464C] leading-relaxed mt-2">
                لإضافة أو تعديل أو حذف الأخبار والأنشطة والصور وإعدادات الفوج، يرجى تسجيل الدخول
                بحساب المدير المصرّح له فقط.
              </p>
            </div>

            {authError && (
              <p className="text-xs text-[#8F1D24] bg-[#8F1D24]/5 border border-[#8F1D24]/25 px-4 py-3 leading-relaxed">
                {authError}
              </p>
            )}

            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-3 px-5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors cursor-pointer"
            >
              تسجيل الدخول بحساب Google
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="w-full py-2.5 px-5 border border-[#E4D5C3] text-sm text-[#422D32] hover:bg-[#F7EEE2] transition-colors cursor-pointer"
            >
              تصفّح الموقع كزائر
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Signed-in but NOT authorized admin
  if (!isAdmin) {
    return (
      <div
        dir="rtl"
        translate="no"
        className="notranslate min-h-screen bg-[#FFF8EF] text-[#24161A] flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full bg-white border border-[#8F1D24]/30 p-8 sm:p-10 text-center space-y-5">
          <div className="flex justify-center text-[#8F1D24]">
            <ShieldAlert className="w-10 h-10 stroke-[1.5]" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#8F1D24]">
            هذا الحساب غير مصرّح له
          </h1>
          <p className="text-sm text-[#5C464C] leading-relaxed">
            أنت مسجّل الدخول بالحساب:{' '}
            <span dir="ltr" className="font-medium text-[#24161A]">
              {user.email || user.uid}
            </span>
            . صلاحية التعديل والنشر محصورة بالمدير المعتمد فقط.
          </p>
          <p className="text-xs text-[#5C464C] bg-[#F7EEE2] p-3 break-all" dir="ltr">
            UID: {user.uid}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={signOutUser}
              className="flex-1 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] cursor-pointer"
            >
              تسجيل الخروج
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="flex-1 py-2.5 border border-[#E4D5C3] text-sm text-[#24161A] hover:bg-[#F7EEE2] cursor-pointer"
            >
              العودة للموقع
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'posts', label: 'الأخبار والمنشورات' },
    { id: 'activities', label: 'الأنشطة' },
    { id: 'gallery', label: 'معرض الصور' },
    { id: 'milestones', label: 'تاريخ الفوج' },
    { id: 'settings', label: 'الشعار والإعدادات' },
  ];
  if (isPrimaryAdmin) {
    tabs.push({ id: 'admins', label: 'المدراء' });
  }

  return (
    <div
      dir="rtl"
      translate="no"
      className="notranslate min-h-screen bg-[#FFF8EF] text-[#24161A] flex flex-col"
    >
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 bg-[#371A56] text-[#FFF8EF] border-b border-[#FFB323]/30">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-[#FFF8EF] p-0.5 shrink-0">
              <TroopEmblem logoUrl={settings.logoUrl} size="sm" />
            </div>
            <span className="font-display text-lg font-bold truncate">
              لوحة إدارة {settings.troopName}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium border border-[#FFF8EF]/30 text-[#FFF8EF] hover:border-[#FFB323] hover:text-[#FFB323] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>عرض الموقع</span>
            </button>
            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium bg-[#8F1D24] text-[#FFF8EF] hover:bg-[#6D1419] transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">تسجيل الخروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Admin Tabs Navigation */}
      <div className="bg-[#F7EEE2] border-b border-[#E4D5C3]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 overflow-x-auto">
          <nav aria-label="أقسام لوحة الإدارة" className="flex items-center gap-1 py-2 min-w-max">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#8F1D24] text-[#FFF8EF]'
                    : 'text-[#422D32] hover:text-[#8F1D24] hover:bg-[#FFF8EF]/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-5 sm:px-8 py-10">
        {loadingContent && (
          <p className="text-sm text-[#5C464C] mb-6">جارٍ تحديث البيانات...</p>
        )}

        {activeTab === 'posts' && <AdminPostsTab posts={posts} onRefresh={onRefresh} />}
        {activeTab === 'activities' && (
          <AdminActivitiesTab activities={activities} onRefresh={onRefresh} />
        )}
        {activeTab === 'gallery' && <AdminGalleryTab photos={gallery} onRefresh={onRefresh} />}
        {activeTab === 'milestones' && (
          <AdminMilestonesTab milestones={milestones} onRefresh={onRefresh} />
        )}
        {activeTab === 'settings' && (
          <AdminSettingsTab settings={settings} onSaved={onRefresh} />
        )}
        {activeTab === 'admins' && isPrimaryAdmin && <AdminAdminsTab />}
      </main>
    </div>
  );
}
