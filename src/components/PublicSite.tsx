import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import { PublicHeader } from './PublicHeader';
import { TroopEmblem } from './TroopEmblem';
import { ResilientImage } from './ResilientImage';
import { EmptySectionNotice } from './EmptySectionNotice';
import { sanitizeHref } from '../lib/validation';
import type {
  ActivityItem,
  GalleryPhotoItem,
  MilestoneItem,
  PostItem,
  SiteSettings,
} from '../types/content';

interface PublicSiteProps {
  settings: SiteSettings;
  posts: PostItem[];
  activities: ActivityItem[];
  gallery: GalleryPhotoItem[];
  milestones: MilestoneItem[];
  loading: boolean;
  loadError: string | null;
  isAdmin: boolean;
  onRetry: () => void;
  onOpenAdmin: () => void;
}

export function PublicSite({
  settings,
  posts,
  activities,
  gallery,
  milestones,
  loading,
  loadError,
  isAdmin,
  onRetry,
  onOpenAdmin,
}: PublicSiteProps) {
  const [activityFilter, setActivityFilter] = useState<string>('الكل');
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<ActivityItem | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activityCategories = useMemo(() => {
    const unique = new Set<string>();
    activities.forEach((a) => {
      if (a.category.trim()) unique.add(a.category.trim());
    });
    return unique.size > 0 ? ['الكل', ...Array.from(unique)] : [];
  }, [activities]);

  const filteredActivities = useMemo(() => {
    if (activityFilter === 'الكل') return activities;
    return activities.filter((a) => a.category.trim() === activityFilter);
  }, [activities, activityFilter]);

  const socialLinks = useMemo(() => {
    const candidates: Array<{ label: string; href: string | null }> = [
      { label: 'فيسبوك', href: sanitizeHref(settings.facebookUrl) },
      { label: 'إنستغرام', href: sanitizeHref(settings.instagramUrl) },
      { label: 'واتساب', href: sanitizeHref(settings.whatsappUrl) },
      { label: 'يوتيوب', href: sanitizeHref(settings.youtubeUrl) },
    ];
    return candidates.filter((item): item is { label: string; href: string } => Boolean(item.href));
  }, [settings]);

  const hasContactInfo = Boolean(
    settings.contactAddress.trim() ||
      settings.contactPhone.trim() ||
      settings.contactEmail.trim() ||
      socialLinks.length > 0
  );

  const activePhoto = lightboxIndex !== null ? gallery[lightboxIndex] : null;
  const leadPost = posts[0] ?? null;
  const secondaryPosts = posts.slice(1, 4);
  const archivePosts = posts.slice(4);

  return (
    <div id="top" translate="no" className="notranslate min-h-screen bg-[#FFF8EF] text-[#24161A]">
      <PublicHeader
        troopName={settings.troopName}
        logoUrl={settings.logoUrl}
        isAdmin={isAdmin}
        onOpenAdmin={onOpenAdmin}
      />

      <main>
        {/* ─── Hero Section ─────────────────────────────────────────── */}
        <section className="relative bg-[#FFF8EF] border-b border-[#E4D5C3]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 sm:py-24 lg:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              <div className="lg:col-span-7 text-center lg:text-right">
                <p className="text-sm font-medium text-[#4B2672] mb-4 tabular-nums">
                  تأسس عام {settings.foundingYear || '1934'} · مدينة حمص
                </p>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#8F1D24] leading-[1.2] headline-balance mb-6">
                  {settings.troopName}
                </h1>

                {settings.heroSubtitle.trim() ? (
                  <p className="text-base sm:text-lg text-[#422D32] leading-[1.85] max-w-2xl mx-auto lg:mx-0 mb-8">
                    {settings.heroSubtitle}
                  </p>
                ) : (
                  <p className="text-base sm:text-lg text-[#5C464C] leading-[1.85] max-w-2xl mx-auto lg:mx-0 mb-8">
                    الموقع التعريفي الرسمي للفوج الأول (المضرية) في حمص، يوثّق مسيرته منذ عام{' '}
                    <span className="tabular-nums font-medium text-[#24161A]">
                      {settings.foundingYear || '1934'}
                    </span>{' '}
                    ويتيح للزوار متابعة الأخبار والأنشطة ومعرض الصور.
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                  <a
                    href="#about"
                    className="inline-flex items-center justify-center px-7 py-3 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors whitespace-nowrap"
                  >
                    تعرّف على الفوج
                  </a>
                  <a
                    href="#news"
                    className="inline-flex items-center justify-center px-7 py-3 border border-[#4B2672]/35 text-[#4B2672] text-sm font-medium hover:bg-[#4B2672] hover:text-[#FFF8EF] transition-colors whitespace-nowrap"
                  >
                    الأخبار والمنشورات
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                <div className="bg-white border border-[#E4D5C3] p-6 sm:p-8 flex items-center justify-center shadow-[0_8px_30px_rgba(75,38,114,0.06)]">
                  <TroopEmblem logoUrl={settings.logoUrl} size="xl" />
                </div>
              </div>
            </div>
          </div>

          {/* Quiet Institutional Fact Ribbon */}
          <div className="bg-[#4B2672] text-[#FFF8EF]">
            <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-3.5 flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-2 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <span>سنة التأسيس:</span>
                <span className="font-semibold text-[#FFB323] tabular-nums">
                  {settings.foundingYear || '1934'}
                </span>
                <span className="text-[#FFF8EF]/40" aria-hidden="true">·</span>
                <span>المقر: حمص</span>
                <span className="text-[#FFF8EF]/40" aria-hidden="true">·</span>
                <span>{settings.troopName}</span>
              </div>
              <a
                href="#contact"
                className="text-[#FFB323] hover:underline underline-offset-4 whitespace-nowrap"
              >
                روابط التواصل
              </a>
            </div>
          </div>
        </section>

        {/* Global load error banner */}
        {loadError && (
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-8">
            <div className="bg-[#8F1D24]/5 border border-[#8F1D24]/30 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#8F1D24]">{loadError}</p>
              <button
                type="button"
                onClick={onRetry}
                className="px-4 py-1.5 bg-[#8F1D24] text-[#FFF8EF] text-xs font-medium hover:bg-[#6D1419] transition-colors cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          </div>
        )}

        {/* ─── About Section ────────────────────────────────────────── */}
        <section id="about" className="scroll-mt-24 py-20 sm:py-24 border-b border-[#E4D5C3]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-4">
                <p className="text-xs font-medium text-[#4B2672] mb-2">01 · التعريف</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24] leading-snug">
                  عن الفوج
                </h2>
                <div className="mt-4 h-px w-16 bg-[#FFB323]" aria-hidden="true" />
              </div>

              <div className="lg:col-span-8">
                {loading ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-[#E4D5C3]/60 w-5/6" />
                    <div className="h-4 bg-[#E4D5C3]/60 w-full" />
                    <div className="h-4 bg-[#E4D5C3]/60 w-4/6" />
                  </div>
                ) : settings.aboutText.trim() ? (
                  <div className="max-w-[70ch] space-y-5 text-base sm:text-lg leading-[1.9] text-[#2E1F23] whitespace-pre-line">
                    {settings.aboutText}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <p className="text-base sm:text-lg leading-[1.9] text-[#2E1F23] max-w-[65ch]">
                      <strong className="font-semibold text-[#8F1D24]">{settings.troopName}</strong>{' '}
                      فوج عريق تأسس عام{' '}
                      <span className="tabular-nums font-semibold">
                        {settings.foundingYear || '1934'}
                      </span>{' '}
                      في مدينة حمص.
                    </p>
                    <EmptySectionNotice
                      title="النبذة التعريفية الكاملة قريبًا"
                      description={
                        isAdmin
                          ? 'يمكنك كتابة النبذة الكاملة عن الفوج ونشرها مباشرةً من قسم الإعدادات في لوحة الإدارة.'
                          : 'لم تُضف النبذة التعريفية الكاملة بعد، وسيتم نشرها هنا فور اعتمادها من إدارة الفوج.'
                      }
                      onOpenAdmin={isAdmin ? onOpenAdmin : undefined}
                      actionLabel="إضافة النبذة من لوحة الإدارة"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ─── History Timeline Section ─────────────────────────────── */}
        <section
          id="history"
          className="scroll-mt-24 py-20 sm:py-24 bg-[#F7EEE2]/60 border-b border-[#E4D5C3]"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div>
                <p className="text-xs font-medium text-[#4B2672] mb-2">02 · المسيرة</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24]">
                  تاريخ الفوج
                </h2>
              </div>
              <p className="text-sm text-[#5C464C] tabular-nums">
                منذ التأسيس عام {settings.foundingYear || '1934'}
              </p>
            </div>

            <div className="divide-y divide-[#E4D5C3] border-t border-b border-[#E4D5C3]">
              {/* Verified Founding Anchor */}
              <article className="py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start">
                <div className="md:col-span-3">
                  <span className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24] tabular-nums">
                    {settings.foundingYear || '1934'}
                  </span>
                </div>
                <div className="md:col-span-9">
                  <h3 className="font-display text-2xl font-bold text-[#24161A] mb-2">
                    تأسيس {settings.troopName}
                  </h3>
                  <p className="text-base text-[#5C464C] leading-[1.85] max-w-[65ch]">
                    سنة التأسيس المعتمدة للفوج في مدينة حمص.
                  </p>
                </div>
              </article>

              {/* Admin-authored Historical Milestones */}
              {!loading &&
                milestones.map((item) => (
                  <article
                    key={item.id}
                    className="py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start"
                  >
                    <div className="md:col-span-3">
                      <span className="font-display text-3xl sm:text-4xl font-bold text-[#4B2672] tabular-nums">
                        {item.year}
                      </span>
                    </div>
                    <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                      <div className={item.imageUrl ? 'sm:col-span-8' : 'sm:col-span-12'}>
                        <h3 className="font-display text-2xl font-bold text-[#24161A] mb-2">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="text-base text-[#422D32] leading-[1.85] whitespace-pre-line">
                            {item.description}
                          </p>
                        )}
                      </div>
                      {item.imageUrl && (
                        <div className="sm:col-span-4 border border-[#E4D5C3] bg-white p-1.5">
                          <ResilientImage
                            src={item.imageUrl}
                            alt={item.title}
                            fit="contain"
                            className="w-full h-40"
                          />
                        </div>
                      )}
                    </div>
                  </article>
                ))}
            </div>

            {!loading && milestones.length === 0 && (
              <div className="mt-8">
                <EmptySectionNotice
                  title="لم تُضف محطات تاريخية إضافية بعد"
                  description={
                    isAdmin
                      ? 'يمكنك توثيق مراحل ومحطات تاريخ الفوج وتواريخها وإرفاق صورها الأرشيفية عبر لوحة الإدارة.'
                      : 'سيتم توثيق ونشر المحطات التاريخية الإضافية للفوج هنا فور اعتمادها.'
                  }
                  onOpenAdmin={isAdmin ? onOpenAdmin : undefined}
                  actionLabel="إضافة محطة تاريخية"
                />
              </div>
            )}
          </div>
        </section>

        {/* ─── Activities Section ───────────────────────────────────── */}
        <section id="activities" className="scroll-mt-24 py-20 sm:py-24 border-b border-[#E4D5C3]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-xs font-medium text-[#4B2672] mb-2">03 · البرامج</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24]">
                  أنشطة الفوج
                </h2>
              </div>

              {activityCategories.length > 0 && (
                <div
                  role="tablist"
                  aria-label="تصفية الأنشطة"
                  className="flex flex-wrap items-center gap-1 p-1 bg-[#F7EEE2] border border-[#E4D5C3]"
                >
                  {activityCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={activityFilter === cat}
                      onClick={() => setActivityFilter(cat)}
                      className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        activityFilter === cat
                          ? 'bg-[#8F1D24] text-[#FFF8EF]'
                          : 'text-[#422D32] hover:text-[#8F1D24]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-64 bg-[#F7EEE2] border border-[#E4D5C3]" />
                ))}
              </div>
            ) : filteredActivities.length === 0 ? (
              <EmptySectionNotice
                title="لا توجد أنشطة منشورة حاليًا"
                description={
                  isAdmin
                    ? 'ستظهر هنا أنشطة الفوج وبرامجه فور إضافتها ونشرها من لوحة الإدارة الخاصة.'
                    : 'ستُعرض هنا أنشطة الفوج وبرامجه فور نشرها من إدارة الفوج.'
                }
                onOpenAdmin={isAdmin ? onOpenAdmin : undefined}
                actionLabel="إضافة نشاط"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredActivities.map((activity) => (
                  <article
                    key={activity.id}
                    className="bg-white border border-[#E4D5C3] flex flex-col overflow-hidden group"
                  >
                    {activity.imageUrl && (
                      <div className="aspect-[4/3] bg-[#F7EEE2] overflow-hidden border-b border-[#E4D5C3]">
                        <ResilientImage
                          src={activity.imageUrl}
                          alt={activity.title}
                          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="p-6 flex flex-col flex-1">
                      {(activity.category || activity.dateLabel || activity.location) && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C464C] mb-3 tabular-nums">
                          {activity.category && <span>{activity.category}</span>}
                          {activity.category && activity.dateLabel && (
                            <span aria-hidden="true">·</span>
                          )}
                          {activity.dateLabel && <span>{activity.dateLabel}</span>}
                          {(activity.category || activity.dateLabel) && activity.location && (
                            <span aria-hidden="true">·</span>
                          )}
                          {activity.location && <span>{activity.location}</span>}
                        </div>
                      )}
                      <h3 className="font-display text-2xl font-bold text-[#24161A] mb-2.5 leading-snug">
                        {activity.title}
                      </h3>
                      {(activity.summary || activity.description) && (
                        <p className="text-sm text-[#5C464C] leading-relaxed line-clamp-3 mb-5">
                          {activity.summary || activity.description}
                        </p>
                      )}
                      <div className="mt-auto pt-3 border-t border-[#E4D5C3]/70">
                        <button
                          type="button"
                          onClick={() => setSelectedActivity(activity)}
                          className="text-sm font-medium text-[#8F1D24] hover:text-[#4B2672] transition-colors cursor-pointer"
                        >
                          عرض التفاصيل
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ─── News & Posts Section (3-Tier Editorial Salience) ─────── */}
        <section
          id="news"
          className="scroll-mt-24 py-20 sm:py-24 bg-[#F7EEE2]/60 border-b border-[#E4D5C3]"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="mb-12">
              <p className="text-xs font-medium text-[#4B2672] mb-2">04 · المستجدات</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24]">
                الأخبار والمنشورات
              </h2>
            </div>

            {loading ? (
              <div className="h-72 bg-white border border-[#E4D5C3] animate-pulse" />
            ) : !leadPost ? (
              <EmptySectionNotice
                title="لا توجد أخبار أو منشورات منشورة بعد"
                description={
                  isAdmin
                    ? 'عند إضافة ونشر أول خبر من لوحة الإدارة سيظهر هنا تلقائيًا للزوار.'
                    : 'ستظهر هنا الأخبار والمنشورات الرسمية فور صدورها عن إدارة الفوج.'
                }
                onOpenAdmin={isAdmin ? onOpenAdmin : undefined}
                actionLabel="إضافة خبر أو منشور"
              />
            ) : (
              <div className="space-y-12">
                {/* Tier 1: Lead Story */}
                <article className="bg-white border border-[#E4D5C3] grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden">
                  {leadPost.imageUrl && (
                    <div className="lg:col-span-6 bg-[#F7EEE2] min-h-[260px]">
                      <ResilientImage
                        src={leadPost.imageUrl}
                        alt={leadPost.title}
                        className="w-full h-full max-h-[420px] lg:max-h-none"
                      />
                    </div>
                  )}
                  <div
                    className={`${
                      leadPost.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'
                    } p-7 sm:p-10 flex flex-col justify-center`}
                  >
                    {(leadPost.category || leadPost.dateLabel) && (
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#4B2672] font-medium mb-3 tabular-nums">
                        {leadPost.category && <span>{leadPost.category}</span>}
                        {leadPost.category && leadPost.dateLabel && (
                          <span aria-hidden="true">·</span>
                        )}
                        {leadPost.dateLabel && <span>{leadPost.dateLabel}</span>}
                      </div>
                    )}
                    <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#24161A] leading-snug mb-4">
                      {leadPost.title}
                    </h3>
                    <p className="text-base text-[#5C464C] leading-[1.85] line-clamp-4 mb-6">
                      {leadPost.summary || leadPost.content}
                    </p>
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedPost(leadPost)}
                        className="px-6 py-2.5 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors cursor-pointer"
                      >
                        قراءة المنشور كاملًا
                      </button>
                    </div>
                  </div>
                </article>

                {/* Tier 2: Secondary Features */}
                {secondaryPosts.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                    {secondaryPosts.map((post) => (
                      <article
                        key={post.id}
                        className="bg-white border border-[#E4D5C3] flex flex-col overflow-hidden"
                      >
                        {post.imageUrl && (
                          <div className="aspect-[16/10] bg-[#F7EEE2] border-b border-[#E4D5C3]">
                            <ResilientImage
                              src={post.imageUrl}
                              alt={post.title}
                              className="w-full h-full"
                            />
                          </div>
                        )}
                        <div className="p-6 flex flex-col flex-1">
                          {(post.category || post.dateLabel) && (
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5C464C] mb-2.5 tabular-nums">
                              {post.category && <span>{post.category}</span>}
                              {post.category && post.dateLabel && (
                                <span aria-hidden="true">·</span>
                              )}
                              {post.dateLabel && <span>{post.dateLabel}</span>}
                            </div>
                          )}
                          <h3 className="font-display text-xl font-bold text-[#24161A] leading-snug mb-2">
                            {post.title}
                          </h3>
                          <p className="text-sm text-[#5C464C] leading-relaxed line-clamp-3 mb-5">
                            {post.summary || post.content}
                          </p>
                          <div className="mt-auto pt-3 border-t border-[#E4D5C3]/70">
                            <button
                              type="button"
                              onClick={() => setSelectedPost(post)}
                              className="text-sm font-medium text-[#8F1D24] hover:text-[#4B2672] transition-colors cursor-pointer"
                            >
                              اقرأ المزيد
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {/* Tier 3: Compact Archive List */}
                {archivePosts.length > 0 && (
                  <div className="bg-white border border-[#E4D5C3] divide-y divide-[#E4D5C3]">
                    {archivePosts.map((post) => (
                      <div
                        key={post.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          {(post.category || post.dateLabel) && (
                            <p className="text-xs text-[#5C464C] mb-1 tabular-nums">
                              {[post.category, post.dateLabel].filter(Boolean).join(' · ')}
                            </p>
                          )}
                          <h3 className="font-display text-xl font-bold text-[#24161A] truncate">
                            {post.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          className="text-sm font-medium text-[#8F1D24] hover:text-[#4B2672] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          قراءة المنشور
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ─── Photo Gallery Section ────────────────────────────────── */}
        <section id="gallery" className="scroll-mt-24 py-20 sm:py-24 border-b border-[#E4D5C3]">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="mb-12">
              <p className="text-xs font-medium text-[#4B2672] mb-2">05 · الأرشيف المرئي</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24]">
                معرض الصور
              </h2>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="aspect-[4/3] bg-[#F7EEE2] border border-[#E4D5C3]" />
                ))}
              </div>
            ) : gallery.length === 0 ? (
              <EmptySectionNotice
                title="معرض الصور فارغ حاليًا"
                description={
                  isAdmin
                    ? 'يمكنك رفع الصور أو إضافة روابطها مع وصفها وتاريخها لنشرها ضمن معرض الفوج.'
                    : 'ستُضاف صور الفوج وأرشيفه المرئي هنا قريبًا.'
                }
                onOpenAdmin={isAdmin ? onOpenAdmin : undefined}
                actionLabel="إضافة صورة للمعرض"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {gallery.map((photo, index) => (
                  <figure
                    key={photo.id}
                    className="bg-white border border-[#E4D5C3] p-3 flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(index)}
                      className="block w-full aspect-[4/3] bg-[#F7EEE2] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F1D24] group"
                    >
                      <ResilientImage
                        src={photo.imageUrl}
                        alt={photo.title}
                        className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                    <figcaption className="pt-3 px-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-lg font-bold text-[#24161A] truncate">
                          {photo.title}
                        </span>
                        {photo.dateLabel && (
                          <span className="text-xs text-[#5C464C] shrink-0 tabular-nums">
                            {photo.dateLabel}
                          </span>
                        )}
                      </div>
                      {photo.caption && (
                        <p className="text-xs text-[#5C464C] mt-1 leading-relaxed line-clamp-2">
                          {photo.caption}
                        </p>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ─── Contact Section ──────────────────────────────────────── */}
        <section
          id="contact"
          className="scroll-mt-24 py-20 sm:py-24 bg-[#F7EEE2]/60 border-b border-[#E4D5C3]"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-4">
                <p className="text-xs font-medium text-[#4B2672] mb-2">06 · التواصل</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24]">
                  روابط التواصل
                </h2>
                <div className="mt-4 h-px w-16 bg-[#FFB323]" aria-hidden="true" />
              </div>

              <div className="lg:col-span-8">
                {!hasContactInfo ? (
                  <EmptySectionNotice
                    title="لم تُضف بيانات أو روابط التواصل بعد"
                    description={
                      isAdmin
                        ? 'يمكنك إضافة العنوان ورقم الهاتف والبريد الإلكتروني وروابط صفحات التواصل الرسمية من قسم الإعدادات في لوحة الإدارة.'
                        : 'ستُنشر هنا روابط التواصل الرسمية للفوج فور اعتمادها.'
                    }
                    onOpenAdmin={isAdmin ? onOpenAdmin : undefined}
                    actionLabel="إضافة روابط التواصل"
                  />
                ) : (
                  <div className="bg-white border border-[#E4D5C3] p-7 sm:p-10 space-y-8">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {settings.contactAddress.trim() && (
                        <div>
                          <dt className="flex items-center gap-2 text-xs font-medium text-[#4B2672] mb-1.5">
                            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>العنوان</span>
                          </dt>
                          <dd className="text-sm sm:text-base text-[#24161A] leading-relaxed">
                            {settings.contactAddress}
                          </dd>
                        </div>
                      )}
                      {settings.contactPhone.trim() && (
                        <div>
                          <dt className="flex items-center gap-2 text-xs font-medium text-[#4B2672] mb-1.5">
                            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>الهاتف</span>
                          </dt>
                          <dd className="text-sm sm:text-base text-[#24161A] tabular-nums" dir="ltr">
                            {settings.contactPhone}
                          </dd>
                        </div>
                      )}
                      {settings.contactEmail.trim() && (
                        <div className="sm:col-span-2">
                          <dt className="flex items-center gap-2 text-xs font-medium text-[#4B2672] mb-1.5">
                            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>البريد الإلكتروني</span>
                          </dt>
                          <dd>
                            <a
                              href={`mailto:${settings.contactEmail.trim()}`}
                              className="text-sm sm:text-base text-[#8F1D24] hover:underline"
                              dir="ltr"
                            >
                              {settings.contactEmail}
                            </a>
                          </dd>
                        </div>
                      )}
                    </dl>

                    {socialLinks.length > 0 && (
                      <div className="pt-6 border-t border-[#E4D5C3]">
                        <p className="text-xs font-medium text-[#5C464C] mb-4">
                          القنوات الرسمية
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          {socialLinks.map((link) => (
                            <a
                              key={link.label}
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#8F1D24]/30 text-sm font-medium text-[#8F1D24] hover:bg-[#8F1D24] hover:text-[#FFF8EF] transition-colors"
                            >
                              <span>{link.label}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Footer ───────────────────────────────────────────────── */}
      <footer className="bg-[#371A56] text-[#FFF8EF]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 flex flex-col md:flex-row items-center md:items-start justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-right">
            <div className="bg-[#FFF8EF] p-1">
              <TroopEmblem logoUrl={settings.logoUrl} size="sm" />
            </div>
            <div>
              <p className="font-display text-xl font-bold text-[#FFF8EF]">
                {settings.troopName}
              </p>
              <p className="text-xs text-[#FFF8EF]/75 mt-1 tabular-nums">
                تأسس عام {settings.foundingYear || '1934'} · حمص
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-[#FFF8EF]/85">
            <a href="#about" className="hover:text-[#FFB323] transition-colors">
              عن الفوج
            </a>
            <a href="#history" className="hover:text-[#FFB323] transition-colors">
              التاريخ
            </a>
            <a href="#activities" className="hover:text-[#FFB323] transition-colors">
              الأنشطة
            </a>
            <a href="#news" className="hover:text-[#FFB323] transition-colors">
              الأخبار
            </a>
            <a href="#gallery" className="hover:text-[#FFB323] transition-colors">
              المعرض
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[#FFF8EF]/55 hover:text-[#FFB323] transition-colors cursor-pointer"
            >
              الإدارة
            </button>
          </div>
        </div>
        <div className="border-t border-[#FFF8EF]/15 py-4 px-5 text-center text-xs text-[#FFF8EF]/65 tabular-nums">
          © {new Date().getFullYear()} {settings.troopName}. جميع الحقوق محفوظة.
        </div>
      </footer>

      {/* ─── Post Reader Modal ────────────────────────────────────── */}
      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPost.title}
          className="fixed inset-0 z-50 bg-[#24161A]/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="bg-[#FFF8EF] border border-[#E4D5C3] max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#FFF8EF] border-b border-[#E4D5C3] px-6 py-4 flex items-center justify-between gap-4">
              <p className="text-xs font-medium text-[#4B2672] tabular-nums">
                {[selectedPost.category, selectedPost.dateLabel].filter(Boolean).join(' · ') ||
                  'الأخبار والمنشورات'}
              </p>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="إغلاق"
                className="w-9 h-9 inline-flex items-center justify-center text-[#24161A] hover:bg-[#F7EEE2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-9 space-y-6">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24] leading-snug">
                {selectedPost.title}
              </h2>
              {selectedPost.imageUrl && (
                <div className="bg-white border border-[#E4D5C3] p-2">
                  <ResilientImage
                    src={selectedPost.imageUrl}
                    alt={selectedPost.title}
                    fit="contain"
                    className="w-full max-h-[420px] mx-auto"
                  />
                </div>
              )}
              <div className="text-base sm:text-lg text-[#24161A] leading-[1.95] whitespace-pre-line">
                {selectedPost.content}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Activity Detail Modal ────────────────────────────────── */}
      {selectedActivity && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedActivity.title}
          className="fixed inset-0 z-50 bg-[#24161A]/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setSelectedActivity(null)}
        >
          <div
            className="bg-[#FFF8EF] border border-[#E4D5C3] max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#FFF8EF] border-b border-[#E4D5C3] px-6 py-4 flex items-center justify-between gap-4">
              <p className="text-xs font-medium text-[#4B2672] tabular-nums">
                {[selectedActivity.category, selectedActivity.dateLabel, selectedActivity.location]
                  .filter(Boolean)
                  .join(' · ') || 'أنشطة الفوج'}
              </p>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                aria-label="إغلاق"
                className="w-9 h-9 inline-flex items-center justify-center text-[#24161A] hover:bg-[#F7EEE2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-9 space-y-6">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#8F1D24] leading-snug">
                {selectedActivity.title}
              </h2>
              {selectedActivity.imageUrl && (
                <div className="bg-white border border-[#E4D5C3] p-2">
                  <ResilientImage
                    src={selectedActivity.imageUrl}
                    alt={selectedActivity.title}
                    fit="contain"
                    className="w-full max-h-[420px] mx-auto"
                  />
                </div>
              )}
              {selectedActivity.summary && (
                <p className="text-base font-medium text-[#422D32] leading-relaxed">
                  {selectedActivity.summary}
                </p>
              )}
              {selectedActivity.description && (
                <div className="text-base text-[#24161A] leading-[1.9] whitespace-pre-line">
                  {selectedActivity.description}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Gallery Lightbox Modal ───────────────────────────────── */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 bg-[#1B1014]/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#FFF8EF] border border-[#E4D5C3] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#E4D5C3] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-display text-xl font-bold text-[#8F1D24] truncate">
                  {activePhoto.title}
                </h3>
                {activePhoto.dateLabel && (
                  <p className="text-xs text-[#5C464C] tabular-nums">{activePhoto.dateLabel}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((lightboxIndex - 1 + gallery.length) % gallery.length)
                      }
                      aria-label="الصورة السابقة"
                      className="w-9 h-9 inline-flex items-center justify-center border border-[#E4D5C3] hover:bg-[#F7EEE2] cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex((lightboxIndex + 1) % gallery.length)}
                      aria-label="الصورة التالية"
                      className="w-9 h-9 inline-flex items-center justify-center border border-[#E4D5C3] hover:bg-[#F7EEE2] cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="إغلاق"
                  className="w-9 h-9 inline-flex items-center justify-center text-[#24161A] hover:bg-[#F7EEE2] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-[#24161A] flex items-center justify-center max-h-[65vh] p-2">
              <ResilientImage
                src={activePhoto.imageUrl}
                alt={activePhoto.title}
                fit="contain"
                className="max-h-[62vh] w-full"
              />
            </div>
            {activePhoto.caption && (
              <p className="px-6 py-4 text-sm text-[#422D32] leading-relaxed border-t border-[#E4D5C3]">
                {activePhoto.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
