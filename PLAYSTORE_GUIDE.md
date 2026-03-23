# Pi-Mathematics CBC Academy — Google Play Store Publishing Guide

## Overview

Your React (Vite) app becomes an Android APK using **Capacitor** (by Ionic). 
Capacitor wraps your web app in a native Android shell — no rewrite needed.

The flow:  `React app → npm run build → Capacitor → Android Studio → APK → Google Play`

---

## Prerequisites — install these first

| Tool | Where to get it | Notes |
|------|----------------|-------|
| Node.js 18+ | nodejs.org | Already installed |
| Android Studio | developer.android.com/studio | Free. Takes 10–15 min to install |
| Java 17 | Included in Android Studio | Set JAVA_HOME |
| Google Play account | play.google.com/console | One-time $25 USD registration fee |

---

## Step 1 — Set up your React project

Your project needs a `vite.config.ts` like this:

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',          // IMPORTANT — Capacitor needs relative paths
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  }
})
```

Also add this to your `index.html` `<head>`:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, 
  viewport-fit=cover, user-scalable=no">
<!-- Prevent white flash on startup -->
<meta name="theme-color" content="#0d1f17">
```

---

## Step 2 — Install Capacitor

```bash
# In your project root
npm install @capacitor/core @capacitor/cli @capacitor/android
npm install @capacitor/splash-screen @capacitor/status-bar @capacitor/camera @capacitor/filesystem

# Initialise (only run once)
npx cap init "Pi-Mathematics CBC Academy" "ug.ac.pimathematics.app" --web-dir dist

# Copy capacitor.config.ts to your project root (provided in this folder)
```

---

## Step 3 — Build and add Android

```bash
# Build the React app
npm run build

# Add Android platform (only run once)
npx cap add android

# Sync web assets to Android folder
npx cap sync android

# Open in Android Studio (to generate keystore and test)
npx cap open android
```

---

## Step 4 — App icon and splash screen

