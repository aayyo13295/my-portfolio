
import { useEffect, type CSSProperties } from 'react';
import './App.css';
import Contour from './Contour';
import HeroCanvas from './HeroCanvas';
import { skills } from './skillIcons';

function App() {
  const SUB_DELAY_MS = 500;

  useEffect(() => {
    let timer: number | undefined;

    const animateText = (elems: HTMLCollectionOf<Element>) => {
      let count = 1;

      if (timer) clearInterval(timer);

      const elements = Array.from(elems);
      const originalTexts = elements.map(
        (elem) => elem.textContent ?? ''
      );

      timer = window.setInterval(() => {
        elements.forEach((elem, index) => {
          if (elem instanceof HTMLElement) {
            const text = originalTexts[index];
            const rest = document.createElement('span');
            rest.style.visibility = 'hidden';
            rest.textContent = text.slice(count);
            elem.replaceChildren(text.slice(0, count), rest);
            elem.style.visibility = 'visible';
          }
        });

        if (count >= Math.max(...originalTexts.map(text => text.length))) {
          clearInterval(timer);
        }

        count++;
      }, 25);
    };

    const fadeIn = () => {
      const elements = document.querySelectorAll('.fade-in');

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0,
          rootMargin: '0px 0px -50px 0px',
        }
      );

      elements.forEach((element) => observer.observe(element));

      return observer;
    };

    const heroMain = document.getElementsByClassName('hero-sub');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const subTimer = window.setTimeout(
      () => animateText(heroMain),
      reduced ? 0 : SUB_DELAY_MS
    );

    const observer = fadeIn();

    return () => {
      window.clearTimeout(subTimer);
      if (timer) clearInterval(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <header className="header">
        <nav className="header-nav" aria-label="Social links">
          <a
            href="https://x.com/K1nak0_dayo"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="X"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="M12.6 0.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867 -5.07 -4.425 5.07H0.316l5.733 -6.57L0 0.75h5.063l3.495 4.633L12.601 0.75Zm-0.86 13.028h1.36L4.323 2.145H2.865z"
              />
            </svg>
          </a>

          <a
            href="https://github.com/k1n3k0"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 -0.5 25 25"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="m12.301 0h.093c2.242 0 4.34.613 6.137 1.68l-.055-.031c1.871 1.094 3.386 2.609 4.449 4.422l.031.058c1.04 1.769 1.654 3.896 1.654 6.166 0 5.406-3.483 10-8.327 11.658l-.087.026c-.063.02-.135.031-.209.031-.162 0-.312-.054-.433-.144l.002.001c-.128-.115-.208-.281-.208-.466 0-.005 0-.01 0-.014v.001q0-.048.008-1.226t.008-2.154c.007-.075.011-.161.011-.249 0-.792-.323-1.508-.844-2.025.618-.061 1.176-.163 1.718-.305l-.076.017c.573-.16 1.073-.373 1.537-.642l-.031.017c.508-.28.938-.636 1.292-1.058l.006-.007c.372-.476.663-1.036.84-1.645l.009-.035c.209-.683.329-1.468.329-2.281 0-.045 0-.091-.001-.136v.007c0-.022.001-.047.001-.072 0-1.248-.482-2.383-1.269-3.23l.003.003c.168-.44.265-.948.265-1.479 0-.649-.145-1.263-.404-1.814l.011.026c-.115-.022-.246-.035-.381-.035-.334 0-.649.078-.929.216l.012-.005c-.568.21-1.054.448-1.512.726l.038-.022-.609.384c-.922-.264-1.981-.416-3.075-.416s-2.153.152-3.157.436l.081-.02q-.256-.176-.681-.433c-.373-.214-.814-.421-1.272-.595l-.066-.022c-.293-.154-.64-.244-1.009-.244-.124 0-.246.01-.364.03l.013-.002c-.248.524-.393 1.139-.393 1.788 0 .531.097 1.04.275 1.509l-.01-.029c-.785.844-1.266 1.979-1.266 3.227 0 .025 0 .051.001.076v-.004c-.001.039-.001.084-.001.13 0 .809.12 1.591.344 2.327l-.015-.057c.189.643.476 1.202.85 1.693l-.009-.013c.354.435.782.793 1.267 1.062l.022.011c.432.252.933.465 1.46.614l.046.011c.466.125 1.024.227 1.595.284l.046.004c-.431.428-.718 1-.784 1.638l-.001.012c-.207.101-.448.183-.699.236l-.021.004c-.256.051-.549.08-.85.08-.022 0-.044 0-.066 0h.003c-.394-.008-.756-.136-1.055-.348l.006.004c-.371-.259-.671-.595-.881-.986l-.007-.015c-.198-.336-.459-.614-.768-.827l-.009-.006c-.225-.169-.49-.301-.776-.38l-.016-.004-.32-.048c-.023-.002-.05-.003-.077-.003-.14 0-.273.028-.394.077l.007-.003q-.128.072-.08.184c.039.086.087.16.145.225l-.001-.001c.061.072.13.135.205.19l.003.002.112.08c.283.148.516.354.693.603l.004.006c.191.237.359.505.494.792l.01.024.16.368c.135.402.38.738.7.981l.005.004c.3.234.662.402 1.057.478l.016.002c.33.064.714.104 1.106.112h.007c.045.002.097.002.15.002.261 0 .517-.021.767-.062l-.027.004.368-.064q0 .609.008 1.418t.008.873v.014c0 .185-.08.351-.208.466h-.001c-.119.089-.268.143-.431.143-.075 0-.147-.011-.214-.032l.005.001c-4.929-1.689-8.409-6.283-8.409-11.69 0-2.268.612-4.393 1.681-6.219l-.032.058c1.094-1.871 2.609-3.386 4.422-4.449l.058-.031c1.739-1.034 3.835-1.645 6.073-1.645h.098-.005zm-7.64 17.666q.048-.112-.112-.192-.16-.048-.208.032-.048.112.112.192.144.096.208-.032zm.497.545q.112-.08-.032-.256-.16-.144-.256-.048-.112.08.032.256.159.157.256.047zm.48.72q.144-.112 0-.304-.128-.208-.272-.096-.144.08 0 .288t.272.112zm.672.673q.128-.128-.064-.304-.192-.192-.32-.048-.144.128.064.304.192.192.32.044zm.913.4q.048-.176-.208-.256-.24-.064-.304.112t.208.24q.24.097.304-.096zm1.009.08q0-.208-.272-.176-.256 0-.256.176 0 .208.272.176.256.001.256-.175zm.929-.16q-.032-.176-.288-.144-.256.048-.224.24t.288.128.225-.224z"
              />
            </svg>
          </a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-backdrop" aria-hidden="true">
            <HeroCanvas />
          </div>

          <div className="hero-inner">
            <div className="hero-bottom">
              <div className="hero-text">
                <div className="reveal-mask fade-in">
                  <h1 className="hero-main">K1nak0</h1>
                </div>
                <hr className="hero-line fade-in" />
                <h2
                  className="hero-sub"
                  aria-label="Thank you for visiting my portfolio website."
                  style={{ visibility: 'hidden' }}
                >
                  Thank you for visiting my portfolio website.
                </h2>
              </div>

              <div className="hero-aside fade-in">
                <p className="hero-meta">
                  Software / Security
                  <br />
                  Tokyo, Japan
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="about" id="about">
          <div className="about-inner">
            <div className="about-head">
              <h1>About me</h1>
              <figure className="about-photo fade-in">
                <img
                  src="/about.webp"
                  alt="プロフィール画像"
                  width="800"
                  height="1000"
                  loading="lazy"
                />
              </figure>
            </div>

            <div className="about-body">
              <p className="about-lead fade-in">はじめまして！</p>

              <div className="about-text fade-in">
                <p>
                  きなこと申します。エンジニアを目指しているただの学生です。
                </p>
                <p>
                  小学生の頃からプログラミングを始め、現在はソフトウェア開発やサイバーセキュリティに興味があり、日々技術について学んでいます。
                </p>
              </div>

              <div className="about-text fade-in">
                <h2>いま取り組んでいること</h2>
                <p>
                  ソフトウェア開発を中心に、セキュリティやシステムの内部構造についても学びながら、個人プロジェクトの制作に取り組んでいます。
                </p>
              </div>

              <div className="about-text fade-in">
                <h2>これから</h2>
                <p>
                  セキュリティの知識を深めながら、プログラミングの技術を上げていきたいと思っています。まだまだ勉強中ですが、作ったものはここに少しずつ載せていく予定です。
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="skills" id="skills">
          <div className="skills-inner">
            <h1 className="fade-in">Skills</h1>
            <p className="skill-note fade-in">
              Pythonはプログラミングを始めた頃から使っており、小さなツールの開発などに取り組んできました。最近はTypeScriptの学習も始め、Web開発への理解を深めています。また、Rustを使ったデスクトップアプリの開発にも取り組んでいます。              </p>
            <ul className="skill-grid fade-in">
              {skills.map((skill, i) => (
                <li
                  key={skill.name}
                  className="skill"
                  style={
                    {
                      '--brand': skill.color,
                      '--level': skill.level,
                      '--i': i,
                    } as CSSProperties
                  }
                >
                  <svg
                    className="skill-ring"
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                  >
                    <circle className="skill-ring-track" cx="50" cy="50" r="46" />
                    <circle
                      className="skill-ring-fill"
                      cx="50"
                      cy="50"
                      r="46"
                      pathLength={100}
                    />
                  </svg>
                  <svg
                    className="skill-icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d={skill.path} />
                  </svg>
                  <span className="skill-name">{skill.name}</span>
                  <span className="skill-level">
                    {skill.level}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="projects" id="projects">
          <div className="projects-inner">
            <div className="projects-head">
              <h1>Projects</h1>
              <p className="project-note">
                制作したものは、できあがり次第ここに載せていきます。
              </p>
            </div>

            <ul className="project-slots">
              <li className="project-slot project-slot--wide fade-in">
                <Contour seed={1.2} width={420} height={180} cx={310} cy={86} card={0} />
                <p className="project-slot-title">Coming soon...</p>
              </li>
              <li className="project-slot fade-in">
                <Contour seed={3.4} width={210} height={158} cx={150} cy={62} card={1} />
                <p className="project-slot-label">準備中...</p>
              </li>
              <li className="project-slot fade-in">
                <Contour seed={5.1} width={210} height={158} cx={66} cy={72} card={2} />
                <p className="project-slot-label">準備中...</p>
              </li>
            </ul>
          </div>
        </section>
      </main >
      <div className="thanks-inner">
        <h1 className="thanks fade-in">Thank you for watching!</h1>
      </div>
      <footer className="footer">
        <p className="copyright">© 2026 K1nak0. All Rights Reserved.</p>
      </footer>
    </>
  );
}

export default App;
