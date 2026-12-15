import { Link } from 'react-router-dom';

interface WordmarkProps {
  compact?: boolean;
  inverted?: boolean;
}

export function Wordmark({ compact = false, inverted = false }: WordmarkProps) {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 group focus-visible:outline-crimson"
      aria-label="RASHTRAREPORT Home"
    >
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-7 h-7 bg-crimson text-white font-brand font-bold text-sm tracking-tighter shrink-0"
      >
        R
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-brand font-bold tracking-[-0.03em] ${
            compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
          } ${inverted ? 'text-white' : 'text-[var(--rr-text)]'}`}
        >
          RASHTRA<span className="text-crimson">REPORT</span>
        </span>
        {!compact && (
          <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--rr-text-muted)] mt-0.5">
            Beyond the Headlines.
          </span>
        )}
      </span>
    </Link>
  );
}
