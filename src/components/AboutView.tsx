import { useState, type CSSProperties } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { SITE_META } from '../data/portfolio';

const skills = [
  [
    'AI agents & bots',
    'I connect AI agents to Discord, WhatsApp, and Telegram so people can work with them in the conversations they already use. Hermes Agent and 9Router handle sessions and model routing.',
  ],
  [
    'Web apps & PWAs',
    'I design and build React and Next.js apps, from coffee menus that take orders to mobile dashboards for managing a server.',
  ],
  [
    'Linux & cloud operations',
    'I run services on ARM64 servers with systemd and Docker, with scheduled backups, monitoring, and automated recovery.',
  ],
  [
    'System architecture',
    'I connect phones, workstations, and cloud servers through a private Tailscale mesh. The goal is to keep admin tools within reach without exposing them to the public internet.',
  ],
];

export function AboutView() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="about section" id="about" aria-labelledby="about-title">
      <div className="page about-inner">
        <figure data-reveal="media">
          <div className="about-frame">
            <img
              src={SITE_META.portrait}
              width="1293"
              height="1440"
              loading="lazy"
              alt="Marcel in a black cap and sunglasses"
            />
          </div>
          <figcaption className="mono">
            {SITE_META.fullName} <span>IKN, ID</span>
          </figcaption>
        </figure>
        <div>
          <h2 id="about-title" className="mask-heading" data-reveal="up">
            <span className="mask-line">
              <span>
                About me<i className="heading-dot">.</i>
              </span>
            </span>
          </h2>
          <p data-reveal="up" style={{ '--d': '90ms' } as CSSProperties}>
            I’m Marcel, an independent developer and Linux sysadmin based in Nusantara, East Kalimantan.
          </p>
          <p data-reveal="up" style={{ '--d': '160ms' } as CSSProperties}>
            My work spans the software people use and the servers it runs on. I build web apps for local
            businesses and run a self-hosted network of AI agents.
          </p>
          <div className="skills" data-reveal="up" style={{ '--d': '220ms' } as CSSProperties}>
            {skills.map(([label, description], i) => {
              const isOpen = openIndex === i;
              const panelId = `skill-panel-${i}`;
              return (
                <div className={`skill-item ${isOpen ? 'is-open' : ''}`} key={label}>
                  <h3>
                    <button
                      type="button"
                      className="skill-trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : i)}
                    >
                      <span>{label}</span>
                      <Plus size={21} aria-hidden="true" />
                    </button>
                  </h3>
                  <div id={panelId} className="skill-panel" aria-hidden={!isOpen}>
                    <div className="skill-panel-inner">
                      <p>{description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <a
            className="text-link"
            href={SITE_META.cvUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-reveal="up"
            style={{ '--d': '260ms' } as CSSProperties}
          >
            View CV <ArrowUpRight size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}
