import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

// CONFIGURATION
const TOTAL_FRAMES = 233;
const FRAME_PATH = (index) => `/frames/ezgif-frame-${String(index).padStart(3, '0')}.jpg`;

// STATE
const state = {
  currentFrame: 1,
  images: [],
  imagesLoaded: 0
};

// DOM ELEMENTS
const canvas = document.getElementById('coke-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const preloader = document.getElementById('preloader');
const progressBar = document.getElementById('progress-bar');
const loaderPercent = document.getElementById('loader-percent');
const loaderCount = document.getElementById('loader-count');
const frameNumLabel = document.getElementById('frame-num');
const initialScrollPrompt = document.getElementById('initial-scroll-prompt');

// INITIALIZE SMOOTH SCROLL (LENIS)
const lenis = new Lenis({
  duration: 1.0,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
  touchMultiplier: 2
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// SMOOTH NAV MENU SCROLLING
document.querySelectorAll('[data-scroll]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const targetId = link.getAttribute('data-scroll');
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      lenis.scrollTo(targetEl, { duration: 1.2 });
    }
  });
});

// ACTIVE NAV MENU HIGHLIGHTING
const navSections = ['sequence-section', 'features-section', 'vibe-section', 'nutrition-section', 'locate-section'];

navSections.forEach((id) => {
  const section = document.getElementById(id);
  if (!section) return;

  ScrollTrigger.create({
    trigger: section,
    start: "top 40%",
    end: "bottom 40%",
    onEnter: () => updateActiveNavLink(id),
    onEnterBack: () => updateActiveNavLink(id)
  });
});

