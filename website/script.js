/**
 * Pi-Mathematics CBC Academy — script.js
 * Handles: navigation, scroll effects, mobile menu, syllabus tabs, reveal animations
 */

/* ── Navbar scroll effect ──────────────────────────────────────── */
const navbar = document.getElementById('navbar');

function handleScroll() {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
}

window.addEventListener('scroll', handleScroll, { passive: true });


/* ── Mobile navigation drawer ──────────────────────────────────── */
const hamburgerBtn  = document.getElementById('hamburgerBtn');
const mobileNav     = document.getElementById('mobile-nav');
const mobileOverlay = document.getElementById('mobile-overlay');
const mobCloseBtn   = document.getElementById('mobCloseBtn');

function openNav() {
  mobileNav.classList.add('open');
  mobileOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';   // Prevent background scroll
}

function closeNav() {
  mobileNav.classList.remove('open');
  mobileOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

hamburgerBtn.addEventListener('click', openNav);
mobCloseBtn.addEventListener('click', closeNav);
mobileOverlay.addEventListener('click', closeNav);

// Close nav when any mobile link is clicked
document.querySelectorAll('.mob-link, .mob-cta').forEach(link => {
  link.addEventListener('click', closeNav);
});

// Close on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeNav();
});


/* ── Scroll reveal animations ──────────────────────────────────── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('revealed');
      revealObserver.unobserve(entry.target);   // Only animate once
    }
  });
}, {
  threshold: 0.12,
  rootMargin: '0px 0px -40px 0px',
});

document.querySelectorAll('[data-reveal]').forEach(el => {
  revealObserver.observe(el);
});


/* ── Smooth scroll for nav links ───────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const navHeight = navbar.offsetHeight;
    const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 16;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});


/* ── Play Store button ─────────────────────────────────────────── */
const playStoreBtn = document.getElementById('playStoreBtn');
if (playStoreBtn) {
  playStoreBtn.addEventListener('click', (e) => {
    e.preventDefault();
    alert('📱 Pi-Mathematics app is in final review on Google Play Store.\n\nIt will be available for download very soon. We\'ll announce on WhatsApp when it\'s live!');
  });
}


