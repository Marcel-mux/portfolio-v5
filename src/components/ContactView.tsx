import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import { LocalTime, Socials } from './Brand';

export function ContactView() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(id);
  }, [message]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(SITE_META.email);
      setMessage('Copied');
    } catch {
      setMessage('Select the address to copy it');
    }
  }

  return (
    <footer className="contact" id="contact">
      <div className="page">
        <div className="footer-top" data-reveal="up">
          <span className="eyebrow mono">Get in touch</span>
          <LocalTime pulse />
        </div>
        <h2 className="mask-heading" data-reveal="up" style={{ '--d': '80ms' } as CSSProperties}>
          <span className="mask-line">
            <span>
              <a href={'mailto:' + SITE_META.email}>
                Let’s talk
                <ArrowUpRight strokeWidth={2.25} />
              </a>
            </span>
          </span>
        </h2>
        <div className="email" data-reveal="up" style={{ '--d': '160ms' } as CSSProperties}>
          <a href={'mailto:' + SITE_META.email}>{SITE_META.email}</a>
          <button
            className={`circle ${message === 'Copied' ? 'is-copied' : ''}`}
            aria-label="Copy email address"
            onClick={copyEmail}
          >
            {message === 'Copied' ? <Check size={18} /> : <Copy size={18} />}
          </button>
          <span className={`mono copy-status ${message ? 'is-visible' : ''}`} role="status">
            {message}
          </span>
        </div>
        <div className="footer-bottom" data-reveal="up" style={{ '--d': '220ms' } as CSSProperties}>
          <span className="mono">© {new Date().getFullYear()} Marcelino Turangan</span>
          <Socials />
          <a className="text-link" href="#home">
            Back to top <ArrowUp size={17} />
          </a>
        </div>
      </div>
    </footer>
  );
}
