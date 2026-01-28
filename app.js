const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const navbar = document.getElementById('navbar');
const navToggle = document.querySelector('.nav-toggle');

navToggle?.addEventListener('click', () => {
  const isOpen = document.body.classList.toggle('nav-menu-open');
  navToggle.setAttribute('aria-expanded', String(isOpen));
});

document.querySelectorAll('.nav-links a').forEach((link) => {
  link.addEventListener('click', () => {
    document.body.classList.remove('nav-menu-open');
    navToggle?.setAttribute('aria-expanded', 'false');
  });
});

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 30);
});

// Hero parallax
const heroVisual = document.querySelector('.hero-visual');
const heroGlow = document.querySelector('.hero-glow');

if (!prefersReduced && heroVisual) {
  let mouseX = 0;
  let mouseY = 0;
  let currentX = 0;
  let currentY = 0;

  const animate = () => {
    currentX += (mouseX - currentX) * 0.08;
    currentY += (mouseY - currentY) * 0.08;
    heroVisual.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
    requestAnimationFrame(animate);
  };

  window.addEventListener('mousemove', (event) => {
    const { innerWidth, innerHeight } = window;
    mouseX = ((event.clientX / innerWidth) - 0.5) * 20;
    mouseY = ((event.clientY / innerHeight) - 0.5) * 20;
  });

  window.addEventListener('scroll', () => {
    const offset = window.scrollY * -0.05;
    heroGlow.style.transform = `translateY(${offset}px)`;
  });

  requestAnimationFrame(animate);
}

// Chat + IA flow animation
const chatIntro = document.querySelector('#chat-sequence .msg.intro');
const chatUsers = Array.from(document.querySelectorAll('#chat-sequence .msg.flow-in'));
const chatBots = Array.from(document.querySelectorAll('#chat-sequence .msg.flow-out'));
const typing = document.querySelector('#chat-sequence .typing');
const chatBody = document.getElementById('chat-sequence');
const pixDoc = document.getElementById('pix-doc');
const packet = document.querySelector('.flow-packet');
const flowStatus = document.querySelector('.flow-status');
const flowNodes = {
  whatsapp: document.getElementById('flow-whatsapp'),
  system: document.getElementById('flow-system'),
  ia: document.getElementById('flow-ia'),
  response: document.getElementById('flow-response')
};

const getCenterX = (el, parent) => {
  const rect = el.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  return rect.left - parentRect.left + rect.width / 2;
};

const getCenterY = (el, parent) => {
  const rect = el.getBoundingClientRect();
  const parentRect = parent.getBoundingClientRect();
  return rect.top - parentRect.top + rect.height / 2;
};

if (!prefersReduced && window.gsap && chatUsers.length && chatBots.length && packet) {
  const pipeline = document.querySelector('.flow-pipeline');
  const tl = gsap.timeline();

  gsap.set([chatIntro, ...chatUsers, ...chatBots], { opacity: 0, y: 10 });
  gsap.set(typing, { opacity: 0 });
  gsap.set(packet, { opacity: 0 });

  chatBots.forEach((msg) => {
    msg.dataset.fulltext = msg.textContent.trim();
    msg.textContent = '';
  });

  const y = getCenterY(flowNodes.whatsapp, pipeline) - 5;
  const xStart = getCenterX(flowNodes.whatsapp, pipeline);
  const xSystem = getCenterX(flowNodes.system, pipeline);
  const xIa = getCenterX(flowNodes.ia, pipeline);
  const xResp = getCenterX(flowNodes.response, pipeline);

  const scrollIntoViewIfNeeded = (el) => {
    if (!chatBody || !el) return;
    const bodyRect = chatBody.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const current = chatBody.scrollTop;
    const offsetTop = el.offsetTop;
    const target = offsetTop - (bodyRect.height / 2) + (elRect.height / 2);
    chatBody.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
  };

  tl.to(chatIntro, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' })
    .add(() => scrollIntoViewIfNeeded(chatIntro));

  chatUsers.forEach((userMsg, index) => {
    const botMsg = chatBots[index];
    tl.to(userMsg, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '+=0.2')
      .add(() => scrollIntoViewIfNeeded(userMsg))
      .add(() => {
        gsap.set(packet, { x: xStart, y, opacity: 1 });
        Object.values(flowNodes).forEach((node) => node.classList.remove('active'));
        if (flowStatus) {
          flowStatus.textContent = 'Processando lead…';
          flowStatus.classList.remove('success');
        }
      })
      .to(flowNodes.whatsapp, { className: '+=active', duration: 0.2 })
      .to(packet, { x: xSystem, duration: 0.5, ease: 'power2.inOut' })
      .to(flowNodes.system, { className: '+=active', duration: 0.2 }, '<')
      .to(packet, { x: xIa, duration: 0.5, ease: 'power2.inOut' })
      .to(flowNodes.ia, { className: '+=active', duration: 0.2 }, '<')
      .to(packet, { x: xResp, duration: 0.5, ease: 'power2.inOut' })
      .to(flowNodes.response, { className: '+=active', duration: 0.2 }, '<')
      .to(packet, { opacity: 0, duration: 0.2 })
      .to(Object.values(flowNodes), { className: '-=active', duration: 0.2 }, '<')
      .add(() => {
        if (chatBody && typing && botMsg) {
          chatBody.insertBefore(typing, botMsg);
        }
      })
      .to(typing, { opacity: 1, duration: 0.3 })
      .add(() => scrollIntoViewIfNeeded(typing))
      .to(typing, { opacity: 0, duration: 0.3, delay: 0.3 })
      .to(botMsg, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' })
      .add(() => {
        botMsg.textContent = '';
        botMsg.classList.add('ai-typing');
      })
      .to({}, {
        duration: Math.min(1.6, Math.max(0.6, (botMsg.dataset.fulltext || '').length * 0.03)),
        ease: 'none',
        onUpdate: function () {
          const full = botMsg.dataset.fulltext || '';
          const progress = this.progress();
          const chars = Math.ceil(full.length * progress);
          botMsg.textContent = full.slice(0, chars);
          scrollIntoViewIfNeeded(botMsg);
        },
        onComplete: () => {
          botMsg.textContent = botMsg.dataset.fulltext || '';
          botMsg.classList.remove('ai-typing');
          scrollIntoViewIfNeeded(botMsg);
        }
      });
  });

  tl.add(() => {
    if (flowStatus) {
      flowStatus.textContent = 'Lead convertido ✓';
      flowStatus.classList.add('success');
    }
  }, '+=0.4');
}

if (prefersReduced) {
  chatIntro?.style?.setProperty('opacity', '1');
  chatIntro?.style?.setProperty('transform', 'none');
  chatUsers.forEach((msg) => {
    msg.style.opacity = '1';
    msg.style.transform = 'none';
  });
  chatBots.forEach((msg) => {
    msg.style.opacity = '1';
    msg.style.transform = 'none';
    const full = msg.dataset.fulltext || msg.textContent;
    msg.textContent = full;
  });
}

// Pix document modal
const pixModal = document.getElementById('pix-modal');
const pixClose = document.getElementById('pix-close');

pixDoc?.addEventListener('click', (event) => {
  event.preventDefault();
  pixModal?.classList.add('show');
});

pixClose?.addEventListener('click', () => {
  pixModal?.classList.remove('show');
});

pixModal?.addEventListener('click', (event) => {
  if (event.target === pixModal) {
    pixModal.classList.remove('show');
  }
});

// Scroll reveals
if (!prefersReduced && window.gsap) {
  gsap.registerPlugin(ScrollTrigger);

  gsap.from('.hero-copy > *', {
    y: 20,
    opacity: 0,
    stagger: 0.1,
    duration: 0.8,
    ease: 'power2.out'
  });

  gsap.utils.toArray('.section, .glass-card, .split-copy, .split-visual, .stat-card, .price-card, .testimonial').forEach((el) => {
    gsap.from(el, {
      y: 30,
      opacity: 0,
      duration: 0.8,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 85%'
      }
    });
  });
}

// Count-up stats
const countTargets = document.querySelectorAll('[data-count]');
const countObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = Number(el.dataset.count || 0);
      let current = 0;
      const step = Math.max(1, Math.round(target / 60));
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        el.textContent = `${current}${el.textContent.includes('%') ? '%' : ''}`;
      }, 24);
      countObserver.unobserve(el);
    }
  });
}, { threshold: 0.6 });

