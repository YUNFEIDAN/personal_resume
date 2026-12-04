(() => {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const desktop = window.matchMedia('(min-width: 901px)');

  /* ---------- 当前年份 ---------- */
  const year = document.getElementById('currentYear');
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  /* ---------- 顶部阅读进度 ---------- */
  const progress = document.getElementById('scrollProgress');
  let progressTicking = false;

  const updateProgress = () => {
    if (!progress) return;
    const scrollable = root.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progress.style.transform = `scaleX(${ratio})`;
    progressTicking = false;
  };

  const requestProgress = () => {
    if (progressTicking) return;
    progressTicking = true;
    window.requestAnimationFrame(updateProgress);
  };

  window.addEventListener('scroll', requestProgress, { passive: true });
  window.addEventListener('resize', requestProgress, { passive: true });
  updateProgress();

  /* ---------- 首屏滚轮：直接进入“关于我” ----------
     只接管“页面最顶部 + 向下滚”的这一下，
     后面的滚动、触屏与键盘操作都保持原生行为。 */
  const hero = document.getElementById('home');
  const about = document.getElementById('about');
  let heroTransitioning = false;

  const onHeroWheel = (event) => {
    if (!hero || !about) return;
    if (event.ctrlKey || !desktop.matches || prefersReducedMotion.matches) return;
    if (window.scrollY > 2 || event.deltaY <= 0 || Math.abs(event.deltaY) < 3) return;

    event.preventDefault();
    if (heroTransitioning) return;

    heroTransitioning = true;
    about.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });

    window.setTimeout(() => {
      heroTransitioning = false;
    }, 1000);
  };

  window.addEventListener('wheel', onHeroWheel, { passive: false });

  /* ---------- 章节导航高亮 ---------- */
  const chapterLinks = Array.from(document.querySelectorAll('.chapter-nav a[data-target]'));
  const sections = Array.from(document.querySelectorAll('main .section[id]'));

  const setActiveChapter = (id) => {
    chapterLinks.forEach((link) => {
      const isActive = link.dataset.target === id;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  if ('IntersectionObserver' in window && sections.length) {
    const chapterObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]) {
          setActiveChapter(visible[0].target.id);
        }
      },
      {
        rootMargin: '-44% 0px -44% 0px',
        threshold: 0
      }
    );

    sections.forEach((section) => chapterObserver.observe(section));
  }

  /* ---------- 元素进入视口时出现 ---------- */
  const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));

  if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.16,
        rootMargin: '0px 0px -6% 0px'
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ---------- 桌面端暗红光标微光 ---------- */
  const glow = document.querySelector('.page-glow');

  if (glow && finePointer.matches && !prefersReducedMotion.matches) {
    document.body.classList.add('has-pointer');

    let pointerTicking = false;
    let pointerX = 0;
    let pointerY = 0;

    const paintGlow = () => {
      glow.style.setProperty('--mx', `${pointerX}px`);
      glow.style.setProperty('--my', `${pointerY}px`);
      pointerTicking = false;
    };

    window.addEventListener(
      'pointermove',
      (event) => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (pointerTicking) return;
        pointerTicking = true;
        window.requestAnimationFrame(paintGlow);
      },
      { passive: true }
    );
  }

  /* ---------- 复制邮箱 ---------- */
  const copyButton = document.getElementById('copyEmail');
  const emailLink = document.querySelector('.contact-email');
  const copyFeedback = document.getElementById('copyFeedback');
  let feedbackTimer = 0;

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // 继续尝试旧版复制方式
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }

    textarea.remove();
    return copied;
  };

  if (copyButton && emailLink) {
    copyButton.addEventListener('click', async () => {
      const address = emailLink.getAttribute('href').replace(/^mailto:/i, '').trim();
      if (!address) return;

      const copied = await copyText(address);
      copyButton.classList.toggle('is-copied', copied);

      if (!copied) {
        // 剪贴板被浏览器限制时，选中邮箱，至少能让访客直接复制。
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(emailLink);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }

      if (copyFeedback) {
        copyFeedback.textContent = copied ? '已复制' : '已选中，请复制';
      }

      window.clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(() => {
        copyButton.classList.remove('is-copied');
        if (copyFeedback) copyFeedback.textContent = '';
      }, 2200);
    });
  }
})();
