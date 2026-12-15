import { Link } from 'react-router-dom';

interface WordmarkProps {
  compact?: boolean;
  inverted?: boolean;
  showSubline?: boolean;
}

export function Wordmark({
  compact = false,
  inverted = false,
  showSubline = false,
}: WordmarkProps) {
  return (
    <Link
      to="/"
      className="inline-flex flex-col group focus-visible:outline-crimson"
      aria-label="RASHTRAREPORT Home"
    >
      <span className="inline-flex items-center gap-2.5 sm:gap-3">
        <span
          aria-hidden="true"
          className={`inline-flex items-center justify-center rounded-lg bg-[#1970D8] text-white font-brand font-extrabold tracking-tight shrink-0 ${
            compact ? 'w-8 h-8 text-sm' : 'w-10 h-10 sm:w-11 sm:h-11 text-base sm:text-lg'
          }`}
        >
          RR
        </span>

        <span className="flex flex-col leading-none">
          <span
            className={`font-brand font-extrabold uppercase tracking-[0.04em] ${
              compact ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
            } ${inverted ? 'text-white' : 'text-[#0F1E33] dark:text-white'}`}
          >
            RASHTRA
          </span>
          <span
            className={`font-brand font-bold uppercase tracking-[0.08em] mt-0.5 ${
              compact ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'
            } ${inverted ? 'text-[#64A8E8]' : 'text-[#3A84D6] dark:text-[#64A8E8]'}`}
          >
            REPORT
          </span>
        </span>
      </span>

      {showSubline && (
        <span className="mt-2.5 pt-2 border-t border-white/40 text-[10px] font-brand font-medium uppercase tracking-[0.32em] text-white/90">
          INDIA&apos;S VOICE
        </span>
      )}
    </Link>
  );
}