/* ── Syllabus tab system ───────────────────────────────────────── */
const SYLLABUS = {
  s5t1: [
    { t: 'Numerical Concepts',       s: 'Indices, logarithms, surds',                    lv: 'A-Level', p: 10 },
    { t: 'Equations & Inequalities', s: 'Linear, quadratic, polynomials',                lv: 'A-Level', p: 26 },
    { t: 'Coordinate Geometry 1',    s: 'Straight lines — gradient, intercepts, distance', lv: 'A-Level', p: 12 },
    { t: 'Partial Fractions',        s: 'Linear, quadratic, repeated, improper factors', lv: 'A-Level', p: 8  },
    { t: 'Trigonometry',             s: 'Ratios, compound angles, solution of triangles', lv: 'A-Level', p: 25 },
    { t: 'Descriptive Statistics',   s: 'Measures of dispersion and relative position',  lv: 'A-Level', p: 15 },
  ],
  s5t2: [
    { t: 'Correlation & Scatter',         s: 'Scatter diagram, correlation coefficient',         lv: 'A-Level', p: 8  },
    { t: 'Dynamics 1',                    s: 'Resultant forces, friction, connected particles',  lv: 'A-Level', p: 20 },
    { t: 'Differentiation 1',             s: 'Gradient, chain rule, implicit, applications',     lv: 'A-Level', p: 20 },
    { t: 'Integration 1',                 s: 'Indefinite, definite, area, volume of revolution', lv: 'A-Level', p: 22 },
    { t: 'Permutations & Combinations',   s: 'nPr, nCr, applications to probability',           lv: 'A-Level', p: 10 },
  ],
  s5t3: [
    { t: 'Series',                    s: 'AP, GP, proof by induction, binomial expansion', lv: 'A-Level', p: 20 },
    { t: 'Random Variables',          s: 'Discrete and continuous random variables',       lv: 'A-Level', p: 10 },
    { t: 'Probability Distributions', s: 'Binomial, normal, uniform rectangular',         lv: 'A-Level', p: 30 },
    { t: 'Error Analysis',            s: 'Propagation of errors, errors in functions',     lv: 'A-Level', p: 16 },
  ],
  s6: [
    { t: 'Vectors',               s: '3D vectors, lines, and planes',                     lv: 'A-Level', p: 22 },
    { t: 'Differentiation 2',     s: 'Trig, exponential, log, Maclaurin',                 lv: 'A-Level', p: 40 },
    { t: 'Integration 2',         s: 'By parts, substitution, trig functions, partial fractions', lv: 'A-Level', p: 34 },
    { t: 'Dynamics 2',            s: 'Resultant velocity, relative motion, projectiles',  lv: 'A-Level', p: 28 },
    { t: 'Iterative Methods',     s: 'Interpolation, Newton-Raphson, location of roots',  lv: 'A-Level', p: 22 },
    { t: 'Complex Numbers',       s: 'Argand diagram, polar form, De Moivre\'s theorem', lv: 'A-Level', p: 28 },
    { t: 'Differential Equations',s: 'First-order DEs and applications',                  lv: 'A-Level', p: 26 },
    { t: 'Flow Charts',           s: 'Algorithms, flow charts, dry runs',                 lv: 'A-Level', p: 16 },
  ],
  ol: [
    { t: 'Sets & Real Numbers',    s: 'Senior 1 foundation — sets, Venn diagrams, number line', lv: 'O-Level', p: 26 },
    { t: 'Algebra & Equations',    s: 'Linear, simultaneous, quadratic equations',              lv: 'O-Level', p: 42 },
    { t: 'Trigonometry',           s: 'SOH-CAH-TOA, sine rule, cosine rule',                   lv: 'O-Level', p: 28 },
    { t: 'Coordinate Geometry',    s: 'Gradient, straight line equation, distance formula',     lv: 'O-Level', p: 22 },
    { t: 'Vectors 2D',             s: 'Vector operations, position vectors, magnitude',         lv: 'O-Level', p: 20 },
    { t: 'Statistics & Probability', s: 'Mean, median, mode, IQR, basic probability',          lv: 'O-Level', p: 30 },
    { t: 'Circle Theorems',        s: 'S4 UCE — all six circle theorems',                      lv: 'O-Level', p: 16 },
    { t: 'Calculus Introduction',  s: 'Differentiation and integration basics',                 lv: 'O-Level', p: 14 },
  ],
};

function buildSylCard(item) {
  const levelClass = item.lv === 'A-Level' ? 'syl-lvl-a' : 'syl-lvl-o';
  return `
    <div class="syl-card">
      <span class="syl-card-level ${levelClass}">${item.lv}</span>
      <div class="syl-card-title">${item.t}</div>
      <div class="syl-card-sub">${item.s}</div>
      <div class="syl-periods">${item.p} periods</div>
    </div>
  `;
}

function showSyl(key) {
  // Update tab active state
  document.querySelectorAll('.syl-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.syl === key);
  });

  // Build and insert syllabus cards
  const grid = document.getElementById('syl-grid');
  const items = SYLLABUS[key] || [];
  grid.innerHTML = items.map(buildSylCard).join('');
}

// Attach click handlers to syllabus tabs
document.querySelectorAll('.syl-tab').forEach(tab => {
  tab.addEventListener('click', () => showSyl(tab.dataset.syl));
});

// Show S5 Term 1 on load
showSyl('s5t1');


/* ── Active nav link highlighting on scroll ────────────────────── */
const sections = document.querySelectorAll('section[id], #download, #cta');

const activeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.id;
      document.querySelectorAll('.nav-link').forEach(link => {
        link.style.color = link.getAttribute('href') === `#${id}`
          ? '#fff'
          : 'rgba(255,255,255,0.65)';
      });
    }
  });
}, { threshold: 0.4 });

sections.forEach(section => activeObserver.observe(section));


/* ── Prevent inline onclick alert on anchor tags ───────────────── */
// (The #pricing, #download links already use smooth scroll above)
document.querySelectorAll('.plan-card button').forEach(btn => {
  // Buttons already have onclick="alert(...)" from HTML — no override needed
});
