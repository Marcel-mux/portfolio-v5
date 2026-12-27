import { useState, type CSSProperties } from 'react';
import { ArrowUpRight, Box, LayoutGrid, List } from 'lucide-react';
import { PROJECTS } from '../data/portfolio';

interface WorkProps {
  openGallery: () => void;
  openProject: (index: number) => void;
}

export function Work({ openGallery, openProject }: WorkProps) {
  const [list, setList] = useState(false);
  const [switched, setSwitched] = useState(false);

  function switchView(nextList: boolean) {
    if (nextList === list) return;
    setSwitched(true);
    setList(nextList);
  }

  return (
    <section className="work section" id="work" aria-labelledby="work-title">
      <div className="page">
        <div className="work-head" data-reveal="up">
          <h2 id="work-title" className="mask-heading">
            <span className="mask-line">
              <span>
                Selected work<sup className="count-pop">({String(PROJECTS.length).padStart(2, '0')})</sup>
              </span>
            </span>
          </h2>
          <div className="layout-switcher">
            <button className="pill" onClick={openGallery}>
              <Box size={18} />
              3D gallery
            </button>
            <button
              className="circle"
              aria-label="Grid view"
              aria-pressed={!list}
              onClick={() => switchView(false)}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              className="circle"
              aria-label="List view"
              aria-pressed={list}
              onClick={() => switchView(true)}
            >
              <List size={20} />
            </button>
          </div>
        </div>
        <ul
          key={list ? 'list' : 'grid'}
          className={`${list ? 'project-list' : 'project-grid'} ${switched ? 'is-swapped' : ''}`}
        >
          {PROJECTS.map((item, i) => (
            <li
              key={item.slug}
              className="project-item"
              data-reveal={switched ? undefined : 'card'}
              style={
                {
                  '--col': list ? Math.min(i, 3) : i % 2,
                  '--swap': Math.min(i, 4),
                } as CSSProperties
              }
            >
              <a
                className="project"
                href={'#work/' + item.slug}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  openProject(i);
                }}
              >
                <div className="poster">
                  <img src={item.poster} alt="" loading="lazy" width="1024" height="1024" />
                  <span className="poster-badge mono" aria-hidden="true">
                    {item.index}
                  </span>
                </div>
                <span className="mono number">{item.index}</span>
                <h3>{item.fullTitle}</h3>
                <span className="mono category">
                  {item.category} <span>/</span> {item.year}
                </span>
                <ArrowUpRight className="project-arrow" strokeWidth={1.5} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
