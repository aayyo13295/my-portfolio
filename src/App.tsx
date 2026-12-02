
import { useEffect } from 'react';
import './App.css';
import HeroCanvas from './HeroCanvas';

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
        { threshold: 0 }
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
          <a href="#works">Works</a>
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
                  aria-label=">Thank you for visiting my portfolio website."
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

        <section className="about">
          <div className="about-inner">
            <h1 className="fade-in">About me</h1>
            <p className="fade-in">はじめまして。<br />
              きなこと申します。エンジニアを目指しているただの学生です。
              <br /><br />
              小学生の頃からプログラミングを始め、現在はソフトウェア開発やサイバーセキュリティに興味があり、日々技術について学んでいます。
              <br /><br />
              ソフトウェア開発を中心に、セキュリティやシステムの内部構造についても学びながら、個人プロジェクトの制作に取り組んでいます。</p>
          </div>
        </section>
      </main >
    </>
  );
}

export default App;