countTargets.forEach((el) => countObserver.observe(el));

// Testimonial carousel
const track = document.getElementById('testimonial-track');
if (track && !prefersReduced) {
  const items = Array.from(track.children);
  items.forEach((item) => track.appendChild(item.cloneNode(true)));

  let isDragging = false;
  let startX = 0;
  let currentTranslate = 0;
  let velocity = 0.3;
  let rafId;

  const updatePosition = () => {
    currentTranslate -= velocity;
    const halfWidth = track.scrollWidth / 2;
    if (Math.abs(currentTranslate) >= halfWidth) {
      currentTranslate = 0;
    }
    track.style.transform = `translateX(${currentTranslate}px)`;
    rafId = requestAnimationFrame(updatePosition);
  };

  const startAuto = () => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(updatePosition);
  };

  const stopAuto = () => cancelAnimationFrame(rafId);

  track.addEventListener('pointerdown', (event) => {
    isDragging = true;
    startX = event.clientX;
    track.setPointerCapture(event.pointerId);
    stopAuto();
  });

  track.addEventListener('pointermove', (event) => {
    if (!isDragging) return;
    const dx = event.clientX - startX;
    currentTranslate += dx;
    startX = event.clientX;
    track.style.transform = `translateX(${currentTranslate}px)`;
  });

  track.addEventListener('pointerup', () => {
    isDragging = false;
    startAuto();
  });

  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);

  startAuto();
}

// Cookie banner
const banner = document.getElementById('cookie-banner');
const acceptBtn = document.getElementById('cookie-accept');

if (banner && acceptBtn && !localStorage.getItem('responsyvaCookies')) {
  setTimeout(() => banner.classList.add('show'), 800);
  acceptBtn.addEventListener('click', () => {
    localStorage.setItem('responsyvaCookies', 'accepted');
    banner.classList.remove('show');
  });
}

// FAQ animation: ensure smooth height on open
const faqItems = document.querySelectorAll('.section-faq details');
faqItems.forEach((item) => {
  const content = item.querySelector('p');
  item.addEventListener('toggle', () => {
    if (item.open) {
      content.style.maxHeight = `${content.scrollHeight}px`;
    } else {
      content.style.maxHeight = '0px';
    }
  });
});

// Background particles canvas
const canvas = document.getElementById('bg-canvas');
if (canvas && !prefersReduced) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  const count = 60;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };

  const createParticles = () => {
    particles.length = 0;
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2 + 0.6,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4
      });
    }
  };

  const render = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(100, 200, 255, 0.3)';
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(render);
  };

  resize();
  createParticles();
  render();
  window.addEventListener('resize', () => {
    resize();
    createParticles();
  });
}

// Hero CTA
const heroCta = document.querySelector('.hero-form .btn');
heroCta?.addEventListener('click', () => {
  heroCta.classList.add('clicked');
  setTimeout(() => heroCta.classList.remove('clicked'), 600);
});
