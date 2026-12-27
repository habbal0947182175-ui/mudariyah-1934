import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicSite } from './components/PublicSite';
import { AdminDashboard } from './components/AdminDashboard';
import {
  fetchActivities,
  fetchGallery,
  fetchMilestones,
  fetchPosts,
  fetchSiteSettings,
  OfflineReadError,
} from './lib/contentService';
import {
  DEFAULT_SITE_SETTINGS,
  type ActivityItem,
  type GalleryPhotoItem,
  type MilestoneItem,
  type PostItem,
  type SiteSettings,
} from './types/content';

function AppShell() {
  const { authReady, isAdmin } = useAuth();
  const [view, setView] = useState<'public' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'public'
  );
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [gallery, setGallery] = useState<GalleryPhotoItem[]>([]);
  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadContent = useCallback(async (includeDrafts: boolean) => {
    setLoading(true);
    setLoadError(null);
    const results = await Promise.allSettled([
      fetchSiteSettings(),
      fetchPosts(includeDrafts),
      fetchActivities(includeDrafts),
      fetchGallery(includeDrafts),
      fetchMilestones(includeDrafts),
    ]);

    const [settingsRes, postsRes, activitiesRes, galleryRes, milestonesRes] = results;
    if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value);
    if (postsRes.status === 'fulfilled') setPosts(postsRes.value);
    if (activitiesRes.status === 'fulfilled') setActivities(activitiesRes.value);
    if (galleryRes.status === 'fulfilled') setGallery(galleryRes.value);
    if (milestonesRes.status === 'fulfilled') setMilestones(milestonesRes.value);

    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    if (rejected.length > 0) {
      const hasOffline = rejected.some((r) => r.reason instanceof OfflineReadError);
      setLoadError(
        hasOffline
          ? 'تعذّر الاتصال بقاعدة البيانات حاليًا. يرجى التحقق من اتصال الإنترنت ثم الضغط على إعادة المحاولة.'
          : 'تعذّر تحميل بعض بيانات الموقع من قاعدة البيانات. يرجى المحاولة لاحقًا.'
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    const includeDrafts = view === 'admin' && isAdmin;
    void loadContent(includeDrafts);
  }, [authReady, view, isAdmin, loadContent]);

  useEffect(() => {
    function handleHashChange() {
      setView(window.location.hash === '#admin' ? 'admin' : 'public');
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const openAdmin = useCallback(() => {
    window.location.hash = '#admin';
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const backToSite = useCallback(() => {
    if (window.location.hash === '#admin') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setView('public');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const refreshAdminData = useCallback(() => loadContent(isAdmin), [isAdmin, loadContent]);

  if (view === 'admin') {
    return (
      <AdminDashboard
        settings={settings}
        posts={posts}
        activities={activities}
        gallery={gallery}
        milestones={milestones}
        loadingContent={loading}
        onRefresh={refreshAdminData}
        onBackToSite={backToSite}
      />
    );
  }

  return (
    <PublicSite
      settings={settings}
      posts={posts.filter((p) => p.status === 'published')}
      activities={activities.filter((a) => a.status === 'published')}
      gallery={gallery.filter((g) => g.status === 'published')}
      milestones={milestones.filter((m) => m.status === 'published')}
      loading={loading}
      loadError={loadError}
      isAdmin={isAdmin}
      onRetry={() => void loadContent(false)}
      onOpenAdmin={openAdmin}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
