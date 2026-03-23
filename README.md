# π Pi-Mathematics CBC Academy

> Uganda's premier O-Level & A-Level mathematics learning platform — built on the NCDC curriculum, powered by **Aluga 2.0 AI**.

**🌐 Live site:** [pi-mathematics.ac.ug](https://pi-mathematics.ac.ug)  
**📱 Android app:** [Google Play Store](#) *(coming soon)*

---

## What is Pi-Mathematics?

Pi-Mathematics CBC Academy is a mathematics learning platform built specifically for Ugandan secondary school students and teachers. It covers the full NCDC (National Curriculum Development Centre) syllabus from **Senior 1 through Senior 6**, including Principal Mathematics, Applied Mathematics, and Subsidiary Mathematics.

The platform is accessible on **any phone or computer browser**, and as a **native Android app** via Google Play Store.

---

## Features

| Feature | Description |
|---------|-------------|
| ✨ **Aluga 2.0 AI Tutor** | AI mathematics tutor trained on Uganda CBC methods. Shows complete step-by-step working. Accepts photos of handwritten problems. |
| 💬 **Class Discussion Zones** | Per-class groups (max 120 students). Post questions and photo solutions. Aluga 2.0 monitors and supplements all replies automatically. |
| 🎬 **Video Lessons** | Concept-focused lessons up to 30 minutes, organised by NCDC topic and term. |
| 📄 **Notes & Past Papers** | Downloadable PDF notes, worked examples, and UACE/UCE past papers. |
| 📶 **46-Hour Offline Mode** | Download content and study for up to 46 hours without internet — ideal for areas with limited connectivity. |
| ⬆ **Auto-Promotion** | One-click academic year transition. Class groups, syllabus context, and Aluga's knowledge base update automatically. |
| 🧠 **Aluga Training (RAG)** | Teacher-approved Q&A pairs and notes are embedded into Supabase Vector. Aluga searches this knowledge base before every answer. |
| 📝 **Question Builder** | Build NCDC-aligned question papers with marks allocation. Export as PDF. |
| 📊 **Progress Tracking** | Topic-by-topic progress across all terms and classes. |

---

## Curriculum Coverage

### O-Level (Senior 1 – Senior 4)
- Sets & Real Numbers
- Algebra, Equations & Inequalities
- Trigonometry (SOH-CAH-TOA, Sine & Cosine Rules)
- Coordinate Geometry
- Vectors 2D
- Statistics & Probability
- Circle Theorems
- Calculus Introduction

### A-Level — Principal Mathematics (Senior 5 – Senior 6)

**S5 Term 1 (96 periods)**
Numerical Concepts · Equations & Inequalities · Coordinate Geometry 1 · Partial Fractions · Trigonometry · Descriptive Statistics

**S5 Term 2 (96 periods)**
Correlation & Scatter · Dynamics 1 · Differentiation 1 · Integration 1 · Permutations & Combinations

**S5 Term 3 (96 periods)**
Series (AP, GP, Binomial) · Random Variables · Probability Distributions · Error Analysis

**S6 Term 1 (96 periods)**
Vectors (3D, Lines, Planes) · Differentiation 2 · Integration 2

**S6 Term 2 (96 periods)**
Dynamics 2 · Trapezium Rule · Sampling Distribution · Iterative Methods · Coordinate Geometry 2

**S6 Term 3 (70 periods)**
Complex Numbers · Differential Equations · Flow Charts & Algorithms

### A-Level — Applied Mathematics & Subsidiary Mathematics
Full coverage for both tracks across Senior 5 and Senior 6.

---

## Pricing

| Plan | Price | Access |
|------|-------|--------|
| Guest Preview | Free | 48 hours · view-only · 5 AI questions |
| Free Trial | Free | 7 days full access · no payment needed |
| Weekly | 8,000 UGX | Full access · 200 AI questions |
| Monthly | 40,000 UGX | Full access · unlimited AI · best value |

Payment via **MTN Mobile Money** and **Airtel Money**.

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Website | HTML · CSS · JavaScript | Marketing site (this repository) |
| Web App | React (Vite) + Tailwind | Full student & teacher platform |
| Mobile App | React + Capacitor | Android app (Google Play Store) |
| AI Tutor | Anthropic Claude API + RAG | Aluga 2.0 — step-by-step maths help |
| Database | Supabase (PostgreSQL + pgvector) | User data + AI knowledge base |
| Video Hosting | YouTube (Unlisted) / Cloudflare Stream | Lesson videos |
| Offline | PWA Service Worker | 46-hour offline cache |
| Payments | MTN MoMo API · Airtel Money API | Subscriptions |

---

## Repository Contents

```
pi-mathematics-website/
├── index.html        — Complete marketing website (single file)
├── README.md         — This file
└── CNAME             — Custom domain configuration (optional)
```

This website is a **self-contained single HTML file** — no build step, no framework, no dependencies. GitHub Pages serves it directly.

---

## Android App

The Android app is built from the React source using **Capacitor (Ionic)**:

```bash
npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
```

App ID: `ug.ac.pimathematics.app`  
Minimum Android: 8.0 (Oreo)  
Target SDK: 34

---

## Aluga 2.0 — How the AI learns

Aluga 2.0 uses **RAG (Retrieval-Augmented Generation)** — not model fine-tuning. This means:

1. The teacher uploads notes, worked examples, and Q&A pairs
2. Approved content is chunked and embedded as vectors in **Supabase pgvector**
3. When a student asks a question, Aluga searches the teacher's knowledge base first
4. Claude API generates the answer using the retrieved context

The result is an AI that answers using the teacher's exact methods, NCDC topic numbers, and Ugandan exam conventions — at a fraction of the cost of fine-tuning.

---

## Deployment

This website is hosted via **GitHub Pages**:

1. Push `index.html` to the `main` branch
2. Enable GitHub Pages in repository Settings → Pages → Deploy from branch `main`
3. Site goes live at `https://USERNAME.github.io/pi-mathematics-website`

For updates:
```bash
git add index.html
git commit -m "Update: describe what changed"
git push
```

GitHub Pages rebuilds automatically within ~60 seconds of every push.

---

## Contact

- 📧 Email: [support@pi-mathematics.ac.ug](mailto:support@pi-mathematics.ac.ug)
- 📱 WhatsApp support available for teachers and students
- 🏫 For school licensing and bulk subscriptions, contact directly

---

## License

© 2026 Pi-Mathematics CBC Academy · Uganda  
All rights reserved. Content is proprietary and aligned to the NCDC curriculum.

Built with 🇺🇬 for Ugandan learners.
