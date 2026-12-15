import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { Wordmark } from './Wordmark';

const FOOTER_CATEGORIES = [
  { slug: 'india', key: 'nav.india' },
  { slug: 'world', key: 'nav.world' },
  { slug: 'politics', key: 'nav.politics' },
  { slug: 'madhya-pradesh', key: 'nav.madhyaPradesh' },
  { slug: 'business', key: 'nav.business' },
  { slug: 'technology', key: 'nav.technology' },
  { slug: 'science', key: 'nav.science' },
  { slug: 'health', key: 'nav.health' },
  { slug: 'sports', key: 'nav.sports' },
  { slug: 'opinion', key: 'nav.opinion' },
];

export function Footer() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await apiFetch<{ message: string }>('/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setStatus({ type: 'ok', msg: res.message });
      setEmail('');
    } catch (err: any) {
      setStatus({ type: 'err', msg: err.message || 'Unable to subscribe' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#0F1E33] text-paper border-t border-white/10 mt-16 pb-20 lg:pb-8">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-4">
          <Wordmark inverted showSubline />
          <p className="text-sm text-white/70 leading-relaxed max-w-sm">
            A modern digital news and journalism platform delivering verified national reports,
            data-driven stories, and real-time updates across India.
          </p>
          <div className="flex items-center gap-4 text-xs uppercase tracking-wider text-gold">
            <a href="https://x.com" target="_blank" rel="noreferrer" className="hover:underline">
              X / Twitter
            </a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" className="hover:underline">
              YouTube
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:underline">
              Instagram
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:underline">
              LinkedIn
            </a>
          </div>
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-brand text-xs uppercase tracking-[0.18em] text-gold mb-4">
            {t('footer.categories')}
          </h3>
          <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-white/80">
            {FOOTER_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to={`/category/${c.slug}`} className="hover:text-white hover:underline">
                  {t(c.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="font-brand text-xs uppercase tracking-[0.18em] text-gold mb-4">
            {t('footer.company')}
          </h3>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link to="/about" className="hover:text-white hover:underline">{t('footer.about')}</Link></li>
            <li><Link to="/contact" className="hover:text-white hover:underline">{t('footer.contact')}</Link></li>
            <li><Link to="/editorial-policy" className="hover:text-white hover:underline">{t('footer.editorialPolicy')}</Link></li>
            <li><Link to="/corrections-policy" className="hover:text-white hover:underline">{t('footer.correctionsPolicy')}</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-white hover:underline">{t('footer.privacy')}</Link></li>
            <li><Link to="/terms" className="hover:text-white hover:underline">{t('footer.terms')}</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="font-brand text-xs uppercase tracking-[0.18em] text-gold mb-3">
            {t('home.newsletterTitle')}
          </h3>
          <p className="text-xs text-white/70 mb-3 leading-relaxed">
            {t('home.newsletterSub')}
          </p>
          <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('home.newsletterPlaceholder')}
              aria-label="Newsletter email"
              className="px-3 py-2 bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/40 outline-none focus:border-gold"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-crimson text-white text-xs font-brand font-semibold uppercase tracking-wider hover:bg-crimson-dark transition-colors disabled:opacity-60"
            >
              {submitting ? t('common.loading') : t('home.subscribe')}
            </button>
          </form>
          {status && (
            <p className={`mt-2 text-xs ${status.type === 'ok' ? 'text-gold' : 'text-red-400'}`}>
              {status.msg}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/55">
          <span>© {new Date().getFullYear()} {t('footer.rights')}</span>
          <span>Demonstration data labeled clearly — not affiliated with any legacy broadcaster.</span>
        </div>
      </div>
    </footer>
  );
}
