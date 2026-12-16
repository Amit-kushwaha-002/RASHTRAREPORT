import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Edit3,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Mail,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { apiFetch } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { Article, Category, SiteSettings, User, UserRole } from '@/types';
import { formatEditorialDate } from '@/utils/format';
import { SeoHead } from '@/components/common/SeoHead';
import { ArticleEditorModal } from '@/components/admin/ArticleEditorModal';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';

type AdminTab = 'overview' | 'articles' | 'categories' | 'media' | 'users' | 'subscribers' | 'settings';

export function AdminDashboardPage() {
  const { user, isEditorOrAdmin } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState<AdminTab>('overview');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'article' | 'category' | 'media';
    id: string;
    label: string;
  } | null>(null);

  // Category quick form
  const [newCatName, setNewCatName] = useState('');
  const [newCatNameHi, setNewCatNameHi] = useState('');

  // Settings form state
  const [settingsMsg, setSettingsMsg] = useState('');
  const [syncingLive, setSyncingLive] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  const { data: statsData } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => apiFetch<{ stats: any }>('/admin/stats'),
  });

  const { data: articlesData } = useQuery({
    queryKey: ['admin-articles', statusFilter, searchQ],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: '40' });
      if (statusFilter) qs.set('status', statusFilter);
      if (searchQ) qs.set('q', searchQ);
      return apiFetch<{ items: Article[] }>(`/admin/articles?${qs.toString()}`);
    },
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => apiFetch<{ items: Category[] }>('/categories?all=true'),
  });

  const { data: mediaData } = useQuery({
    queryKey: ['admin-media'],
    enabled: tab === 'media',
    queryFn: () => apiFetch<{ items: any[] }>('/media'),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    enabled: tab === 'users' && isAdmin,
    queryFn: () => apiFetch<{ items: User[] }>('/admin/users'),
  });

  const { data: subsData } = useQuery({
    queryKey: ['admin-subscribers'],
    enabled: tab === 'subscribers' && isEditorOrAdmin,
    queryFn: () => apiFetch<{ items: any[] }>('/admin/subscribers'),
  });

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => apiFetch<{ settings: SiteSettings }>('/settings'),
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    queryClient.invalidateQueries({ queryKey: ['admin-media'] });
    queryClient.invalidateQueries({ queryKey: ['articles'] });
  };

  const quickStatusChange = async (id: string, status: Article['status']) => {
    await apiFetch(`/articles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    refreshAll();
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === 'article') {
      await apiFetch(`/articles/${confirmDelete.id}`, { method: 'DELETE' });
    } else if (confirmDelete.type === 'category') {
      await apiFetch(`/categories/${confirmDelete.id}`, { method: 'DELETE' });
    } else if (confirmDelete.type === 'media') {
      await apiFetch(`/media/${confirmDelete.id}`, { method: 'DELETE' });
    }
    setConfirmDelete(null);
    refreshAll();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await apiFetch('/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCatName.trim(), nameHi: newCatNameHi.trim() }),
    });
    setNewCatName('');
    setNewCatNameHi('');
    refreshAll();
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    fd.append('altText', file.name);
    await apiFetch('/media/upload', { method: 'POST', body: fd, isMultipart: true });
    refreshAll();
  };

  const handleRoleUpdate = async (userId: string, role: UserRole) => {
    await apiFetch(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  };

  const handleSaveSettings = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await apiFetch('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        siteName: fd.get('siteName'),
        tagline: fd.get('tagline'),
        breakingNewsConfiguration: {
          enabled: fd.get('breakingEnabled') === 'on',
          customAlertText: fd.get('customAlertText'),
        },
        homepageConfiguration: {
          showDailyBrief: fd.get('showDailyBrief') === 'on',
          showAskAi: fd.get('showAskAi') === 'on',
          showVisualStories: fd.get('showVisualStories') === 'on',
        },
      }),
    });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
    setSettingsMsg('Site settings saved.');
  };

  const stats = statsData?.stats;

  const handleSyncLive = async () => {
    setSyncingLive(true);
    setSyncMsg('');
    try {
      const res = await apiFetch<{ totalImported?: number; skipped?: boolean; reason?: string }>(
        '/admin/sync-live',
        { method: 'POST' }
      );
      setSyncMsg(
        res.skipped
          ? res.reason || 'Skipped'
          : `Synced ${res.totalImported ?? 0} live wire stories.`
      );
      refreshAll();
    } catch (err: any) {
      setSyncMsg(err.message || 'Live sync failed');
    } finally {
      setSyncingLive(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <SeoHead title="Newsroom CMS — RASHTRAREPORT" canonicalPath="/admin" />

      <div className="border-b-2 border-[var(--rr-border-strong)] pb-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-brand uppercase tracking-[0.18em] text-crimson font-semibold">
            Newsroom CMS • {user?.role}
          </span>
          <h1 className="font-serif text-3xl font-bold mt-1">RASHTRAREPORT Desk</h1>
          {syncMsg && <p className="text-xs text-[#1970D8] mt-1 font-medium">{syncMsg}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isEditorOrAdmin && (
            <button
              type="button"
              disabled={syncingLive}
              onClick={handleSyncLive}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[var(--rr-border-strong)] text-xs font-brand uppercase tracking-wider font-semibold hover:bg-[var(--rr-surface-muted)] disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${syncingLive ? 'animate-spin' : ''}`} />
              {syncingLive ? 'Syncing Wire...' : 'Sync Live News'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setEditorOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-crimson text-white text-xs font-brand uppercase tracking-wider font-semibold hover:bg-crimson-dark"
          >
            <Plus className="w-4 h-4" /> New Report
          </button>
        </div>
      </div>

      {/* CMS Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--rr-border)] pb-4 mb-6">
        {[
          { id: 'overview', label: 'Analytics', icon: BarChart3, show: true },
          { id: 'articles', label: 'Articles & Review', icon: FileText, show: true },
          { id: 'categories', label: 'Categories', icon: FolderOpen, show: isEditorOrAdmin },
          { id: 'media', label: 'Media Library', icon: ImageIcon, show: true },
          { id: 'users', label: 'Users & Roles', icon: Users, show: isAdmin },
          { id: 'subscribers', label: 'Newsletter', icon: Mail, show: isEditorOrAdmin },
          { id: 'settings', label: 'Site Settings', icon: Settings, show: isAdmin },
        ]
          .filter((t) => t.show)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-brand border ${
                  tab === item.id
                    ? 'bg-ink text-white border-ink dark:bg-crimson dark:border-crimson'
                    : 'border-[var(--rr-border)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Articles', val: stats.totalArticles },
              { label: 'Published', val: stats.publishedArticles },
              { label: 'Drafts / Review', val: stats.draftArticles + stats.reviewArticles },
              { label: 'Rashtra Shorts', val: stats.shortsCount },
              { label: 'Registered Users', val: stats.registeredUsers },
              { label: 'Recorded Views', val: stats.totalViews.toLocaleString() },
            ].map((card) => (
              <div
                key={card.label}
                className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4"
              >
                <span className="text-[11px] font-brand uppercase tracking-wider text-[var(--rr-text-muted)]">
                  {card.label}
                </span>
                <p className="font-serif text-3xl font-bold mt-2">{card.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5">
              <h2 className="font-brand text-xs uppercase tracking-[0.16em] text-crimson font-semibold mb-4">
                Category Breakdown
              </h2>
              <div className="divide-y divide-[var(--rr-border)] text-sm">
                {stats.categoryStats?.map((c: any) => (
                  <div key={c.slug} className="py-2.5 flex items-center justify-between">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-[var(--rr-text-muted)]">
                      {c.count} articles • {c.views.toLocaleString()} views
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5">
              <h2 className="font-brand text-xs uppercase tracking-[0.16em] text-crimson font-semibold mb-4">
                Recent Publishing Activity
              </h2>
              <div className="divide-y divide-[var(--rr-border)] text-sm">
                {stats.recentActivity?.map((a: any) => (
                  <div key={a._id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{a.title}</p>
                      <span className="text-xs text-[var(--rr-text-muted)]">
                        {a.author?.name} • {a.category?.name}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] uppercase border border-[var(--rr-border)] shrink-0">
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ARTICLES */}
      {tab === 'articles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              placeholder="Filter headlines..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="px-3 py-2 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-sm w-64"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-[var(--rr-surface)] border border-[var(--rr-border)] text-sm"
            >
              <option value="">All Statuses</option>
              <option value="published">Published</option>
              <option value="review">In Review</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="overflow-x-auto border border-[var(--rr-border)] bg-[var(--rr-surface)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--rr-border)] bg-[var(--rr-bg)] text-[11px] font-brand uppercase tracking-wider">
                <tr>
                  <th className="p-3">Headline</th>
                  <th className="p-3">Section</th>
                  <th className="p-3">Lang</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Views</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rr-border)]">
                {articlesData?.items.map((art) => (
                  <tr key={art._id}>
                    <td className="p-3 max-w-md">
                      <Link to={`/article/${art.slug}`} className="font-medium hover:text-crimson line-clamp-1">
                        {art.title}
                      </Link>
                      <span className="text-[11px] text-[var(--rr-text-muted)]">
                        {art.isShort ? 'Short • ' : ''}
                        {art.isFeatured ? 'Featured • ' : ''}
                        {formatEditorialDate(art.updatedAt)}
                      </span>
                    </td>
                    <td className="p-3 text-xs">{art.category?.name}</td>
                    <td className="p-3 text-xs uppercase">{art.language}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 text-[11px] uppercase border border-[var(--rr-border)]">
                        {art.status}
                      </span>
                    </td>
                    <td className="p-3 text-xs">{art.views}</td>
                    <td className="p-3 text-right space-x-2 whitespace-nowrap">
                      {isEditorOrAdmin && art.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => quickStatusChange(art._id, 'published')}
                          className="text-xs text-crimson font-semibold hover:underline"
                        >
                          Publish
                        </button>
                      )}
                      {isEditorOrAdmin && art.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => quickStatusChange(art._id, 'draft')}
                          className="text-xs text-[var(--rr-text-muted)] hover:underline"
                        >
                          Unpublish
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(art._id);
                          setEditorOpen(true);
                        }}
                        aria-label="Edit article"
                        className="p-1 hover:text-crimson inline-flex"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {isEditorOrAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({ type: 'article', id: art._id, label: art.title })
                          }
                          aria-label="Delete article"
                          className="p-1 text-crimson inline-flex"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CATEGORIES */}
      {tab === 'categories' && isEditorOrAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateCategory}
            className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5 space-y-3 self-start"
          >
            <h2 className="font-serif text-xl font-bold">Add Section</h2>
            <input
              required
              placeholder="Name (English)"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
            />
            <input
              placeholder="Name (Hindi)"
              value={newCatNameHi}
              onChange={(e) => setNewCatNameHi(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2 bg-crimson text-white text-xs font-brand uppercase font-semibold"
            >
              Create Category
            </button>
          </form>

          <div className="lg:col-span-2 border border-[var(--rr-border)] bg-[var(--rr-surface)] divide-y divide-[var(--rr-border)]">
            {catData?.items.map((cat) => (
              <div key={cat._id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">
                    {cat.name} {cat.nameHi ? `(${cat.nameHi})` : ''}
                  </p>
                  <span className="text-xs text-[var(--rr-text-muted)]">/{cat.slug}</span>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ type: 'category', id: cat._id, label: cat.name })}
                    className="p-1.5 text-crimson"
                    aria-label="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: MEDIA */}
      {tab === 'media' && (
        <div className="space-y-4">
          <label className="inline-flex items-center gap-2 px-4 py-2 bg-crimson text-white text-xs font-brand uppercase cursor-pointer">
            <Upload className="w-4 h-4" /> Upload Image
            <input type="file" accept="image/*" onChange={handleMediaUpload} className="hidden" />
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {mediaData?.items.map((m) => (
              <div key={m._id} className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-2">
                <img src={m.url} alt={m.altText} className="aspect-video w-full object-cover mb-2" />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate">{m.altText || m.publicId}</span>
                  {isEditorOrAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ type: 'media', id: m._id, label: m.altText || m.publicId })
                      }
                      className="text-crimson"
                      aria-label="Delete media"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === 'users' && isAdmin && (
        <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] divide-y divide-[var(--rr-border)]">
          {usersData?.items.map((u) => (
            <div key={u._id || u.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">{u.name}</p>
                <span className="text-xs text-[var(--rr-text-muted)]">{u.email}</span>
              </div>
              <select
                value={u.role}
                disabled={(u._id || u.id) === user?.id}
                onChange={(e) => handleRoleUpdate((u._id || u.id)!, e.target.value as UserRole)}
                className="px-2.5 py-1.5 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-xs"
              >
                <option value="reader">Reader</option>
                <option value="author">Author</option>
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {/* TAB: SUBSCRIBERS */}
      {tab === 'subscribers' && isEditorOrAdmin && (
        <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] divide-y divide-[var(--rr-border)]">
          {subsData?.items.map((s) => (
            <div key={s._id} className="p-3.5 flex items-center justify-between text-sm">
              <span>{s.email}</span>
              <span className="text-xs text-[var(--rr-text-muted)]">
                {s.status} • {formatEditorialDate(s.subscribedAt)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* TAB: SETTINGS */}
      {tab === 'settings' && isAdmin && settingsData?.settings && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-6 space-y-4"
        >
          <h2 className="font-serif text-xl font-bold">Publication Settings</h2>
          {settingsMsg && <p className="text-xs text-crimson font-medium">{settingsMsg}</p>}
          <div>
            <label className="block text-xs font-brand uppercase mb-1">Site Name</label>
            <input
              name="siteName"
              defaultValue={settingsData.settings.siteName}
              className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-brand uppercase mb-1">Tagline</label>
            <input
              name="tagline"
              defaultValue={settingsData.settings.tagline}
              className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-brand uppercase mb-1">
              Custom Breaking Alert Override (optional)
            </label>
            <input
              name="customAlertText"
              defaultValue={settingsData.settings.breakingNewsConfiguration?.customAlertText}
              className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
            />
          </div>
          <div className="space-y-2 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="breakingEnabled"
                defaultChecked={settingsData.settings.breakingNewsConfiguration?.enabled}
              />
              Enable Breaking News Ticker
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="showDailyBrief"
                defaultChecked={settingsData.settings.homepageConfiguration?.showDailyBrief}
              />
              Show Daily Brief Section
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="showVisualStories"
                defaultChecked={settingsData.settings.homepageConfiguration?.showVisualStories}
              />
              Show Visual Stories Section
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="showAskAi"
                defaultChecked={settingsData.settings.homepageConfiguration?.showAskAi}
              />
              Show Ask Rashtra AI Widget
            </label>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-crimson text-white text-xs font-brand uppercase font-semibold"
          >
            Save Settings
          </button>
        </form>
      )}

      <ArticleEditorModal
        open={editorOpen}
        articleId={editingId}
        categories={catData?.items || []}
        canPublish={isEditorOrAdmin}
        onClose={() => setEditorOpen(false)}
        onSaved={refreshAll}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Confirm Deletion"
        message={`Are you sure you want to permanently delete "${confirmDelete?.label}"? This action cannot be undone.`}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
