import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Mark } from './Brand';

const sections = ['Home', 'Work', 'About', 'Contact'];

export function NavBar() {
  const [active, setActive] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const anchors = sections.map((s) => document.getElementById(s.toLowerCase())!);
    function update() {
      const last = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const visible = anchors.filter((el) => el.getBoundingClientRect().top <= window.innerHeight * 0.4);
      setActive(last ? 'contact' : (visible.at(-1)?.id ?? 'home'));
      setScrolled(window.scrollY > 28);
    }
    update();
    window.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <header
      className={`header ${scrolled ? 'scrolled' : ''} ${open ? 'expanded' : ''}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="page header-inner">
        <a href="#home" aria-label="Marcelino Turangan home" onClick={() => setOpen(false)}>
          <Mark />
        </a>
        <button
          className="menu-button"
          ref={toggle}
          aria-expanded={open}
          aria-controls="navigation"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="navigation" aria-label="Main">
          {sections.map((section) => {
            const id = section.toLowerCase();
            return (
              <a
                key={id}
                href={'#' + id}
                onClick={() => setOpen(false)}
                aria-current={active === id ? 'location' : undefined}
              >
                {section}
              </a>
            );
          })}
        </nav>
        <a className="talk pill" href="#contact" onClick={() => setOpen(false)}>
          Let’s talk <ArrowUpRight size={18} />
        </a>
      </div>
      <div className="scroll-progress" aria-hidden="true" />
    </header>
  );
}
