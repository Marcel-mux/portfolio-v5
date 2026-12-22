import type { ViewKey } from '../data/portfolio';

interface NavBarProps {
  activeView: ViewKey;
  inverted: boolean;
  onSelect: (view: ViewKey) => void;
}

const ITEMS: Array<{ key: ViewKey; label: string }> = [
  { key: 'about', label: 'ABOUT' },
  { key: 'work', label: 'WORK' },
  { key: 'contact', label: 'CONTACT' },
];

export function NavBar({ activeView, inverted, onSelect }: NavBarProps) {
  return (
    <header className={`top-nav${inverted ? ' is-inverted' : ''}`}>
      <button
        type="button"
        className="nav-brand"
        aria-label="Return to 3D Work Space"
        onClick={() => onSelect('work')}
      >
        <svg
          className="nav-mark"
          viewBox="6 12 52 40"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M6 52V12h11l12 18v20L17 32v20H6Z" />
          <path d="M58 52V12H47L35 30v20l12-18v20h11Z" />
        </svg>
        <span className="nav-brand__label">MARCEL // ARCHIVE</span>
      </button>

      <nav aria-label="Primary navigation" className="top-nav__bracket">
        <span className="top-nav__glyph" aria-hidden="true">[</span>
        {ITEMS.map((item) => {
          const active = activeView === item.key;
          return (
            <button
              key={item.key}
              type="button"
              className={`top-nav__item${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelect(item.key)}
            >
              {item.label}
            </button>
          );
        })}
        <span className="top-nav__glyph" aria-hidden="true">]</span>
      </nav>
    </header>
  );
}
