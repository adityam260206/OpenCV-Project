# VisiGesture v0.2.0: Implemented Roadmap

Everything below is implemented in code and covered by automated tests unless noted.

## Backend (Spring Boot 3.4.5, Java 21)
| Feature | Endpoint / detail |
| --- | --- |
| Persistent database | Default: file-based H2 (`./data`, survives restarts). PostgreSQL: `SPRING_PROFILES_ACTIVE=postgres` + `docker compose up -d postgres` |
| Profile update | `PUT /users/me` (duplicate email/mobile → 409) |
| Change password | `POST /users/me/password` (requires current password) |
| Password reset | `POST /auth/password-reset/request` → 8-digit one-time code (SHA-256 hashed, 15 min, single use); `POST /auth/password-reset/confirm`. No e-mail/SMS service exists, so in dev the code is returned in the response (`PASSWORD_RESET_EXPOSE_CODE=false` disables this) |
| Synced progress | `GET /progress`, `POST /progress/practice` (server awards 25 XP once per sign), `POST /progress/quiz` (keeps best) |
| Detection history | `GET/POST/DELETE /progress/detections` (labels + scores only, never images/landmarks) |
| Gloss → English | `POST /translate/gloss` with optional conversation `context`. Uses Claude (`claude-opus-5-5`, official Java SDK, server-side refusal fallback) when `ANTHROPIC_API_KEY` is set; otherwise a deterministic rule formatter. `GET /translate/status` |

Tests: 14 (JUnit/MockMvc), all passing.

## Web (React 19 + Vite 6)
- **Recognition:** 22 static signs (added G, H, K, P, Q, R, U, X via orientation/crossing geometry), **J and Z** via a 1.5 s fingertip-trajectory motion tracker, **two-handed HELP** (MediaPipe Hands now tracks 2 hands).
- **Model Lab (trainable AI):** record your own landmark samples and train in-browser with TensorFlow.js: a **landmark MLP** for static signs (e.g. E, M, N, T) and an **LSTM** over 30-frame sequences for motion signs. Held-out accuracy is reported on the user's own recordings only. Data and models stay in IndexedDB; export/import as JSON. Live Translation and Tutoring can switch to "My trained model".
- **Two-way conversation:** signed queue → English sentence (LLM or rules) → speech; hearing person's reply → **speech-to-text** captions; recent turns sent as context.
- Forgot-password page, editable profile + change password, progress/history synced to the account.

Tests: 31 (Vitest + React Testing Library), ESLint clean, production build OK.

## Mobile (Expo SDK 52)
- Profile tab signs in to the same backend account (token in `expo-secure-store`) and shows synced XP, verified signs, quiz best and recent detections. Android export verified.

## Still future work (not implemented)
- Trained **lip-reading** model / audio-visual fusion (needs a labelled video dataset).
- **Wearable / smart-glasses** integration (needs hardware).
- **On-device mobile camera inference** (needs a native dev build, not Expo Go).
- Built-in rules for E, M, N, T (thumb-under-finger shapes are ambiguous in 2D; use the Model Lab).
- Real-world validation across signers, lighting and cameras: no cross-user accuracy has been measured.
