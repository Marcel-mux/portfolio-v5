import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { PROJECTS } from '../data/portfolio';

interface DetailProps {
  index: number;
  direction?: -1 | 0 | 1;
  close: () => void;
  step: (offset: number) => void;
}

export function DetailView({ index, direction = 0, close, step }: DetailProps) {
  const project = PROJECTS[index];
  const media = [{ src: project.poster, alt: project.posterAlt }, ...project.frames];
  const [slide, setSlide] = useState(0);
  const touch = useRef({ x: 0, y: 0 });
  const bodyMotion = direction === 1 ? 'case-body--next' : direction === -1 ? 'case-body--prev' : '';

  return (
    <article className="case">
      <div className="case-top">
        <button className="text-link" onClick={close}>
          <X size={19} /> Close
        </button>
        <div className="case-controls">
          <span className="mono">
            {project.index} / {String(PROJECTS.length).padStart(2, '0')}
          </span>
          <button className="circle" aria-label="Previous project" onClick={() => step(-1)}>
            <ArrowLeft />
          </button>
          <button className="circle" aria-label="Next project" onClick={() => step(1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className={`case-body ${bodyMotion}`}>
        <div className="media">
          <div
            className="frame"
            onTouchStart={(e) => {
              const { clientX: x, clientY: y } = e.touches[0];
              touch.current = { x, y };
            }}
            onTouchEnd={(e) => {
              const dx = touch.current.x - e.changedTouches[0].clientX;
              const dy = touch.current.y - e.changedTouches[0].clientY;
              if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.6)) step(Math.sign(dx));
            }}
          >
            <a
              href={media[slide].src}
              aria-label="Open full-size image in a new tab"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img src={media[slide].src} key={slide} alt={media[slide].alt} />
            </a>
          </div>
          <div className="thumbnails">
            {media.map(({ src, alt }, i) => (
              <button key={src} aria-pressed={slide === i} onClick={() => setSlide(i)}>
                <img src={src} alt={alt} />
              </button>
            ))}
          </div>
        </div>
        <div className="story">
          <p className="eyebrow mono">
            {project.category} / {project.year}
          </p>
          <h2 id="project-title">
            {project.fullTitle}
            <i>.</i>
          </h2>
          <p className="lead">{project.summary}</p>
          <div className="case-links">
            {project.live && (
              <a className="primary pill" href={project.live} target="_blank" rel="noopener noreferrer">
                Live site <ArrowUpRight size={17} />
              </a>
            )}
            <a className="pill" href={project.github} target="_blank" rel="noopener noreferrer">
              GitHub <ArrowUpRight size={17} />
            </a>
          </div>
          {project.liveNote && <small>{project.liveNote}</small>}
          <dl className="stats">
            {project.stats.map((stat) => (
              <div key={stat.label}>
                <dt className="mono">{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
          <h3>Behind the build</h3>
          {project.brief.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <dl className="credits">
            <div>
              <dt className="mono">Project</dt>
              <dd>{project.client}</dd>
            </div>
            <div>
              <dt className="mono">Role</dt>
              <dd>{project.role}</dd>
            </div>
            <div>
              <dt className="mono">Stack</dt>
              <dd>{project.stack.join(' · ')}</dd>
            </div>
          </dl>
        </div>
      </div>
    </article>
  );
}