function updateActiveNavLink(activeId) {
  document.querySelectorAll('.nav-link').forEach((link) => {
    if (link.getAttribute('data-scroll') === activeId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// CANVAS RESIZING FOR HIGH DPI
function resizeCanvas() {
  if (!canvas || !ctx) return;
  const dpr = Math.max(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.scale(dpr, dpr);
  renderFrame(state.currentFrame);
}
window.addEventListener('resize', resizeCanvas);

// CRISP 100% OPACITY FRAME RENDERER
function renderFrame(frameIndex) {
  if (!ctx || !canvas || state.images.length === 0) return;

  const index = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(frameIndex)));
  const img = state.images[index - 1];

  if (!img || !img.complete || img.naturalWidth === 0) return;

  const width = window.innerWidth;
  const height = window.innerHeight;

  ctx.clearRect(0, 0, width, height);

  // Fill radial gradient background
  const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 50, width / 2, height / 2, Math.max(width, height) / 1.1);
  bgGrad.addColorStop(0, '#1c0608');
  bgGrad.addColorStop(0.75, '#0a0f1a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const screenRatio = width / height;

  let drawW, drawH, drawX, drawY;

  if (screenRatio > imgRatio) {
    drawH = height;
    drawW = height * imgRatio;
    drawX = (width - drawW) / 2;
    drawY = 0;
  } else {
    drawW = width;
    drawH = width / imgRatio;
    drawX = 0;
    drawY = (height - drawH) / 2;
  }

  // Draw crisp frame at 100% opacity
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  // Update Frame Counter Badge
  if (frameNumLabel) {
    frameNumLabel.textContent = `FRAME ${String(index).padStart(3, '0')}`;
  }
}

// PRELOADER
function updateProgress() {
  const pct = Math.round((state.imagesLoaded / TOTAL_FRAMES) * 100);
  if (progressBar) progressBar.style.width = `${pct}%`;
  if (loaderPercent) loaderPercent.textContent = `${pct}%`;
  if (loaderCount) loaderCount.textContent = `${state.imagesLoaded} / ${TOTAL_FRAMES} FRAMES`;
}

async function preloadFrames() {
  const promises = [];

  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    const img = new Image();
    img.src = FRAME_PATH(i);
    state.images.push(img);

    const promise = new Promise((resolve) => {
      const handleLoad = async () => {
        try {
          if (img.decode) await img.decode();
        } catch (e) {
          // ignore
        }
        state.imagesLoaded++;
        updateProgress();
        resolve();
      };

      if (img.complete && img.naturalWidth > 0) {
        handleLoad();
      } else {
        img.onload = handleLoad;
        img.onerror = () => {
          state.imagesLoaded++;
          updateProgress();
          resolve();
        };
      }
    });

    promises.push(promise);
  }

  await Promise.all(promises);
  onFramesLoaded();
}

function onFramesLoaded() {
  // Prepare canvas frame instantly
  resizeCanvas();
  renderFrame(1);

  // Initialize scroll animation engine
  initGSAPAnimations();

  // Immediately fade out preloader screen as animation starts
  if (preloader) {
    preloader.classList.add('fade-out');
  }
}

// GSAP SCROLLTRIGGER ANIMATION PIPELINE
function initGSAPAnimations() {
  // 1. PIN STEADY FOR 3000PX OF SCROLL (SCRUBS FRAMES 1..233 OVER 85%, HOLDS STEADY AT 233 FOR LAST 15%)
  ScrollTrigger.create({
    trigger: "#sequence-section",
    start: "top top",
    end: "+=3000",
    pin: true,
    pinSpacing: true,
    scrub: 0.3,
    onUpdate: (self) => {
      const normProgress = Math.min(1, self.progress / 0.85);
      state.currentFrame = 1 + normProgress * (TOTAL_FRAMES - 1);
      renderFrame(state.currentFrame);
    }
  });

  // Instant fade-out of initial scroll prompt text as soon as scroll starts
  if (initialScrollPrompt) {
    gsap.to(initialScrollPrompt, {
      opacity: 0,
      y: -30,
      pointerEvents: "none",
      scrollTrigger: {
        trigger: "#sequence-section",
        start: "top top",
        end: "+=40",
        scrub: 0.1
      }
    });
  }

  // 2. STITCH SECTIONS REVEAL ANIMATIONS

  // Section 1: Uncompromisingly Refreshing Cards Reveal
  gsap.from(".skewed-bg .text-center h2", {
    scrollTrigger: {
      trigger: ".skewed-bg",
      start: "top 85%",
      toggleActions: "play none none reverse"
    },
    opacity: 0,
    y: 50,
    skewX: -12,
    duration: 0.8,
    ease: "power3.out"
  });

  gsap.from(".skewed-bg .grid > div", {
    scrollTrigger: {
      trigger: ".skewed-bg .grid",
      start: "top 85%",
      toggleActions: "play none none reverse"
    },
    opacity: 0,
    y: 60,
    scale: 0.95,
    duration: 0.7,
    stagger: 0.15,
    ease: "back.out(1.4)"
  });

  // Section 2: YOUR BREAK. YOUR VIBE. Banner
  gsap.from(".skewed-bg-reverse .max-w-2xl", {
    scrollTrigger: {
      trigger: ".skewed-bg-reverse",
      start: "top 75%",
      toggleActions: "play none none reverse"
    },
    opacity: 0,
    x: -80,
    duration: 1,
    ease: "power3.out"
  });

  gsap.from(".skewed-bg-reverse .bg-cover", {
    scrollTrigger: {
      trigger: ".skewed-bg-reverse",
      start: "top bottom",
      end: "bottom top",
      scrub: true
    },
    scale: 1.25,
    y: 50
  });

  // Section 3: Nutrition Facts Card
  gsap.from(".shadow-\\[20px_20px_0px_rgba\\(229\\,0\\,0\\,1\\)\\]", {
    scrollTrigger: {
      trigger: ".shadow-\\[20px_20px_0px_rgba\\(229\\,0\\,0\\,1\\)\\]",
      start: "top 80%",
      toggleActions: "play none none reverse"
    },
    opacity: 0,
    y: 100,
    rotationX: 15,
    duration: 1,
    ease: "power3.out"
  });

  gsap.from("dl > div", {
    scrollTrigger: {
      trigger: "dl",
      start: "top 85%",
      toggleActions: "play none none reverse"
    },
    opacity: 0,
    x: -30,
    stagger: 0.1,
    duration: 0.6,
    ease: "power2.out"
  });

  // Section 4: Where to Buy
  gsap.from("section:nth-of-type(4) .material-icons", {
    scrollTrigger: {
      trigger: "section:nth-of-type(4)",
      start: "top 80%",
      toggleActions: "play none none reverse"
    },
    scale: 0,
    rotation: -180,
    duration: 0.8,
    ease: "back.out(2)"
  });

  gsap.from("section:nth-of-type(4) form", {
    scrollTrigger: {
      trigger: "section:nth-of-type(4) form",
      start: "top 85%",
      toggleActions: "play none none reverse"
    },
    opacity: 0,
    y: 40,
    duration: 0.8,
    ease: "power3.out"
  });

  // Section 5: STAY REFRESHING Newsletter
  gsap.from("section:nth-of-type(5) h2", {
    scrollTrigger: {
      trigger: "section:nth-of-type(5)",
      start: "top 80%",
      toggleActions: "play none none reverse"
    },
    opacity: 0,
    scale: 0.8,
    skewX: -12,
    duration: 0.9,
    ease: "back.out(1.5)"
  });
}

// START PRELOADING
preloadFrames();
