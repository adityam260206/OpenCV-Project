# Software Requirements Specification (SRS)
## VisiGesture — AI Sign Language Communication Assistant

**Document ID:** `VISIGESTURE-SRS-001`  
**Document Version:** `1.0` (Baseline for Codebase Version `0.1.0`, Commit `af5d0d8`)  
**Project Title:** VisiGesture — AI Sign Language Communication Assistant  
**Domain:** Accessibility Technology, Computer Vision, Deep Learning Landmark Estimation, Assistive Learning  
**Target Problem Use Case:** Addressing communication barriers faced by hearing-impaired (Deaf and Hard-of-Hearing) individuals using Computer Vision and Deep Learning-assisted visual gesture understanding  

---

## Revision History

| Document Version | Codebase Baseline | Date | Description |
| :--- | :--- | :--- | :--- |
| `1.0` | `0.1.0` (`af5d0d8`) | 2026-12-04 | Initial complete IEEE-830 style SRS documenting the implemented Web Application, Spring Boot Authentication API, and Expo Mobile Companion App, including exact Computer Vision pipeline boundaries and technical limitations. |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [System Features and Functional Requirements](#3-system-features-and-functional-requirements)
4. [External Interface Requirements](#4-external-interface-requirements)
5. [Data Design and Persistence Model](#5-data-design-and-persistence-model)
6. [AI and Computer Vision Pipeline Specification](#6-ai-and-computer-vision-pipeline-specification)
7. [Non-Functional Requirements](#7-non-functional-requirements)
8. [Verification, Testing, and Traceability](#8-verification-testing-and-traceability)
9. [Known Limitations and Future Capstone Iterations](#9-known-limitations-and-future-capstone-iterations)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional, architectural, algorithmic, interface, data, security, and verification requirements of **VisiGesture**, an accessibility-focused AI Sign Language Communication Assistant developed as an AI Capstone project.

This document establishes a verifiable technical baseline for **Version `0.1.0`** of the project as implemented across its three sub-applications (`frontend/web`, `backend/api`, and `mobile`) so that future capstone iterations (such as adding trained CNN/LSTM sequence models, persistent cloud databases, or on-device mobile inference) can be traced, reviewed, and delta-updated accurately.

### 1.2 Capstone Problem Statement & Scope
Hearing-impaired, Deaf, and Hard-of-Hearing individuals frequently face everyday communication barriers when interacting with people who do not know sign language—across classrooms, clinics, customer service counters, and digital workspaces. Bridging this gap requires accessible tools that both:
1. **Translate visual hand poses** into readable text and optional spoken audio for non-signing listeners, and
2. **Teach foundational sign-language vocabulary** to learners to reduce asymmetric fluency.

**Scope of Current Version (`0.1.0`):**
- **Web Application (`visigesture/frontend/web`):** Authenticated React + Vite web platform featuring account login/signup, an 8-section protected dashboard, real-time browser webcam landmark visualization powered by MediaPipe Hands and Face Mesh (CDN), a deterministic rule-based static hand-pose classifier for `14` static ASL poses, a stabilized sign-to-text queue with rule-based joining and Web Speech Synthesis read-aloud, an interactive ASL Reference catalog (`34` entries), a Tutoring Hub (guided webcam Practice + 5-question Quiz), session progress tracking, persisted UI preferences, and clearly labeled UI simulation mockups.
- **Backend REST API (`visigesture/backend/api`):** Java 21 + Spring Boot 3.4.5 REST service providing registration, login (via email or mobile number), BCrypt password hashing, HMAC-SHA256 JWT authentication, CORS protection, and an in-memory H2 database for local development.
- **Mobile Companion (`visigesture/mobile`):** React Native + Expo (`~52.0.0`) cross-platform companion app with 4 bottom tabs (`Home`, `Learn`, `Reference`, `Profile`) providing offline browsing of `26` ASL alphabet letters, `8` common ASL words, and `6` Indian Sign Language (ISL) reference entries.

### 1.3 Definitions, Acronyms, and Abbreviations

| Term / Acronym | Definition |
| :--- | :--- |
| **ASL** | American Sign Language. |
| **ISL** | Indian Sign Language (included in mobile reference mode as text/visual guidance only). |
| **MediaPipe Hands** | Deep-learning-based palm detection and 21-keypoint 3D hand-landmark estimation framework loaded in-browser via CDN. |
| **MediaPipe Face Mesh** | Deep-learning-based 468+ point facial landmark estimation model used in VisiGesture's Lip Tracking Demo. |
| **Heuristic Score** | A normalized value (`0` to `1`) emitted by `gestureClassifier.js` indicating geometric rule match confidence; **not** a calibrated neural-network softmax probability. |
| **Viseme** | Visual mouth shape category associated with speech articulation (e.g., open vowel, rounded mouth, spread smile, closed rest). |
| **JWT** | JSON Web Token (RFC 7519), signed via HMAC-SHA256 (`HS256`) for stateless REST authorization. |
| **BCrypt** | Adaptive cryptographic password-hashing function (`BCryptPasswordEncoder`). |
| **TTS** | Text-to-Speech, implemented via the browser's `window.speechSynthesis` API. |
| **CORS** | Cross-Origin Resource Sharing. |
| **H2** | Embedded Java SQL database configured in volatile in-memory mode for local development. |

### 1.4 Technical Honesty & Safety Disclaimer

> [!IMPORTANT]
> **AI Implementation Boundary (Current Version `0.1.0`):**
> - **Deep Learning Component:** Pre-trained **MediaPipe Hands** and **MediaPipe Face Mesh** deep neural networks perform real-time keypoint/landmark extraction from webcam video frames locally in the browser.
> - **Gesture Classification Component:** Classification of the 21 hand landmarks into sign labels is performed by a **transparent, deterministic geometric rule-based classifier** (`gestureClassifier.js`), **not** a custom-trained CNN, LSTM, or Transformer gesture classifier.
> - **Static Single-Frame Scope:** Only `14` static single-hand poses (`A`, `B`, `C`, `D`, `F`, `I`, `L`, `O`, `S`, `V`, `W`, `Y`, `HELLO`, `I LOVE YOU`) are supported. Dynamic/motion signs (e.g., `J`, `Z`), two-handed signs (e.g., `HELP`), facial grammar, and continuous conversational signing are not recognized.
> - **Lip Tracking Scope:** Computes geometric mouth-opening/width ratios and coarse viseme hints only; it is **not** automated speech-to-text or full lip-reading.
> - **Simulated Modules:** Face+Sign Concept and Smart Glasses HUD Mockup are UI previews only with zero biometric verification or wearable hardware integration.

> [!CAUTION]
> **Safety-Critical Usage Prohibition:** VisiGesture is an educational and prototyping demonstration. It must **never** be used for medical communication, emergency dispatch, legal interpretation, security authentication, or any safety-critical environment.

### 1.5 References
- Root Overview: `visigesture/README.md`
- Setup & Execution Guide: `visigesture/RUN_INSTRUCTIONS.txt`
- Web Classifier & Catalog: `visigesture/frontend/web/src/utils/gestureClassifier.js`, `visigesture/frontend/web/src/utils/signCatalog.js`
- MediaPipe & Speech Utilities: `visigesture/frontend/web/src/utils/mediapipeLoader.js`, `visigesture/frontend/web/src/utils/speech.js`
- Backend API Configuration & Security: `visigesture/backend/api/pom.xml`, `visigesture/backend/api/src/main/resources/application.properties`, `visigesture/backend/api/src/main/java/com/visigesture/api/config/SecurityConfig.java`
- Mobile Companion Data & Navigation: `visigesture/mobile/App.js`, `visigesture/mobile/src/data/signs.js`

---

## 2. Overall Description

### 2.1 Problem Context & Use Case
Communication between Deaf/Hard-of-Hearing signers and hearing individuals who lack sign-language literacy is frequently constrained by lack of interpreter availability and high cost of specialized assistive hardware. VisiGesture prototypes a low-barrier software ecosystem utilizing standard webcams, browser-side computer vision, speech synthesis, and cross-platform reference apps.

### 2.2 Product Perspective & Architecture
VisiGesture is structured as three independent, decoupled applications inside `visigesture/`:

```mermaid
flowchart LR
    subgraph Client_Web ["Web Application (React 19 + Vite :5173)"]
        UI["Landing / Auth / Dashboard UI"]
        CV["MediaPipe Hands & Face Mesh\n(Browser WASM / WebGL via CDN)"]
        Rules["Rule-Based Classifier\n(14 Static Poses + Unknown)"]
        TTS["Browser Web Speech Synthesis"]
        LS["localStorage\n(JWT Token, Theme, Auto-Speak)"]
        UI --> CV --> Rules --> UI
        UI --> TTS
        UI <--> LS
    end

    subgraph Proxy ["Vite Dev Proxy (/api -> :8080)"]
        P["Path Rewrite ^/api"]
    end

    subgraph Backend ["Spring Boot 3.4.5 API (Java 21 :8080)"]
        Sec["SecurityConfig + JwtAuthenticationFilter"]
        Ctrl["AuthController & HealthController"]
        Svc["AuthService & JwtService (HS256) + BCrypt"]
        Repo["AppUserRepository (Spring Data JPA)"]
        H2[("H2 In-Memory DB\njdbc:h2:mem:visigesture")]
        Sec --> Ctrl --> Svc --> Repo --> H2
    end

    subgraph Mobile ["Mobile Companion (Expo RN :8081)"]
        Tabs["Bottom Tabs: Home / Learn / Reference / Profile"]
        StaticData["Local Catalog: ASL A-Z, ASL Words, ISL"]
        Tabs --> StaticData
    end

    UI -- "HTTPS /api/auth/* & /api/hello" --> P --> Sec
    CV -. "Script & Model Assets" .-> CDN[("jsDelivr CDN")]
```

### 2.3 Product Functions Summary
1. **Account Management & Authentication:** Registration (`name`, `email`, `mobile`, `password`, `confirmPassword`), sign-in (`email` or `mobile` + `password`), JWT issuance, protected route gating, current-user retrieval, and logout.
2. **Real-Time Hand Pose Experimentation:** Consent-gated webcam capture, 21-point hand skeleton rendering, 14-pose static rule matching, frame stability filtering (`6` frames) with duplicate cooldown (`1800 ms`), text queue assembly, rule-based phrase join preview, and optional Web Speech read-aloud.
3. **Lip Contour Viseme Demo:** Consent-gated webcam Face Mesh capture drawing outer/inner lip rings and displaying normalized `mouthOpenRatio`, `mouthWidthRatio`, and 4 coarse viseme shape hints.
4. **ASL Reference Catalog:** Browse `26` ASL letters and `8` common words with search-free category filters (`All` vs. `Classifier-Supported`), explicit static/motion limitations, and direct jump-to-practice buttons.
5. **Interactive Tutoring Hub:** Practice mode with guided pose selection and webcam pose verification (`+25` local Demo XP per unique verified pose) plus a 5-question conceptual quiz with immediate answer explanations.
6. **Dashboard Session Analytics, Profile & Accessibility Settings:** View recent session detections (up to `30`), milestone badges (`4` sample badges), read-only JWT profile data, persistent Dark/Light theme toggle, and persistent Auto-Speech toggle.
7. **Simulated Concept Modules:** Interactive previews for Face+Sign Concept and Smart Glasses HUD Overlay, isolated from real security or hardware.
8. **Mobile Offline Reference Companion:** Browse ASL alphabet, ASL common words, and ISL educational reference phrases on iOS/Android/Web via Expo without network dependency or camera tracking.

### 2.4 User Classes and Characteristics

| User Class | Primary Goals | Technical Constraints / Access |
| :--- | :--- | :--- |
| **Hearing-Impaired / Deaf Signer** | Experiment with static hand-pose recognition into spoken/queued text for basic communication trials. | Uses Web Dashboard (`Live Translation`), requires browser webcam permissions and modern browser. |
| **Hearing Learner / Educator** | Study ASL alphabet & common phrases, verify handshapes via webcam, and test knowledge with quizzes. | Uses Web Dashboard (`Sign Reference`, `Tutoring Hub`) and/or Mobile Companion (`Learn`, `Reference`). |
| **Mobile Offline User** | Quick pocket reference for ASL letters, common words, and ISL greetings. | Uses Expo Mobile App (`Home`, `Learn`, `Reference`, `Profile`); no backend login or camera needed. |
| **Capstone Evaluator / Developer** | Inspect system architecture, API security, rule thresholds, automated tests, and honest technical boundaries. | Uses local PowerShell startup, Vitest/Maven test runners, H2 Console (`/h2-console`), and health endpoint (`/hello`). |

### 2.5 Operating Environment
- **Development OS:** Microsoft Windows (PowerShell 5.1 command-line workflow documented in `RUN_INSTRUCTIONS.txt`).
- **Backend Runtime:** Java `21` language target (verified executing with `JAVA_HOME = C:\Program Files\Java\jdk-23`) and Maven Wrapper `3.3.4` (`mvnw.cmd`).
- **Web Browser Runtime:** Modern desktop/mobile Chromium, Firefox, or Edge supporting `navigator.mediaDevices.getUserMedia`, HTML5 `<canvas>`, `WebAssembly`/`WebGL`, `localStorage`, and `window.speechSynthesis` over `http://localhost:5173` (or HTTPS in deployed contexts).
- **Mobile Runtime:** Expo SDK `~52.0.0`, React Native `0.76.7`, tested via Android Metro export (`npx expo export --platform android`).

### 2.6 Design and Implementation Constraints
1. **No Raw Media Transmission:** Webcam video streams, still frames, landmark vectors, and facial geometry must remain exclusively in browser memory and never be transmitted to or persisted by the backend.
2. **Volatile Database Persistence:** The backend uses `jdbc:h2:mem:visigesture;DB_CLOSE_DELAY=-1`; all user records are lost when the backend JVM shuts down.
3. **Internet Requirement for CDN Vision Assets:** Unless cached by the browser, MediaPipe Hands (`@mediapipe/hands@0.4.1675469240`) and Face Mesh (`@mediapipe/face_mesh@0.4.1633559619`) scripts and model binaries require active internet access to `cdn.jsdelivr.net`.
4. **No Fake Auth or Forgotten Password Flows:** Fake Google OAuth and non-functional "Forgot Password" links are omitted; password reset is explicitly documented as unavailable in `0.1.0`.
5. **Consistent Token & Proxy Convention:** Web frontend exclusively calls `/api/*` (proxied to `http://localhost:8080/*`) and stores the Bearer JWT under `localStorage` key `visigesture_auth_token`.

### 2.7 Assumptions and Dependencies
- **Web Dependencies (`frontend/web/package.json`):** `react` `^19.0.0`, `react-dom` `^19.0.0`, `react-router-dom` `^7.4.0`, Vite `^6` plugin (`@vitejs/plugin-react` `^4.3.4`), `vitest` `^3.1.1`, `@testing-library/react` `^16.3.0`, `jsdom` `^26.0.0`, `eslint` `^9.22.0`.
- **Backend Dependencies (`backend/api/pom.xml`):** `spring-boot-starter-parent` `3.4.5`, `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`, `com.h2database:h2`, `io.jsonwebtoken:jjwt-*` `0.12.6`.
- **Mobile Dependencies (`mobile/package.json`):** `expo` `~52.0.0`, `react` `18.3.1`, `react-native` `0.76.7`, `@react-navigation/native` `^7.0.14`, `@react-navigation/bottom-tabs` `^7.2.0`, `@expo/vector-icons` `^14.0.4`, `expo-asset` `~11.0.5`, `expo-font` `~13.0.4`.

---

## 3. System Features and Functional Requirements

### 3.1 Public Landing & Routing
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-WEB-01` | The web application shall expose public routes `/` (`LandingPage`), `/login` (`LoginPage`), `/signup` (`SignupPage`), and protected route `/dashboard` (`DashboardPage`), redirecting unknown paths (`*`) to `/`. | `src/App.jsx` |
| `FR-WEB-02` | The landing page shall display VisiGesture branding, primary navigation (`Features`, `How It Works`, `Sign In`, `Get Started` or `Open Dashboard` when authenticated), a hero section with `Launch App` and `Learn More` CTAs, static pose preview chips (`A`, `B`, `F`, `L`, `V`, `ILY`), 4 core feature cards, and a "How It Works" section. | `src/pages/LandingPage.jsx` |
| `FR-WEB-03` | The landing page shall prominently render an `Experimental Demo Notice` warning that recognition uses a rule-based classifier for `14` static poses and must not be used for medical, emergency, security, or safety-critical purposes. | `src/pages/LandingPage.jsx` |
| `FR-WEB-04` | Unauthenticated requests to `/dashboard` shall redirect via `ProtectedRoute` to `/login`, preserving the target location; authenticated users visiting `/login` or `/signup` shall automatically redirect to `/dashboard`. | `src/components/ProtectedRoute.jsx`, `LoginPage.jsx`, `SignupPage.jsx` |

### 3.2 Authentication & User Accounts
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-AUTH-01` | The Sign-Up form shall collect `name`, `email`, `mobile`, `password`, and `confirmPassword`, validating minimum name length (`>= 2`), email syntax, normalized mobile digit count (`7–15` digits with optional leading `+`), password length (`>= 8`), and matching confirmation before submission. | `src/pages/SignupPage.jsx` |
| `FR-AUTH-02` | `POST /auth/register` shall validate inputs via Jakarta Bean Validation (`RegisterRequest`), strip spaces/hyphens/parentheses from `mobile`, lowercase/trim `email`, reject password mismatch (`400 Bad Request`) and duplicate `email` or `mobile` (`409 Conflict`), hash the password with `BCryptPasswordEncoder`, persist `AppUser`, and return `201 Created` with an `AuthResponse` JWT (`Bearer`). | `AuthController.java`, `AuthService.java`, `RegisterRequest.java` |
| `FR-AUTH-03` | The Sign-In form and `POST /auth/login` shall accept either an `email` (detected when `identifier` contains `@`, matched case-insensitively) or a normalized `mobile` number along with `password`. Invalid credentials shall return `401 Unauthorized` without revealing which field failed. | `LoginPage.jsx`, `AuthService.java` |
| `FR-AUTH-04` | `GET /auth/me` shall require a valid `Authorization: Bearer <token>` header, parse the signed HS256 JWT via `JwtAuthenticationFilter` + `JwtService`, look up the active `AppUser` by `userId` subject, and return `UserResponse` (`id`, `name`, `email`, `mobile`, `createdAt`). Invalid/expired tokens or missing users shall return `401 Unauthorized` JSON via `ApiErrorResponse`. | `JwtAuthenticationFilter.java`, `AuthController.java`, `SecurityConfig.java` |
| `FR-AUTH-05` | On app initialization (`AuthContext`), if a token exists in `localStorage` (`visigesture_auth_token`), the frontend shall call `GET /auth/me` to hydrate session state and clear the token if rejected (`401`/`403`). Logout shall remove the stored token and clear in-memory user state. | `src/context/AuthContext.jsx`, `src/api.js` |
| `FR-AUTH-06` | `GET /hello` shall return API health metadata (`status`, `service`, `database`, `timestamp`) for diagnostics without authentication. | `HealthController.java` |
| `FR-AUTH-07` | All network and backend proxy failures (`fetch` rejection or `502+` responses) shall surface clear, actionable error messages via `ApiClientError` rather than failing silently. | `src/api.js` |

### 3.3 Protected Dashboard Shell
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-DASH-01` | The authenticated dashboard shall render a persistent desktop sidebar and responsive mobile toggle drawer with 8 views: `Overview`, `Live Translation`, `Sign Reference`, `Tutoring Hub`, `Achievements / Progress`, `Profile`, `Settings`, and `Simulated Demos`. | `src/pages/DashboardPage.jsx` |
| `FR-DASH-02` | The top bar shall display the active section title, signed-in user's name/shortcut to `Profile`, shortcut to `Settings`, and a working `Sign Out` button. | `src/pages/DashboardPage.jsx` |
| `FR-DASH-03` | `Overview` (`OverviewSection.jsx`) shall greet the authenticated user by `name`, provide quick action buttons to `Live Translation`, `Tutoring Hub`, and `Sign Reference`, display current session stats (`demoXp`, verified pose count, session detection count), and list recent browser-session detections without fabricating accuracy/latency metrics. | `src/components/dashboard/OverviewSection.jsx` |

### 3.4 Live Translation (Hand Gestures & Lip Tracking Demo)
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-CV-01` | Live Translation shall provide two mutually exclusive modes: **Hand Gestures** (`hands`) and **Lip Tracking Demo** (`lips`), automatically stopping active camera streams when switching modes or unmounting. | `LiveTranslationSection.jsx` |
| `FR-CV-02` | The application shall request webcam access (`navigator.mediaDevices.getUserMedia`, video-only `640x480` ideal, `audio: false`) **only** after the user explicitly clicks the `Enable Camera` / start button. | `LiveTranslationSection.jsx` |
| `FR-CV-03` | Clicking `Stop Camera` shall cancel the `requestAnimationFrame` loop, invoke `.close()` on the MediaPipe detector, call `.stop()` on every `MediaStreamTrack`, clear `video.srcObject` and the overlay `<canvas>`, and reset detection state to `idle`. | `LiveTranslationSection.jsx` |
| `FR-CV-04` | Camera permission errors (`NotAllowedError`, `PermissionDeniedError`), missing hardware (`NotFoundError`), insecure context unavailability, and CDN script loading failures shall be displayed as explicit UI error alerts. | `LiveTranslationSection.jsx`, `mediapipeLoader.js` |
| `FR-CV-05` | In **Hand Gestures** mode, MediaPipe Hands (`0.4.1675469240`) shall draw 21 landmarks and skeletal connections (`HAND_CONNECTIONS`) onto the canvas and pass normalized landmarks to `classifyStaticHandPose(landmarks)`. | `LiveTranslationSection.jsx`, `mediapipeLoader.js` |
| `FR-CV-06` | When no hand is in frame, the UI shall explicitly indicate `No hand detected`. When a hand is detected but fails all static rules or fails palm-size sanity check (`palmSize < 0.02`), the classifier shall explicitly return `sign: 'Unknown'` (`isKnown: false`, `heuristicScore: 0`). | `LiveTranslationSection.jsx`, `gestureClassifier.js` |
| `FR-CV-07` | Predicted labels shall be clearly presented alongside their `heuristicScore` and explicitly labeled as approximate experimental geometric rule matches—not neural-network probabilities. | `LiveTranslationSection.jsx` |
| `FR-CV-08` | A recognized known sign shall only be appended to the **Text Queue** after remaining identical for `STABLE_FRAME_THRESHOLD = 6` consecutive frames, subject to `SAME_SIGN_COOLDOWN_MS = 1800` ms de-duplication when holding the same pose continuously. | `LiveTranslationSection.jsx` |
| `FR-CV-09` | The Text Queue shall display accumulated tokens, provide `Reset Queue` and `Speak` controls (using `window.speechSynthesis`), and render a transparent rule-based join preview via `formatQueueDemo(signs)` (combining consecutive 1-character fingerspelled letters and title-casing multi-letter tokens, appended with `(rule-based queue join demo)`). | `LiveTranslationSection.jsx`, `gestureClassifier.js`, `speech.js` |
| `FR-CV-10` | Automatic TTS speech on queue insertion shall occur **only** if the user has enabled `autoSpeak` in Settings and `isSpeechSupported()` returns `true`. | `LiveTranslationSection.jsx`, `ThemeContext.jsx` |
| `FR-CV-11` | In **Lip Tracking Demo** mode, MediaPipe Face Mesh (`0.4.1633559619`) shall render outer (`21`-point loop) and inner (`21`-point loop) lip contours and compute `mouthOpenRatio`, `mouthWidthRatio`, and a heuristic `visemeHint`, explicitly labeled as experimental contour measurements rather than speech recognition or lip-reading. | `LiveTranslationSection.jsx`, `mediapipeLoader.js` |

### 3.5 Sign Reference Catalog
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-REF-01` | `SignReferenceSection` shall provide category tabs for **ASL Alphabet** (`26` letters `A–Z`) and **Common Words** (`8` entries: `HELLO`, `I LOVE YOU`, `THANK YOU`, `PLEASE`, `SORRY`, `HELP`, `WATER`, `GOODBYE`). | `SignReferenceSection.jsx`, `signCatalog.js` |
| `FR-REF-02` | A filter toggle shall switch between **All Items (`34`)** and **Classifier-Supported Only (`14`)**, strictly reflecting `classifierSupported` in `signCatalog.js`. Unsupported motion/two-hand/ambiguous signs (such as `J`, `Z`, `THANK YOU`, `HELP`) shall render explicit limitation notes rather than false support badges. | `SignReferenceSection.jsx`, `signCatalog.js` |
| `FR-REF-03` | Classifier-supported cards shall allow jumping directly to `Tutoring Hub` (`Practice`) pre-selected with that target pose. | `DashboardPage.jsx`, `SignReferenceSection.jsx` |

### 3.6 Tutoring Hub (Practice & Quiz)
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-TUT-01` | **Practice Mode** shall let users choose any of the `14` supported static poses, read its handshape instruction and limitation note, and optionally start webcam verification via MediaPipe Hands + `classifyStaticHandPose`. | `TutoringHubSection.jsx` |
| `FR-TUT-02` | Practice verification shall require `PRACTICE_STABLE_FRAMES = 6` consecutive matching frames before awarding `+25` Demo XP, and `DashboardPage` shall prevent awarding duplicate XP for repeating an already-verified pose within the session. | `TutoringHubSection.jsx`, `DashboardPage.jsx` |
| `FR-TUT-03` | **Quiz Mode** shall present `QUIZ_QUESTIONS` (`5` multiple-choice questions on static vs. dynamic signs, ILY shape, F vs. O, A vs. S, and heuristic scores), show immediate correctness feedback with explanations, track score (`0..5`), update `quizBestScore` on completion, and support full quiz restart. | `TutoringHubSection.jsx`, `signCatalog.js` |

### 3.7 Progress, Profile, Settings & Simulated Demos
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-PROG-01` | `ProgressSection` shall display session-only Demo XP, detection count (recent history capped at `30` entries), verified pose count, and `4` example milestone badges (`First Verified Pose`, `Five-Pose Explorer`, `Queue Communicator`, `Quiz Explorer`), explicitly clarifying no cross-device or server-side persistence exists. | `ProgressSection.jsx`, `DashboardPage.jsx` |
| `FR-PROF-01` | `ProfileSection` shall display read-only user fields (`id`, `name`, `email`, `mobile`, `createdAt`) sourced from `GET /auth/me`, explain that no profile-update endpoint exists, and provide `Sign Out`. | `ProfileSection.jsx` |
| `FR-SET-01` | `SettingsSection` shall allow switching between **Dark** and **Light** themes (`data-theme` attribute on `<html>`), persisting across reloads via `localStorage` (`visigesture_theme`). | `SettingsSection.jsx`, `ThemeContext.jsx` |
| `FR-SET-02` | `SettingsSection` shall allow toggling **Auto-Speak Queued Signs** (`visigesture_auto_speak`), disabling the toggle with an explanatory message if Web Speech Synthesis is unsupported. | `SettingsSection.jsx`, `ThemeContext.jsx` |
| `FR-SIM-01` | `ExperimentalDemosSection` shall house **Face + Sign Concept** (explicitly noting mock verification disabled / non-biometric) and **Smart Glasses HUD Mockup** (sample text buttons updating a simulated HUD box with `No Hardware Connected` badge). | `ExperimentalDemosSection.jsx` |

### 3.8 Companion Mobile Application
| ID | Requirement | Source File |
| :--- | :--- | :--- |
| `FR-MOB-01` | The mobile app shall implement 4-tab bottom navigation (`Home`, `Learn`, `Reference`, `Profile`) using `@react-navigation/bottom-tabs` and dark UI styling (`COLORS`). | `mobile/App.js`, `mobile/src/theme/colors.js` |
| `FR-MOB-02` | `HomeScreen` shall display an explicit **Web-Only Live Camera Notice** clarifying live pose tracking is web-only, plus 4 navigation cards to `Learn`, `Reference (ASL)`, `Reference (ISL)`, and `Profile`. | `mobile/src/screens/HomeScreen.js` |
| `FR-MOB-03` | `LearnScreen` shall provide category tabs (`Alphabet A–Z` and `Common Words`), interactive sign selection, descriptions, and a badge indicating whether the VisiGesture **web** classifier supports each shape. | `mobile/src/screens/LearnScreen.js`, `mobile/src/data/signs.js` |
| `FR-MOB-04` | `ReferenceScreen` shall display **ASL Words** (`8` items) and **ISL Reference** (`6` phrases: `NAMASTE / GREETING`, `DHANYAVAAD (THANK YOU)`, `KRIPAYA (PLEASE)`, `PAANI (WATER)`, `MADAD (HELP)`, `HAAN (YES)`) with an explicit notice that no ISL camera recognition model exists. | `mobile/src/screens/ReferenceScreen.js`, `mobile/src/data/signs.js` |
| `FR-MOB-05` | `ProfileScreen` shall display active mode `Guest (Offline Companion Demo)` and document that mobile authentication is not connected to the local Spring Boot API. | `mobile/src/screens/ProfileScreen.js` |

---

## 4. External Interface Requirements

### 4.1 User Interfaces
- **Web Routes:** `/` (public landing), `/login`, `/signup`, `/dashboard` (protected). Supports responsive mobile drawer (`mobile-menu-toggle`) and accessible focus/ARIA attributes (`aria-current="page"`, `aria-expanded`, `role="alert"`, `role="note"`, `aria-invalid`, `aria-pressed`). Theme variables toggle cleanly between Dark (`default`) and Light via `[data-theme="light"]` in `src/styles/app.css`.
- **Mobile UI:** Dark-themed native React Native views (`bgPrimary` dark background, `accentTeal` highlights) with Ionicons tab icons (`home-outline`, `hand-left-outline`, `book-outline`, `person-outline`).

### 4.2 Hardware Interfaces
- **Webcam:** Accessed exclusively via `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })` upon explicit user interaction.
- **Audio Output:** Accessed indirectly via browser `window.speechSynthesis` (`SpeechSynthesisUtterance` with `rate = 0.95`, `pitch = 1.0`) when user clicks `Speak` or enables `Auto-Speak`.

### 4.3 Software & REST API Interfaces

**Vite Frontend Proxy (`frontend/web/vite.config.js`):**  
Requests to `http://localhost:5173/api/*` are proxied with path rewrite `^/api -> ""` to `http://localhost:8080/*`.

| Method & Path | Auth | Request Body / Headers | Success Response | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET /hello` | Public | None | `200 OK` JSON (`status`, `service`, `database`, `timestamp`) | — |
| `POST /auth/register` | Public | `RegisterRequest` (`name`, `email`, `mobile`, `password`, `confirmPassword`) | `201 Created` `AuthResponse` (`token`, `tokenType: "Bearer"`, `expiresInMs`, `user`) | `400` validation / password mismatch / mobile digit length; `409` duplicate email or mobile |
| `POST /auth/login` | Public | `LoginRequest` (`identifier`, `password`) | `200 OK` `AuthResponse` | `400` missing fields; `401` invalid credentials |
| `GET /auth/me` | `Bearer <jwt>` | `Authorization: Bearer <token>` | `200 OK` `UserResponse` (`id`, `name`, `email`, `mobile`, `createdAt`) | `401` missing/invalid/expired token or deleted user |

**Standard Error Payload (`ApiErrorResponse`):**  
JSON structure containing `status`, `error`, `message`, `timestamp`, and optional `fieldErrors` map (for `@Valid` `MethodArgumentNotValidException` responses).

```mermaid
sequenceDiagram
    actor U as User (Web Browser)
    participant FE as React App (:5173 /api)
    participant Filter as JwtAuthenticationFilter
    participant Auth as AuthController / AuthService
    participant DB as H2 (app_users)

    U->>FE: Submit Sign Up form
    FE->>Auth: POST /api/auth/register (JSON)
    Auth->>DB: Check email/mobile uniqueness & save BCrypt hash
    DB-->>Auth: Saved AppUser (id, createdAt)
    Auth-->>FE: 201 Created + HS256 JWT + UserResponse
    FE->>FE: Store token in localStorage ("visigesture_auth_token")
    FE-->>U: Navigate to /dashboard

    Note over U,DB: Subsequent protected lookup / page reload
    FE->>Filter: GET /api/auth/me (Authorization: Bearer <jwt>)
    Filter->>Filter: Verify HS256 signature & expiration
    Filter->>Auth: Set SecurityContext principal = userId
    Auth->>DB: findById(userId)
    DB-->>Auth: AppUser record
    Auth-->>FE: 200 OK UserResponse
```

### 4.4 Communications Protocols
- Local REST API communication uses HTTP/1.1 JSON (`Content-Type: application/json`), with CORS configured for `http://localhost:5173` and `http://127.0.0.1:5173` (overridable via `CORS_ALLOWED_ORIGINS`).
- CDN asset loading uses HTTPS (`cdn.jsdelivr.net`) for MediaPipe JavaScript, WASM, and pre-trained TFLite model files.

---

## 5. Data Design and Persistence Model

### 5.1 Backend Database Schema (`app_users`)
Managed by Spring Data JPA / Hibernate (`ddl-auto=update`) on in-memory H2 (`jdbc:h2:mem:visigesture;DB_CLOSE_DELAY=-1`).

```mermaid
erDiagram
    APP_USERS {
        BIGINT id PK "Auto-increment identity"
        VARCHAR(100) name "NOT NULL"
        VARCHAR(150) email UK "NOT NULL, normalized lowercase"
        VARCHAR(25) mobile UK "NOT NULL, stripped punctuation"
        VARCHAR(100) password_hash "NOT NULL, BCrypt hash"
        TIMESTAMP created_at "NOT NULL, @PrePersist Instant"
    }
```

### 5.2 Browser LocalStorage & Session Memory

| Storage Medium | Key / State Variable | Purpose & Scope |
| :--- | :--- | :--- |
| `localStorage` | `visigesture_auth_token` | Stores signed JWT across page reloads until logout or expiry (`86400000` ms default). |
| `localStorage` | `visigesture_theme` | Persists `'dark'` (default) or `'light'` UI theme preference. |
| `localStorage` | `visigesture_auto_speak` | Persists boolean string (`'true'`/`'false'`) for auto-TTS in Live Translation. |
| React Memory (`DashboardPage`) | `recentDetections`, `practicedPoses`, `demoXp`, `quizBestScore` | Ephemeral active-session learning state only; lost on reload or sign-out (`recentDetections` capped at `30` entries). |

### 5.3 Privacy & Data Minimization Boundaries
No webcam pixel data, image blobs, MediaPipe landmark coordinates, lip ratios, or practice histories are persisted in `app_users` or sent across `/api/*` endpoints.

---

## 6. AI and Computer Vision Pipeline Specification

### 6.1 Deep Learning Landmark Estimation
VisiGesture loads two Google MediaPipe solutions lazily in the browser only when camera capture begins:
1. **MediaPipe Hands (`@mediapipe/hands@0.4.1675469240`):**
   - Options: `maxNumHands: 1`, `modelComplexity: 1`, `minDetectionConfidence: 0.65`, `minTrackingConfidence: 0.6`.
   - Output: `21` normalized hand landmarks (`0`: wrist; `1..4`: thumb; `5..8`: index; `9..12`: middle; `13..16`: ring; `17..20`: pinky).
2. **MediaPipe Face Mesh (`@mediapipe/face_mesh@0.4.1633559619`):**
   - Options: `maxNumFaces: 1`, `refineLandmarks: true`, `minDetectionConfidence: 0.6`, `minTrackingConfidence: 0.6`.
   - Output: `468+` normalized facial landmarks (`OUTER_LIP_RING`, `INNER_LIP_RING`, landmarks `13`, `14`, `61`, `291`, `10`, `152`).

### 6.2 Geometric Feature Extraction & Rule-Based Classifier (`gestureClassifier.js`)
For each frame with `21` landmarks, `classifyStaticHandPose(landmarks)` performs:
1. **Scale Normalization:** Computes `palmSize = dist2D(WRIST[0], MIDDLE_MCP[9])`; returns `Unknown` if `palmSize < 0.02`.
2. **Finger Joint State (`getFingerState`):** For index, middle, ring, and pinky:
   - `extended`: `wristToTip > wristToPip * 1.18 && pipAngle > 145° && dipAngle > 145°`
   - `curled`: `wristToTip < wristToPip * 1.05 || (pipAngle < 120° && wristToTip < 1.35)`
   - `curved`: `!extended && !curled`
3. **Thumb State (`getThumbState`):** Computes `ipAngle` and palm-normalized distances `tipToIndexMcp`, `tipToMiddleMcp`, `tipToPinkyMcp` to classify `extendedOut`, `tuckedAcrossPalm`, and `uprightBesideFist`.
4. **Priority Rule Evaluation (`14` Classes + `Unknown`):**
   Rules are evaluated in deterministic priority order:
   1. `I LOVE YOU` (`0.87`) — thumb `extendedOut`, index & pinky extended, middle & ring curled
   2. `HELLO` (`0.85`) — all 4 fingers extended + thumb `extendedOut` + fingers spread (`indexToMiddleSpread > 0.24` or thumb away)
   3. `B` (`0.84`) — all 4 fingers extended + thumb `tuckedAcrossPalm` + `indexToMiddleSpread < 0.42`
   4. `W` (`0.84`) — index, middle, ring extended + pinky curled
   5. `V` (`0.85`) — index & middle extended + ring & pinky curled + spread `> 0.23`
   6. `L` (`0.85`) — index extended + middle, ring, pinky curled + thumb `extendedOut` + thumb-to-index tip `> 0.65`
   7. `Y` (`0.84`) — thumb `extendedOut` + pinky extended + index, middle, ring curled
   8. `F` (`0.82`) — middle, ring, pinky extended + `thumbToIndexTip < 0.38`
   9. `D` (`0.82`) — index extended + middle, ring, pinky non-extended + `thumbToMiddleTip < 0.52`
   10. `I` (`0.83`) — pinky extended + index, middle, ring curled + `!thumb.extendedOut`
   11. `S` (`0.79`) or `A` (`0.80`) — all 4 fingers curled; `tuckedAcrossPalm -> S`, `uprightBesideFist -> A`
   12. `O` (`0.78`) or `C` (`0.76`) — no extended fingers and `>= 2` curved; `thumbToIndexTip < 0.42 && thumbToMiddleTip < 0.48 -> O`, `0.45 <= thumbToIndexTip <= 1.35 -> C`
   13. Fallback -> `Unknown` (`heuristicScore: 0`, `isKnown: false`)

### 6.3 Temporal Stabilization & Queue Pipeline

```mermaid
flowchart TD
    F["Webcam Frame (640x480 ideal)"] --> MP["MediaPipe Hands\n(21 3D/2D Landmarks)"]
    MP -- "No hand" --> NH["Show 'No hand detected'\nReset stability count"]
    MP -- "21 landmarks" --> CL["classifyStaticHandPose()"]
    CL -- "isKnown = false" --> UNK["Show 'Unknown pose'\nReset stability count"]
    CL -- "Known sign S" --> CMP{"S == candidate?"}
    CMP -- "No" --> NEW["candidate = S, count = 1"]
    CMP -- "Yes" --> INC["count += 1"]
    INC --> THR{"count >= 6 frames?"}
    THR -- "No" --> WAIT["Hold live preview only"]
    THR -- "Yes" --> COOL{"S != lastQueuedSign OR\nelapsed >= 1800ms?"}
    COOL -- "No" --> SKIP["Suppress duplicate enqueue"]
    COOL -- "Yes" --> ADD["Append S to Text Queue\nLog to Recent Detections (max 30)\nAuto-Speak if enabled"]
```

### 6.4 Lip Contour Viseme Heuristic
Using Face Mesh landmarks normalized by `faceHeight = dist(forehead[10], chin[152])`:
- `mouthOpen = dist(upperInner[13], lowerInner[14]) / faceHeight`
- `mouthWidth = dist(leftCorner[61], rightCorner[291]) / faceHeight`
- Viseme hints: `mouthOpen > 0.14` -> *Wide Open Vowel (AA/AH)*; `mouthOpen > 0.06 && ratio > 0.25` -> *Rounded / Mid Open (O/OH)*; `mouthWidth > 0.36 && mouthOpen <= 0.08` -> *Spread / Smile (EE/I)*; otherwise -> *Closed / Rest (M/B/P)*.

---

## 7. Non-Functional Requirements

### 7.1 Security
- **Password Storage:** Passwords are never stored or logged in plaintext; `BCryptPasswordEncoder` hashes every credential prior to persistence.
- **Stateless JWT Auth:** `SessionCreationPolicy.STATELESS` with `HS256` signature verification (`JwtService` enforces key byte length `>= 32`). Production deployments must override `JWT_SECRET` instead of relying on the documented local development fallback in `application.properties`.
- **Origin Protection:** Explicit CORS allowlist (`app.cors.allowed-origins`) restricting methods to `GET, POST, PUT, DELETE, OPTIONS` and headers to `Authorization, Content-Type`.

### 7.2 Privacy & Ethical AI Transparency
- Zero camera images or biometric vectors leave the client browser.
- Every UI view handling inference, lip contours, simulated concepts, badges, or progress explicitly discloses heuristic nature, local-only persistence, and clinical/emergency non-suitability.
- No fabricated recognition accuracy percentages, latency claims, or user counts appear anywhere in UI or documentation.

### 7.3 Accessibility & Usability
- Persistent Dark/Light theme support with semantic CSS variables, high-contrast status badges (`teal`, `indigo`, `amber`, `red`), keyboard-focusable navigation controls, and explicit `aria-*` / `role="alert"` semantics.
- Audible queue readback via Web Speech Synthesis for listeners unfamiliar with sign language.

### 7.4 Reliability & Diagnostics
- Health probe at `GET /hello` reports service readiness and volatile H2 status.
- Camera lifecycle management reliably stops media tracks on mode switches and page unmount to prevent lingering webcam hardware locks.

### 7.5 Maintainability
- Clear physical separation across `frontend/web`, `backend/api`, and `mobile`, with decoupled domain utilities (`gestureClassifier.js`, `signCatalog.js`, `mediapipeLoader.js`, `speech.js`, `api.js`).

---

## 8. Verification, Testing, and Traceability

### 8.1 Verified Test & Build Evidence (Codebase `0.1.0`)

| Layer | Command / Check | Verified Result |
| :--- | :--- | :--- |
| **Backend API** | `.\mvnw.cmd test` (`AuthControllerTest.java` + context load) | **6 tests run, 0 failures, 0 errors, 0 skipped** (`BUILD SUCCESS`) — verifies `/hello`, duplicate email/mobile `409`, password mismatch `400`, login by email or mobile, and protected `/auth/me` `200`/`401`. |
| **Web Unit & UI Tests** | `npm test` (Vitest + jsdom + React Testing Library) | **2 test files, 12 tests passed** — `9` unit tests covering static poses (`A, B, C, D, F, I, L, O, S, V, W, Y, HELLO, I LOVE YOU`), `Unknown` fallback, malformed input, and `formatQueueDemo`; `3` tests covering routing redirects, signup password-mismatch validation, and login submission. |
| **Web Static Analysis & Build** | `npm run lint` & `npm run build` | ESLint exited `0` (`0` errors, `0` warnings); Vite production bundle built cleanly (`dist/`). |
| **Web ↔ API Live Smoke Test** | Live Spring Boot (`:8080`) + Vite proxy (`:5173`) | Verified `GET /api/hello`, `POST /api/auth/register`, `POST /api/auth/login` (mobile identifier), and `GET /api/auth/me` returning expected JSON (`exit 0`). |
| **Mobile Companion** | `npx expo config --type public` & `npx expo export --platform android` | Expo config valid; Android Metro production bundle exported cleanly (`850 modules`). |

### 8.2 Requirement-to-Component Traceability Matrix

| Requirement Group | Primary Source Files |
| :--- | :--- |
| `FR-WEB-*` (Landing & Routing) | `src/App.jsx`, `src/pages/LandingPage.jsx`, `src/components/ProtectedRoute.jsx` |
| `FR-AUTH-*` (Identity & JWT) | `AuthController.java`, `AuthService.java`, `JwtService.java`, `JwtAuthenticationFilter.java`, `SecurityConfig.java`, `AppUser.java`, `src/api.js`, `src/context/AuthContext.jsx`, `LoginPage.jsx`, `SignupPage.jsx` |
| `FR-DASH-*` & `FR-PROG/PROF/SET/SIM-*` | `DashboardPage.jsx`, `OverviewSection.jsx`, `ProgressSection.jsx`, `ProfileSection.jsx`, `SettingsSection.jsx`, `ExperimentalDemosSection.jsx`, `ThemeContext.jsx` |
| `FR-CV-*` (Vision, Classifier, TTS) | `LiveTranslationSection.jsx`, `mediapipeLoader.js`, `gestureClassifier.js`, `speech.js` |
| `FR-REF-*` & `FR-TUT-*` | `SignReferenceSection.jsx`, `TutoringHubSection.jsx`, `signCatalog.js` |
| `FR-MOB-*` (Mobile Companion) | `mobile/App.js`, `HomeScreen.js`, `LearnScreen.js`, `ReferenceScreen.js`, `ProfileScreen.js`, `mobile/src/data/signs.js` |

---

## 9. Known Limitations and Future Capstone Iterations

This table separates what exists in **`v0.1.0`** from potential future iterations to be updated in `v2.0+` of this SRS as the codebase evolves:

| Area | Current State (`v0.1.0`) | Planned / Candidate Future Iteration (`v2.0+`) |
| :--- | :--- | :--- |
| **AI Gesture Model** | Pre-trained MediaPipe Deep Learning 21-keypoint detector + deterministic geometric threshold rules (`14` static single-hand poses). | Custom-trained Deep Learning classifier (e.g., Landmark MLP / CNN for all 26 static postures + **LSTM / Temporal Transformer** over landmark sequences for dynamic signs like `J`, `Z`, `THANK YOU`, `PLEASE`, `GOODBYE`, and two-handed signs like `HELP`). |
| **Speech & NLP** | `formatQueueDemo` concatenates letters/words; Web Speech TTS reads output aloud. | Grammar-aware ASL gloss-to-English seq2seq/LLM post-processing plus live Speech-to-Text (`Web SpeechRecognition`) to support two-way dialogue. |
| **Lip Tracking** | Geometric lip contour aspect ratios + 4 coarse viseme hints. | Audio-visual fusion or trained lip-reading neural network (clearly benchmarked with real validation metrics). |
| **Database & Progress Sync** | In-memory H2 (`app_users` resets on backend restart); XP/badges/history live in browser memory only. | Persistent PostgreSQL/MySQL schema with `user_progress`, `detection_history`, and profile update/password reset endpoints (`PUT /users/me`). |
| **Mobile Capabilities** | Offline React Native + Expo educational reference (`ASL` & `ISL` text guides, guest mode). | Authenticated mobile sync with backend API + on-device VisionCamera / TensorFlow Lite / MediaPipe landmark inference for live mobile pose detection. |
| **Hardware / Integrations** | Simulated UI previews (`Face + Sign Concept`, `Smart Glasses HUD Mockup`). | Real wearable Bluetooth/WebRTC captions or validated multi-modal accessibility integrations if hardware is acquired. |
