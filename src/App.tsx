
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
        <nav className="header-nav">
          <a href="#about">About</a>
          <a href="#projects">Projects</a>
          <a href="#contact">Contact</a>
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

            <div className="about-skills fade-in">
              <h2>Skills</h2>
              <p className="skill-note">
                Pythonはプログラミングを始めた頃から使っており、小さなツールの開発などに取り組んできました。最近はTypeScriptの学習も始め、Web開発への理解を深めています。また、Rustを使ったデスクトップアプリの開発にも取り組んでいます。              </p>
              <ul className="skill-grid">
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
      </main>
      <footer className="footer">
        <p className="copyright">© 2026 K1nak0. All Rights Reserved.</p>
      </footer>
    </>
  );
}

export default App;