Your icon should be the π (pi) symbol on a green (#0a5c3a) background.

Place these in `android/app/src/main/res/`:

| Folder | File | Size |
|--------|------|------|
| mipmap-mdpi | ic_launcher.png | 48×48 px |
| mipmap-hdpi | ic_launcher.png | 72×72 px |
| mipmap-xhdpi | ic_launcher.png | 96×96 px |
| mipmap-xxhdpi | ic_launcher.png | 144×144 px |
| mipmap-xxxhdpi | ic_launcher.png | 192×192 px |
| mipmap-xxxhdpi | ic_launcher_round.png | 192×192 px |

**Quick way**: Use [Android Asset Studio](https://romannurik.github.io/AndroidAssetStudio/icons-launcher.html)
- Text: π  
- Font: Serif/Italic  
- Color: #0a5c3a background, #ffffff foreground  

---

## Step 5 — Generate a release keystore

**Do this once. Store the keystore and passwords safely — you can NEVER change them.**

```bash
# Run this in your project root
keytool -genkey -v \
  -keystore pi-math-release.keystore \
  -alias pi-math \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass YOUR_STORE_PASSWORD \
  -keypass YOUR_KEY_PASSWORD \
  -dname "CN=Pi-Mathematics CBC Academy, OU=Education, O=Pi Mathematics, L=Kampala, ST=Central, C=UG"
```

Set environment variables (on Windows, add to System Environment Variables):
```
PI_MATH_KEYSTORE_PATH = C:\path\to\pi-math-release.keystore
PI_MATH_STORE_PASS    = YOUR_STORE_PASSWORD
PI_MATH_KEY_ALIAS     = pi-math
PI_MATH_KEY_PASS      = YOUR_KEY_PASSWORD
```

---

## Step 6 — Build the release APK / AAB

Google Play requires **AAB (Android App Bundle)**, not APK.

In Android Studio:
1. **Build** → **Generate Signed Bundle / APK**
2. Choose **Android App Bundle (.aab)**
3. Select your `pi-math-release.keystore`
4. Enter alias (`pi-math`) and passwords
5. Choose **release** build type
6. Click **Finish**

Output: `android/app/release/app-release.aab`

Or from command line:
```bash
cd android
./gradlew bundleRelease
```
AAB will be at: `android/app/build/outputs/bundle/release/app-release.aab`

---

## Step 7 — Google Play Console

1. Go to [play.google.com/console](https://play.google.com/console)
2. Create a new app: **"Pi-Mathematics CBC Academy"**
3. Complete **Store listing**:

### Store listing content

**Short description (80 chars max):**
```
Uganda O-Level & A-Level maths platform with AI tutor Aluga 2.0
```

**Full description (4000 chars max):**
```
Pi-Mathematics CBC Academy is Uganda's premier mathematics learning 
platform for O-Level (S1–S4) and A-Level (S5–S6) students following 
the NCDC curriculum.

ALUGA 2.0 AI TUTOR
Your personal maths tutor powered by AI. Aluga 2.0 teaches using your 
teacher's exact methods. Upload a photo of any handwritten problem and 
get complete step-by-step working instantly.

NCDC SYLLABUS COVERAGE
All 27+ Principal Mathematics topics across S5–S6 Terms 1, 2, and 3. 
O-Level S1–S4 complete coverage. Applied Mathematics. Subsidiary 
Mathematics. Exact NCDC period allocations.

CLASS DISCUSSION ZONES
Each class has its own discussion zone (max 120 students). Post 
questions, share photo solutions, and get help from classmates. Aluga 
2.0 monitors all discussions and adds corrections automatically.

46-HOUR OFFLINE MODE
Download notes, videos, and resources to study for 46 hours without 
internet — perfect for areas with limited connectivity in Uganda.

AUTO-PROMOTION
At the end of each academic year, teachers run auto-promotion with one 
tap. All class groups, Aluga's knowledge base, and syllabus context 
update automatically.

AFFORDABLE PRICING
- Guest preview: 48 hours FREE (no account needed)
- Weekly: 8,000 UGX
- Monthly: 40,000 UGX (best value)
- Free 7-day trial for new accounts

Pay via MTN Mobile Money or Airtel Money — no international card needed.

#Uganda #Mathematics #CBCUganda #NCDC #UCE #UACE #OLevel #ALevel
```

**Category:** Education  
**Content rating:** Everyone  
**Target age group:** 13–17 (secondary school students)  

### Screenshots needed (minimum 2, recommended 8)
Take screenshots on an Android phone showing:
1. Landing / home screen
2. Aluga 2.0 chat (with maths solution)
3. Syllabus topic list
4. Class discussion zone
5. Offline downloads
6. Subject selection (O-Level / A-Level)
7. Teacher upload panel
8. Question paper builder

Screenshot size: 1080×1920 px (portrait) or 1920×1080 px (landscape)

**Feature graphic:** 1024×500 px  
- Green (#0a5c3a) background  
- π symbol prominently displayed  
- Text: "Pi-Mathematics CBC Academy · Uganda"  

---

## Step 8 — Upload and release

1. In Play Console → **Production** → **Create new release**
2. Upload `app-release.aab`
3. Write release notes: *"Initial release of Pi-Mathematics CBC Academy"*
4. Click **Save** → **Review release** → **Start rollout to Production**

Google typically reviews apps within **3–7 days** for first submissions.

---

## Step 9 — Update the app later

Whenever you change code:

```bash
# Update version in android/app/build.gradle:
# versionCode 2      ← increment by 1 each time
# versionName "1.1.0"

npm run build
npx cap sync android
cd android && ./gradlew bundleRelease
```
Then upload new AAB to Play Console.

---

## Folder structure after setup

```
pi-mathematics/
├── src/
│   └── App.jsx              ← Your PiMathAcademy.jsx goes here
├── dist/                    ← Built by npm run build
├── android/                 ← Created by npx cap add android
│   └── app/
│       ├── build.gradle     ← Copy android_build.gradle here
│       └── src/main/
│           ├── AndroidManifest.xml   ← Copy AndroidManifest.xml here
│           └── res/                  ← App icons go here
├── capacitor.config.ts      ← Provided in this folder
├── vite.config.ts
├── index.html
└── package.json
```

---

## Common issues and fixes

| Problem | Fix |
|---------|-----|
| White screen on startup | Set `base: './'` in vite.config.ts |
| Camera not working | Add CAMERA permission to AndroidManifest.xml (already included) |
| API calls blocked | Add domains to `allowNavigation` in capacitor.config.ts |
| Keyboard covers input | Capacitor Keyboard plugin handles this automatically |
| App too large (>150MB) | Use `minifyEnabled true` in build.gradle |
| `npx cap sync` fails | Run `npm run build` first, then sync |
| Play Store rejects app | Ensure versionCode increments on each upload |

---

## Cost summary

| Item | Cost |
|------|------|
| Google Play Developer account | $25 USD (one-time) |
| Android Studio | Free |
| Capacitor | Free (open source) |
| App hosting (web version) | Free (Vercel / Netlify) |
| Backend: Supabase | Free tier → $25/month for production |
| Anthropic API (Aluga 2.0) | ~UGX 0.3 per student question |
| Total to publish | ~$25 + developer time |

---

## Questions?

Contact: support@pi-mathematics.ac.ug  
WhatsApp support available for setup assistance.
