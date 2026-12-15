import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Clock, Heart, LogOut, Settings, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Article, Category, Language, ThemePreference } from '@/types';
import { SeoHead } from '@/components/common/SeoHead';

export function ProfilePage() {
  const { user, logout, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') || 'saved';
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [region, setRegion] = useState(user?.preferences?.region || 'India');
  const [selectedCats, setSelectedCats] = useState<string[]>(user?.preferences?.categories || []);
  const [profileMsg, setProfileMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const { data: bookmarksData } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: () => apiFetch<{ items: Article[] }>('/bookmarks'),
  });

  const { data: likesData } = useQuery({
    queryKey: ['likes'],
    queryFn: () => apiFetch<{ items: Article[] }>('/likes'),
  });

  const { data: historyData } = useQuery({
    queryKey: ['history'],
    queryFn: () => apiFetch<{ items: Article[] }>('/history'),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ items: Category[] }>('/categories'),
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          bio,
          preferences: {
            categories: selectedCats,
            language: i18n.language as Language,
            theme,
            region,
          },
        }),
      });
      await refreshUser();
      setProfileMsg('Profile and preferences saved.');
    } catch (err: any) {
      setProfileMsg(err.message || 'Could not update profile');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setPwMsg('Password updated.');
    } catch (err: any) {
      setPwMsg(err.message || 'Failed to update password');
    }
  };

  const removeBookmark = async (articleId: string) => {
    await apiFetch(`/bookmarks/${articleId}`, { method: 'DELETE' });
    queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <SeoHead title="Profile — RASHTRAREPORT" canonicalPath="/profile" />

      <div className="border-b-2 border-[var(--rr-border-strong)] pb-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-brand uppercase tracking-[0.18em] text-crimson font-semibold">
            {user.role} Account
          </span>
          <h1 className="font-serif text-3xl font-bold mt-1">{user.name}</h1>
          <p className="text-sm text-[var(--rr-text-muted)]">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {['author', 'editor', 'admin'].includes(user.role) && (
            <Link
              to="/admin"
              className="px-4 py-2 bg-crimson text-white text-xs font-brand uppercase tracking-wider font-semibold"
            >
              Open Newsroom CMS
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[var(--rr-border)] hover:border-crimson text-xs font-brand uppercase"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--rr-border)] pb-4 mb-6">
        {[
          { id: 'saved', label: `Saved (${bookmarksData?.items.length || 0})`, icon: Bookmark },
          { id: 'liked', label: `Liked (${likesData?.items.length || 0})`, icon: Heart },
          { id: 'history', label: `History (${historyData?.items.length || 0})`, icon: Clock },
          { id: 'settings', label: 'Preferences & Security', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-brand border ${
                activeTab === tab.id
                  ? 'bg-ink text-white border-ink dark:bg-crimson dark:border-crimson'
                  : 'border-[var(--rr-border)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'saved' && (
        <div className="space-y-3">
          {(bookmarksData?.items || []).length === 0 ? (
            <p className="text-sm text-[var(--rr-text-muted)]">No saved articles yet.</p>
          ) : (
            bookmarksData?.items.map((item) => (
              <div
                key={item._id}
                className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-crimson font-semibold">
                    {item.category?.name}
                  </span>
                  <Link
                    to={`/article/${item.slug}`}
                    className="block font-serif text-lg font-semibold hover:text-crimson"
                  >
                    {item.title}
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => removeBookmark(item._id)}
                  aria-label="Remove bookmark"
                  className="p-2 text-[var(--rr-text-muted)] hover:text-crimson"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'liked' && (
        <div className="space-y-3">
          {(likesData?.items || []).length === 0 ? (
            <p className="text-sm text-[var(--rr-text-muted)]">No liked articles yet.</p>
          ) : (
            likesData?.items.map((item) => (
              <Link
                key={item._id}
                to={`/article/${item.slug}`}
                className="block border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 hover:border-crimson"
              >
                <span className="text-[11px] uppercase tracking-wider text-crimson font-semibold">
                  {item.category?.name}
                </span>
                <h3 className="font-serif text-lg font-semibold mt-0.5">{item.title}</h3>
              </Link>
            ))
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3">
          {(historyData?.items || []).length === 0 ? (
            <p className="text-sm text-[var(--rr-text-muted)]">No reading history recorded yet.</p>
          ) : (
            historyData?.items.map((item) => (
              <Link
                key={item._id}
                to={`/article/${item.slug}`}
                className="block border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 hover:border-crimson"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-crimson font-semibold">
                      {item.category?.name}
                    </span>
                    <h3 className="font-serif text-lg font-semibold mt-0.5">{item.title}</h3>
                  </div>
                  <span className="text-xs font-mono text-[var(--rr-text-muted)]">
                    {item.readingProgress || 0}% read
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form
            onSubmit={handleSaveProfile}
            className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-bold">Profile & Preferences</h2>
            {profileMsg && <p className="text-xs text-crimson font-medium">{profileMsg}</p>}
            <div>
              <label className="block text-xs font-brand uppercase mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-brand uppercase mb-1">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Language</label>
                <select
                  value={i18n.language}
                  onChange={(e) => i18n.changeLanguage(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-brand uppercase mb-1">Theme</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as ThemePreference)}
                  className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
                >
                  <option value="system">System</option>
                  <option value="light">Light (Warm Paper)</option>
                  <option value="dark">Dark (Charcoal)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-brand uppercase mb-1">Preferred Region</label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-brand uppercase mb-2">Followed Sections</label>
              <div className="flex flex-wrap gap-2">
                {categoriesData?.items.map((cat) => {
                  const active = selectedCats.includes(cat.slug);
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() =>
                        setSelectedCats((prev) =>
                          active ? prev.filter((s) => s !== cat.slug) : [...prev, cat.slug]
                        )
                      }
                      className={`px-2.5 py-1 text-xs border ${
                        active ? 'bg-crimson text-white border-crimson' : 'border-[var(--rr-border)]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-crimson text-white text-xs font-brand uppercase tracking-wider font-semibold"
            >
              Save Preferences
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-6 space-y-4 self-start"
          >
            <h2 className="font-serif text-xl font-bold">Change Password</h2>
            {pwMsg && <p className="text-xs text-crimson font-medium">{pwMsg}</p>}
            <div>
              <label className="block text-xs font-brand uppercase mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-brand uppercase mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-ink dark:bg-crimson text-white text-xs font-brand uppercase tracking-wider font-semibold"
            >
              Update Password
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
