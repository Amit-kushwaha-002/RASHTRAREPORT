import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/common/SeoHead';

interface EditorialInfoPageProps {
  page: 'about' | 'contact' | 'editorial' | 'corrections' | 'privacy' | 'terms';
}

const CONTENT: Record<
  EditorialInfoPageProps['page'],
  { title: string; subtitle: string; body: string[] }
> = {
  about: {
    title: 'About RASHTRAREPORT',
    subtitle: 'Beyond the Headlines. Built for clarity, verification, and depth.',
    body: [
      'RASHTRAREPORT is an original digital news and journalism platform designed around thoughtful typography, structured explainers, geographic discovery, and swipeable short-form reporting.',
      'Note: Demonstration articles currently loaded in the archive are clearly labeled fictional demonstration stories created to showcase the platform architecture.',
    ],
  },
  contact: {
    title: 'Contact the Newsroom',
    subtitle: 'Editorial desk, corrections, and technical inquiries.',
    body: [
      'For demonstration inquiries or editorial feedback, reach out via newsroom@rashtrareport.local.',
      'Press releases, public-interest tips, and data corrections are reviewed daily by our managing desk.',
    ],
  },
  editorial: {
    title: 'Editorial Policy',
    subtitle: 'Independence, multi-mode clarity, and transparent sourcing.',
    body: [
      'Every report published on RASHTRAREPORT separates verified reporting from structured explainers and clearly labeled opinion columns.',
      'AI-assisted summaries in Ask Rashtra AI are strictly grounded in published articles and never auto-published without human editorial review.',
    ],
  },
  corrections: {
    title: 'Corrections Policy',
    subtitle: 'Prompt, visible, and accountable updates.',
    body: [
      'When factual errors occur, corrections are appended visibly at the top of the affected article with a timestamped editorial note rather than silently overwritten.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Minimal data collection and HttpOnly session security.',
    body: [
      'Authentication relies on secure HttpOnly cookies. Reader bookmarks, likes, and reading progress are private to your account and never sold to third-party brokers.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Platform usage guidelines.',
    body: [
      'RASHTRAREPORT demonstration content and original architecture are provided for platform evaluation and editorial publishing workflows.',
    ],
  },
};

export function EditorialInfoPage({ page }: EditorialInfoPageProps) {
  const info = CONTENT[page];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <SeoHead title={`${info.title} — RASHTRAREPORT`} />
      <span className="font-brand text-xs uppercase tracking-[0.18em] text-crimson font-semibold">
        RASHTRAREPORT Publication
      </span>
      <h1 className="font-serif text-4xl font-bold mt-2">{info.title}</h1>
      <p className="text-lg text-[var(--rr-text-muted)] mt-3">{info.subtitle}</p>
      <div className="border-t border-[var(--rr-border)] mt-6 pt-6 space-y-4 font-serif text-lg leading-relaxed">
        {info.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <Link
        to="/"
        className="inline-block mt-8 px-4 py-2 border border-[var(--rr-border-strong)] text-xs font-brand uppercase tracking-wider hover:border-crimson"
      >
        Back to Home
      </Link>
    </div>
  );
}
