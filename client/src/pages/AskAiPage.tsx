import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Send, Sparkles, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '@/services/api';
import { SeoHead } from '@/components/common/SeoHead';

interface AiTurn {
  question: string;
  answer: string;
  label: string;
  disclaimer: string;
  aiGenerated: boolean;
  sources: Array<{ title: string; slug: string; category: string; publishedAt?: string }>;
}

const STARTER_QUESTIONS = [
  'Why is India’s high-speed freight corridor important for supply chains?',
  'Summarize Bhopal and Indore solar-powered electric bus grid in 5 points.',
  'What did the parliamentary panel recommend for municipal green bonds?',
  'Explain ISRO thermal imaging heat island mapping in simple language.',
];

export function AskAiPage() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const articleSlug = searchParams.get('article') || '';
  const initialQ = searchParams.get('q') || '';

  const [input, setInput] = useState(initialQ);
  const [turns, setTurns] = useState<AiTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submitQuestion = async (questionText: string) => {
    const clean = questionText.trim();
    if (clean.length < 3) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<Omit<AiTurn, 'question'>>('/ai/ask', {
        method: 'POST',
        body: JSON.stringify({
          question: clean,
          articleSlug: articleSlug || undefined,
          language: i18n.language === 'hi' ? 'hi' : 'en',
        }),
      });
      setTurns((prev) => [...prev, { question: clean, ...res }]);
      setInput('');
    } catch (err: any) {
      setError(err.message || 'Unable to process question');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQ) {
      submitQuestion(initialQ);
    } else if (articleSlug) {
      submitQuestion('Explain this news in simple language and give me key takeaways.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <SeoHead
        title={`${t('home.askAiTitle')} — RASHTRAREPORT`}
        description="Conversational journalism assistant grounded strictly in published RASHTRAREPORT articles."
        canonicalPath="/ask"
      />

      <header className="border-b-2 border-[var(--rr-border-strong)] pb-5 mb-6">
        <div className="inline-flex items-center gap-2 text-xs font-brand uppercase tracking-[0.18em] text-crimson font-semibold">
          <Sparkles className="w-4 h-4 text-gold" /> Grounded Journalism Discovery
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-1">{t('home.askAiTitle')}</h1>
        <p className="text-sm text-[var(--rr-text-muted)] mt-2">{t('home.askAiSub')}</p>
        {articleSlug && (
          <p className="text-xs mt-2 text-crimson font-medium">
            Focused on article: <Link to={`/article/${articleSlug}`} className="underline">{articleSlug}</Link>
          </p>
        )}
      </header>

      {turns.length === 0 && (
        <div className="mb-8">
          <p className="text-xs font-brand uppercase tracking-wider text-[var(--rr-text-muted)] mb-3">
            Suggested Questions
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STARTER_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitQuestion(q)}
                className="text-left p-4 border border-[var(--rr-border)] bg-[var(--rr-surface)] hover:border-crimson text-sm transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-6 mb-8">
        {turns.map((turn, idx) => (
          <div key={idx} className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5 sm:p-6 space-y-4">
            <div className="border-b border-[var(--rr-border)] pb-3">
              <span className="text-[11px] font-brand uppercase tracking-wider text-[var(--rr-text-muted)]">
                Your Question
              </span>
              <h2 className="font-serif text-xl font-semibold mt-0.5">{turn.question}</h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-brand uppercase tracking-wider px-2.5 py-1 bg-[var(--rr-surface-muted)] border border-[var(--rr-border)]">
                <ShieldCheck className="w-3.5 h-3.5 text-crimson" />
                {turn.label}
              </span>
            </div>

            <div className="text-sm leading-relaxed whitespace-pre-line">{turn.answer}</div>

            {turn.sources.length > 0 && (
              <div className="pt-3 border-t border-[var(--rr-border)]">
                <p className="text-[11px] font-brand uppercase tracking-wider text-[var(--rr-text-muted)] mb-2">
                  Cited RASHTRAREPORT Sources
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {turn.sources.map((src) => (
                    <Link
                      key={src.slug}
                      to={`/article/${src.slug}`}
                      className="p-3 border border-[var(--rr-border)] hover:border-crimson flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium line-clamp-2">{src.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-crimson" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-[var(--rr-text-muted)] italic">{turn.disclaimer}</p>
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-crimson mb-3">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(input);
        }}
        className="flex gap-2 sticky bottom-20 lg:bottom-4 bg-[var(--rr-bg)] py-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('home.askAiPlaceholder')}
          className="flex-1 px-4 py-3 bg-[var(--rr-surface)] border border-[var(--rr-border-strong)] text-sm outline-none focus:border-crimson"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-3 bg-crimson text-white text-xs font-brand font-semibold uppercase tracking-wider inline-flex items-center gap-2 hover:bg-crimson-dark disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {loading ? t('common.loading') : t('home.askButton')}
        </button>
      </form>
    </div>
  );
}
