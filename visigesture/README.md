# VisiGesture

> **v0.2.0:** persistent database (H2 file / PostgreSQL), synced progress, password reset, 22 static + J/Z motion + two-hand HELP recognition, an in-browser trainable MLP/LSTM Model Lab, two-way conversation (speech-to-text + LLM gloss-to-English), and mobile sign-in. See [CHANGELOG_v0.2.md](CHANGELOG_v0.2.md).

An accessibility-focused sign-language learning and static hand-pose experimentation demo consisting of:

1. **Web App (`frontend/web`)** — React + Vite + React Router application with landing page, JWT authentication, protected dashboard, MediaPipe Hands & Face Mesh browser demos, rule-based static pose classifier, Web Speech Synthesis queue, Sign Reference catalog, Tutoring Hub (practice & quiz), and local theme/auto-speech settings.
2. **Backend API (`backend/api`)** — Java 21 + Spring Boot 3 REST API with BCrypt password hashing, signed JWT authentication, H2 in-memory database, and CORS + Vite `/api` proxy support.
3. **Mobile Companion (`mobile`)** — React Native + Expo app with bottom-tab navigation (`Home`, `Learn`, `Reference`, `Profile`) for offline ASL & ISL reference browsing.

---

## Folder Structure

```text
visigesture/
  README.md
  RUN_INSTRUCTIONS.txt
  backend/
    api/
      pom.xml
      mvnw.cmd
      src/
  frontend/
    web/
      package.json
      vite.config.js
      src/
  mobile/
    package.json
    App.js
    src/
```

---

## Technical Honesty & Known Limitations

- **Rule-Based Static Classifier Only:** Live hand recognition uses geometric rules in `frontend/web/src/utils/gestureClassifier.js` across 21 MediaPipe landmarks for 14 static shapes (`A, B, C, D, F, I, L, O, S, V, W, Y, HELLO, I LOVE YOU`). It is **not** a trained CNN/LSTM model.
- **Motion & Grammar Not Supported:** Motion-dependent ASL letters such as **J** and **Z**, two-handed signs, facial grammar, and continuous sentences cannot be recognized from a single static frame.
- **Heuristic Score:** Any score displayed during live detection is a geometric rule-match heuristic, not a calibrated probability.
- **Lip Tracking Demo:** Uses MediaPipe Face Mesh lip contours to compute normalized mouth opening/width ratios and basic viseme hints. It is **not** full lip-reading or speech recognition.
- **Simulated Modules:** Face+Sign Concept and Smart Glasses HUD Preview are UI mockups only with no biometric security or hardware connection.
- **Mobile Scope:** The Expo mobile app is a learning and reference companion with no live camera recognition or backend login. ISL entries are visual/text references only.
- **In-Memory H2 Database:** Registered users live in an in-memory H2 database (`jdbc:h2:mem:visigesture`) and are **lost whenever the backend stops**. Not suitable for production.
- **Safety Disclaimer:** Do **not** use VisiGesture for medical, emergency, security, or other safety-critical communication.

---

## Local URLs

| Service | URL |
| --- | --- |
| Web Frontend | `http://localhost:5173` |
| Backend Health Check | `http://localhost:8080/hello` |
| H2 Database Console | `http://localhost:8080/h2-console` |

H2 Console connection settings:
- **JDBC URL:** `jdbc:h2:mem:visigesture`
- **User Name:** `sa`
- **Password:** *(leave blank)*

---

## Quick Start (Windows PowerShell)

See [RUN_INSTRUCTIONS.txt](./RUN_INSTRUCTIONS.txt) for step-by-step terminal commands, environment configuration (`JWT_SECRET`, `JAVA_HOME`), and verification steps.
