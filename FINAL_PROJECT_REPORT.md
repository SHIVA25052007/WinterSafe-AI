# WinterSafe AI — final project report

## Summary

WinterSafe AI is a local-first weather and safety dashboard paired with Nivara, an original animated multilingual assistant. It combines public forecast data with a small local SAM/Python rule engine and displays evidence, practical recommendations, preparation steps and limitations.

The project intentionally does **not** call an AI/ML model: `/api/health` and analysis metadata report `uses_ai_model: false`. “AI” describes the automated decision-support feature, not a model-backed conversation. Nivara is authored templates plus deterministic language/intent heuristics.

## Delivered

- Preserved the starter `hello_world` Lambda, `/hello` SAM route and original tests.
- Added local SAM endpoints for health, versioned thresholds and risk assessment.
- Implemented eight forecast-derived hazards with evidence, recommendations, checklist and emergency guidance.
- Added a responsive React/TypeScript dashboard using browser requests to free public Open-Meteo data services.
- Added Nivara with authored SVG/CSS animation, 13 authored languages plus Auto, Arabic RTL, text fallback, explicit mic consent, transcripts, visible replies and accessible/reduced-motion behavior.
- Added architecture, risk, voice/accessibility, privacy, setup and final-report documentation.
- Added repeatable Playwright screenshot/video scripts and committed visual evidence. Speech UI states in the capture harness are controlled; they are not claims of actual speech recognition or audible playback.

## Validation performed

The latest completed checks before this final documentation pass were:

| Check | Result |
|---|---|
| Backend unit tests | **PASS** — `pytest tests/unit -q`, 135 passed |
| Frontend unit/component tests | **PASS** — 35 tests across 4 files |
| Frontend TypeScript + production build | **PASS** — `npm run build` |
| Browser interaction QA | **PASS** — desktop overview/dialog, controlled consent/listening, typed London rain reply, 14 language options, Arabic RTL, mic-denial notice with text fallback, mobile at 390px without horizontal overflow, reduced-motion CSS, and risk error/retry recovery |
| Browser uncaught page errors in main QA run | **None observed** |
| SAM starter checks | See [`LOCAL_SETUP_REPORT.md`](LOCAL_SETUP_REPORT.md): prior local SAM validation/build/invoke/API and starter unit test were recorded as passing |

Browser QA used Windows Playwright/Chrome with the local frontend (`:5173`) and local SAM API (`:3000`). Recognition and microphone permission were stubbed in the deterministic UI exercise. Native synthesis reached the app's `speaking` state in local Chrome with installed Windows voices, but audible output was not independently confirmed. The repository video and repeatable capture scripts are silent and mock speech callbacks.

The backend integration tests were **not run**, because they require a deployed stack. No AWS deployment was performed. No GitHub repository was created and no push was attempted.

## Evidence

See [`demo/README.md`](demo/README.md), [`demo/screenshots/`](demo/screenshots/) and [`demo/wintersafe-ai-demo.mp4`](demo/wintersafe-ai-demo.mp4). The screenshots cover docked, expanded, consent, listening, speaking UI, language selection, Arabic RTL, mobile, and a risk-error/retry scenario. The risk error is intentionally injected by QA. The video contains no audio.

## Known limitations and unfinished verification

- Real microphone recognition was not empirically verified with speech input. Web Speech recognition support and processing differ across browsers and may rely on a browser-vendor network service.
- Actual audible synthesis was not independently confirmed. Voice availability/pronunciation are OS/browser dependent; text remains the fallback.
- Language and city detection are heuristic; the 13 authored languages are not a claim of general-purpose translation or speech accuracy.
- Risk thresholds are project-authored informational heuristics, not official warning criteria or a validated forecasting model. Local context and forecast uncertainty are incomplete.
- Weather/air-quality/geocoding availability, terms and rate limits depend on external providers.
- Official Winter Hacks 2026 competition rules were not verified in this work session.
- Cloud deployment, GitHub creation and push remain out of scope and require explicit authorization.

## Local-only status

The intended run path uses SAM local + Docker, Vite, browser-native speech APIs and public weather/geocoding services. No paid API or hosting is required by the local workflow. See [`README.md`](README.md) for setup and safety notes. The original sibling Flask starter was left untouched.
