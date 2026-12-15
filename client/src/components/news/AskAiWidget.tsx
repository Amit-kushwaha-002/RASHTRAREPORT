import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';

interface AiResult {
  label: string;
  answer: string;
  sources: Array<{ title: string; slug: string; category: string }>;
  disclaimer: string;
}

export function AskAiWidget() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiResult | null>(null);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 3) return;
    setLoading(true);
    try {
      const res = await apiFetch<AiResult>('/ai/ask', {
        method: 'POST',
        body: JSON.stringify({
          question: question.trim(),
          language: i18n.language === 'hi' ? 'hi' : 'en',
        }),
      });
      setResult(res);
    } catch {
      navigate(`/ask?q=${encodeURIComponent(question.trim())}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 py-10">
      <div className="border border-[var(--rr-border-strong)] bg-[var(--rr-surface)] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-brand uppercase tracking-[0.18em] text-crimson font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              Perplexity-Inspired Grounded Briefs
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
              {t('home.askAiTitle')}
            </h2>
            <p className="text-sm text-[var(--rr-text-muted)] mt-1">{t('home.askAiSub')}</p>
          </div>

          <form onSubmit={handleAsk} className="flex-1 flex flex-col sm:flex-row gap-2 max-w-2xl">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t('home.askAiPlaceholder')}
              aria-label={t('home.askAiTitle')}
              className="flex-1 px-4 py-3 bg-[var(--rr-bg)] border border-[var(--rr-border)] text-sm outline-none focus:border-crimson"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-3 bg-ink dark:bg-crimson text-white text-xs font-brand font-semibold uppercase tracking-wider hover:bg-crimson transition-colors disabled:opacity-60"
            >
              {loading ? t('common.loading') : t('home.askButton')}
            </button>
          </form>
        </div>

        {result && (
          <div className="mt-6 pt-6 border-t border-[var(--rr-border)] space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-brand uppercase tracking-wider px-2 py-0.5 bg-[var(--rr-surface-muted)] border border-[var(--rr-border)]">
                {result.label}
              </span>
              <Link
                to={`/ask?q=${encodeURIComponent(question)}`}
                className="text-xs font-semibold text-crimson inline-flex items-center gap-1 hover:underline"
              >
                Open full Ask Rashtra AI thread <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <p className="text-sm whitespace-pre-line leading-relaxed">{result.answer}</p>
            {result.sources?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {result.sources.map((src) => (
                  <Link
                    key={src.slug}
                    to={`/article/${src.slug}`}
                    className="text-xs px-2.5 py-1 border border-[var(--rr-border)] hover:border-crimson transition-colors"
                  >
                    {src.title}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
