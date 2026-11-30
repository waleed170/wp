// Footer Year (auto-updates so it never goes stale)
const currentYearEl = document.getElementById('current-year');
if (currentYearEl) {
  currentYearEl.textContent = new Date().getFullYear();
}

// Dark Mode Toggle
const themeToggle = document.getElementById('theme-toggle');
const body = document.body;

const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
  body.classList.add('dark-mode');
  themeToggle.textContent = '☀️';
}

themeToggle.addEventListener('click', () => {
  body.classList.toggle('dark-mode');
  const isDarkMode = body.classList.contains('dark-mode');
  themeToggle.textContent = isDarkMode ? '☀️' : '🌙';
  localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
});

// Hamburger Menu Toggle
const menuToggle = document.querySelector('.menu-toggle');
const navMenu = document.querySelector('nav ul');

if (menuToggle && navMenu) {
  menuToggle.addEventListener('click', () => {
    navMenu.classList.toggle('show');
  });

  // Close mobile menu when clicking on a link
  document.querySelectorAll('nav ul li a').forEach(link => {
    link.addEventListener('click', () => {
      if (window.innerWidth <= 900) {
        navMenu.classList.remove('show');
      }
    });
  });

  // Close mobile menu when clicking outside
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 900 && navMenu.classList.contains('show')) {
      if (!e.target.closest('nav') && !e.target.closest('.menu-toggle')) {
        navMenu.classList.remove('show');
      }
    }
  });
}

// Particle System with Connecting Lines
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');

if (!canvas.getContext) {
  console.warn('Canvas not supported. Particle system disabled.');
  canvas.style.display = 'none';
}

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const particlesArray = [];
const numberOfParticles = 50;
const connectionDistance = 100;

class Particle {
  constructor() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.size = Math.random() * 3 + 1;
    this.speedX = Math.random() * 2 - 1;
    this.speedY = Math.random() * 2 - 1;
  }

  update() {
    this.x += this.speedX;
    this.y += this.speedY;

    if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
    if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
  }

  draw() {
    ctx.fillStyle = body.classList.contains('dark-mode') ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.8)';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function initParticles() {
  for (let i = 0; i < numberOfParticles; i++) {
    particlesArray.push(new Particle());
  }
}

function connectParticles() {
  for (let i = 0; i < particlesArray.length; i++) {
    for (let j = i + 1; j < particlesArray.length; j++) {
      const dx = particlesArray[i].x - particlesArray[j].x;
      const dy = particlesArray[i].y - particlesArray[j].y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < connectionDistance) {
        ctx.strokeStyle = body.classList.contains('dark-mode') ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(particlesArray[i].x, particlesArray[i].y);
        ctx.lineTo(particlesArray[j].x, particlesArray[j].y);
        ctx.stroke();
      }
    }
  }
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < particlesArray.length; i++) {
    particlesArray[i].update();
    particlesArray[i].draw();
  }

  connectParticles();

  requestAnimationFrame(animateParticles);
}

initParticles();
animateParticles();

window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

// Back to Top Button
const backToTopButton = document.getElementById('back-to-top');

window.addEventListener('scroll', () => {
  if (window.scrollY > 300) {
    backToTopButton.style.display = 'block';
  } else {
    backToTopButton.style.display = 'none';
  }
});

backToTopButton.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Auto-scrolling "slow train" carousels (cards move left -> right, endless loop)
const TRAIN_SPEED = 0.6; // pixels per frame (~36px/sec at 60fps). Lower = slower.

function initCarousel(containerSelector, gridSelector, leftArrowSelector, rightArrowSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  const grid = container.querySelector(gridSelector);
  const leftArrow = container.querySelector(leftArrowSelector);
  const rightArrow = container.querySelector(rightArrowSelector);

  if (!grid || !leftArrow || !rightArrow) return;

  // Build 3 copies of the cards ([clones][originals][clones]) so the loop is seamless
  const originals = Array.from(grid.children);
  const count = originals.length;

  function makeClone(node) {
    const clone = node.cloneNode(true);
    clone.classList.add('clone');
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a, button').forEach(el => el.setAttribute('tabindex', '-1'));
    return clone;
  }

  originals.forEach(node => grid.appendChild(makeClone(node)));
  originals.slice().reverse().forEach(node => grid.insertBefore(makeClone(node), grid.firstChild));

  let setWidth = 0;   // width of one full set of cards (including gaps)
  let pos = 0;        // our own float position (scrollLeft can't hold decimals reliably)
  let lastSet = 0;    // last scrollLeft value we wrote
  let paused = false;
  let resumeTimer = null;

  function measure() {
    const cards = grid.children;
    setWidth = cards[count].offsetLeft - cards[0].offsetLeft;
    pos = setWidth; // start on the middle (original) set
    grid.scrollLeft = pos;
    lastSet = grid.scrollLeft;
  }

  function pauseFor(ms) {
    paused = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { paused = false; }, ms);
  }

  // Detect manual scrolling (touch swipe, trackpad, arrows) and sync our position
  grid.addEventListener('scroll', () => {
    if (Math.abs(grid.scrollLeft - lastSet) > 1.5) {
      pos = grid.scrollLeft;
      lastSet = grid.scrollLeft;
    }
  });

  function step() {
    if (!paused && setWidth > 0) {
      pos -= TRAIN_SPEED; // decreasing scrollLeft = cards travel left -> right

      // Keep the position inside the middle region and jump by exactly one set (invisible)
      if (pos < setWidth * 0.5) pos += setWidth;
      if (pos > setWidth * 1.5) pos -= setWidth;

      grid.scrollLeft = pos;
      lastSet = grid.scrollLeft;
    }
    requestAnimationFrame(step);
  }

  // Pause while the user interacts with the train
  grid.addEventListener('mouseenter', () => { paused = true; clearTimeout(resumeTimer); });
  grid.addEventListener('mouseleave', () => { pauseFor(300); });
  grid.addEventListener('touchstart', () => { paused = true; clearTimeout(resumeTimer); }, { passive: true });
  grid.addEventListener('touchend', () => { pauseFor(1500); }, { passive: true });
  grid.addEventListener('focusin', () => { paused = true; clearTimeout(resumeTimer); });
  grid.addEventListener('focusout', () => { pauseFor(300); });

  // Arrows still work (smooth jump, then the train continues)
  leftArrow.addEventListener('click', () => {
    pauseFor(1200);
    grid.scrollBy({ left: -500, behavior: 'smooth' });
  });

  rightArrow.addEventListener('click', () => {
    pauseFor(1200);
    grid.scrollBy({ left: 500, behavior: 'smooth' });
  });

  // Arrows are always usable because the loop never ends
  leftArrow.classList.remove('hidden');
  rightArrow.classList.remove('hidden');

  measure();
  window.addEventListener('load', measure);   // re-measure after fonts/layout settle
  window.addEventListener('resize', measure);
  requestAnimationFrame(step);
}

// Initialize all carousels
initCarousel('.skills-container', '.skills-grid', '.skills-left-arrow', '.skills-right-arrow');
initCarousel('.experience-container', '.experience-grid', '.experience-left-arrow', '.experience-right-arrow');
initCarousel('.projects-container', '.projects-grid', '.projects-left-arrow', '.projects-right-arrow');
initCarousel('.certifications-container', '.certifications-grid', '.certifications-left-arrow', '.certifications-right-arrow');
