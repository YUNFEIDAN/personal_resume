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

  /* ---------- 青蓝色鼠标浮光 ---------- */
  const glowCanvas = document.getElementById('cursorGlow');
  const glowContext = glowCanvas ? glowCanvas.getContext('2d') : null;
  const trailCanvas = document.createElement('canvas');
  const trailContext = trailCanvas.getContext('2d');

  if (glowCanvas && glowContext && trailContext && finePointer.matches && !prefersReducedMotion.matches) {
    const motion = {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      targetX: window.innerWidth / 2,
      targetY: window.innerHeight / 2
    };

    let pixelRatio = 1;
    let hasTrail = false;
    let trailX = 0;
    let trailY = 0;
    let idleTime = 0;
    let trailCleared = false;
    let active = false;
    let frameId = 0;
    let lastFrame = 0;

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(window.innerWidth * pixelRatio));
      const height = Math.max(1, Math.round(window.innerHeight * pixelRatio));

      if (glowCanvas.width !== width || glowCanvas.height !== height) {
        glowCanvas.width = width;
        glowCanvas.height = height;
        trailCanvas.width = width;
        trailCanvas.height = height;
        hasTrail = false;
      }
    };

    const stop = () => {
      active = false;
      document.body.classList.remove('has-pointer');
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
    };

    const start = () => {
      if (frameId) return;
      lastFrame = 0;
      frameId = window.requestAnimationFrame(paint);
    };

    const paint = (now) => {
      const elapsed = lastFrame ? Math.min(48, now - lastFrame) : 16.67;
      const frameScale = elapsed / 16.67;
      lastFrame = now;

      // 平滑追随鼠标，留一点“浮光”跟不上手的余韵
      const ease = 1 - Math.pow(0.68, frameScale);
      motion.x += (motion.targetX - motion.x) * ease;
      motion.y += (motion.targetY - motion.y) * ease;

      const x = motion.x * pixelRatio;
      const y = motion.y * pixelRatio;
      const time = now * 0.001;
      const breath = 0.5 + 0.5 * Math.sin(time * 1.9);
      const driftX = Math.sin(time * 0.85) * 2.4 * pixelRatio;
      const driftY = Math.cos(time * 1.1) * 2.4 * pixelRatio;

      // 1. 拖尾层：先整体淡出，再补上当前这一段光线
      trailContext.globalCompositeOperation = 'destination-out';
      trailContext.fillStyle = `rgba(0, 0, 0, ${Math.min(0.35, 1 - Math.pow(0.96, frameScale))})`;
      trailContext.fillRect(0, 0, trailCanvas.width, trailCanvas.height);

      if (!hasTrail) {
        trailX = x;
        trailY = y;
        hasTrail = true;
      }

      const moved = Math.hypot(x - trailX, y - trailY) > 0.35;

      if (moved) {
        idleTime = 0;
        trailCleared = false;

        trailContext.globalCompositeOperation = 'lighter';
        trailContext.lineCap = 'round';
        trailContext.lineJoin = 'round';

        trailContext.beginPath();
        trailContext.moveTo(trailX, trailY);
        trailContext.lineTo(x, y);
        trailContext.strokeStyle = `rgba(0, 255, 255, ${0.028 + breath * 0.012})`;
        trailContext.lineWidth = (22 + breath * 10) * pixelRatio;
        trailContext.stroke();

        trailContext.beginPath();
        trailContext.moveTo(trailX, trailY);
        trailContext.lineTo(x, y);
        trailContext.strokeStyle = `rgba(130, 255, 255, ${0.085 + breath * 0.03})`;
        trailContext.lineWidth = 2.6 * pixelRatio;
        trailContext.stroke();

        const puffRadius = (44 + breath * 8) * pixelRatio;
        const puff = trailContext.createRadialGradient(x, y, 0, x, y, puffRadius);
        puff.addColorStop(0, 'rgba(0, 255, 255, 0.08)');
        puff.addColorStop(0.5, 'rgba(0, 215, 255, 0.03)');
        puff.addColorStop(1, 'rgba(0, 180, 255, 0)');
        trailContext.fillStyle = puff;
        trailContext.beginPath();
        trailContext.arc(x, y, puffRadius, 0, Math.PI * 2);
        trailContext.fill();
      } else {
        // 光晕熄灭后清掉残余像素：拖尾会慢慢淡出，但不会永久留在画布上。
        idleTime += elapsed;
        if (idleTime > 1600 && !trailCleared) {
          trailContext.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
          trailCleared = true;
        }
      }

      trailX = x;
      trailY = y;

      // 2. 合成拖尾，再叠加中心呼吸光晕
      glowContext.globalCompositeOperation = 'source-over';
      glowContext.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
      glowContext.drawImage(trailCanvas, 0, 0);

      glowContext.globalCompositeOperation = 'lighter';
      const glowX = x + driftX;
      const glowY = y + driftY;
      const glowRadius = (178 + breath * 34) * pixelRatio;
      const glow = glowContext.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
      glow.addColorStop(0, `rgba(165, 255, 255, ${0.34 + breath * 0.04})`);
      glow.addColorStop(0.08, `rgba(80, 255, 255, ${0.21 + breath * 0.03})`);
      glow.addColorStop(0.28, 'rgba(0, 240, 255, 0.085)');
      glow.addColorStop(0.62, 'rgba(0, 205, 255, 0.03)');
      glow.addColorStop(1, 'rgba(0, 170, 255, 0)');
      glowContext.fillStyle = glow;
      glowContext.beginPath();
      glowContext.arc(glowX, glowY, glowRadius, 0, Math.PI * 2);
      glowContext.fill();

      const coreRadius = (8 + breath * 2.5) * pixelRatio;
      const core = glowContext.createRadialGradient(x, y, 0, x, y, coreRadius * 3);
      core.addColorStop(0, 'rgba(185, 255, 255, 0.3)');
      core.addColorStop(0.3, `rgba(0, 245, 255, ${0.13 + breath * 0.04})`);
      core.addColorStop(1, 'rgba(0, 220, 255, 0)');
      glowContext.fillStyle = core;
      glowContext.beginPath();
      glowContext.arc(x, y, coreRadius * 3, 0, Math.PI * 2);
      glowContext.fill();

      frameId = window.requestAnimationFrame(paint);
    };

    const handlePointerMove = (event) => {
      if (event.pointerType === 'touch') return;

      if (!active) {
        motion.x = event.clientX;
        motion.y = event.clientY;
        trailContext.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
        hasTrail = false;
        idleTime = 0;
        trailCleared = false;
        active = true;
        document.body.classList.add('has-pointer');
      }

      motion.targetX = event.clientX;
      motion.targetY = event.clientY;
      start();
    };

    const handlePointerLeave = () => {
      stop();
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('mouseout', (event) => {
      if (!event.relatedTarget) handlePointerLeave();
    });
    window.addEventListener('blur', handlePointerLeave);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
        return;
      }

      if (active) {
        start();
      }
    });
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
