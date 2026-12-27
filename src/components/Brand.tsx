import { ArrowUpRight, Globe2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SITE_META } from '../data/portfolio';

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 62 36" fill="currentColor" aria-hidden="true">
      <path d="M0 35 10 1h11l4 17L38 1h11L39 35H28l5-16-13 16-4-16-5 16Z" />
      <circle cx="52" cy="29" r="6" fill="var(--orange)" />
    </svg>
  );
}

const formatClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: SITE_META.timezone,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function LocalTime({ pulse = false }: { pulse?: boolean }) {
  const [time, setTime] = useState(() => formatClock.format(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setTime(formatClock.format(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="local-time mono">
      {pulse ? <span className="live-dot" aria-hidden="true" /> : <Globe2 size={17} strokeWidth={1.6} />}
      IKN, Indonesia
      <span className="dash" />
      <time>
        {time} {SITE_META.tzLabel}
      </time>
    </div>
  );
}

export function Socials() {
  return (
    <div className="socials">
      <a target="_blank" rel="noopener noreferrer" href={SITE_META.github}>
        GitHub <ArrowUpRight />
      </a>
      <a target="_blank" rel="noopener noreferrer" href={SITE_META.threads}>
        Threads <ArrowUpRight />
      </a>
    </div>
  );
}
