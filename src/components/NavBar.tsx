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
        <span className="nav-dot" aria-hidden="true" />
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
