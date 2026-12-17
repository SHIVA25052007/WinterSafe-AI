# ❄️ WinterSafe AI

**A local-first weather and winter-safety dashboard with Nivara, an animated multilingual assistant.** WinterSafe combines public forecasts with a transparent rule-based risk assessment to help people understand changing conditions and prepare. It is an informational project—not an official alert service.

> **Important:** Despite the project name, WinterSafe does **not** use a generative or machine-learning model. The API explicitly reports `uses_ai_model: false`. Risk levels are project-authored heuristics, not probabilities or official warnings. Follow local authorities and official weather services.

[🎬 **Watch the 25-second demo video**](demo/wintersafe-ai-demo.mp4) · [Architecture](docs/ARCHITECTURE.md) · [Risk model](docs/RISK_MODEL.md) · [Privacy](docs/DATA_AND_PRIVACY.md)

## At a glance

- 🌦️ Current conditions, hourly and daily forecasts, air-quality context and location search.
- ⚠️ Eight explainable hazard assessments with evidence, recommendations, preparation checklist and emergency guidance.
- 🧣 Nivara: an original animated mascot, docked on the dashboard and expandable into an assistant.
- 🌍 Thirteen authored interface/response languages plus Auto, including Arabic right-to-left layout.
- 🎙️ Optional browser-native speech recognition and speech synthesis, with explicit microphone consent and typed fallback.
- ♿ Keyboard-aware controls, visible transcripts and replies, responsive layout, and reduced-motion support.
- 🏠 Local SAM backend; no deployment, API key, paid service or account required for the local workflow.

## Screenshots

These genuine Chromium captures show the running WinterSafe interface. See [all demo evidence and capture notes](demo/README.md).

### Dashboard, forecast and risk

![WinterSafe weather dashboard, forecast, risk assessment and docked Nivara](docs/screenshots/dashboard-weather-and-risk-docked-nivara.png)

### Nivara assistant

![Nivara expanded assistant](docs/screenshots/nivara-expanded-assistant.png)

| Listening UI | Speaking UI |
|---|---|
| ![Nivara listening state](docs/screenshots/nivara-listening-state.png) | ![Nivara speaking state](docs/screenshots/nivara-speaking-ui-state.png) |

> Listening and speaking images document **UI states only**. Capture shims simulate permission and speech callbacks. They do not prove physical-microphone recognition or audible speech. Actual speech support depends on browser, operating system, permissions, network, locale and installed voices.

### Languages and responsive layout

| Language selector | Arabic RTL | Mobile layout |
|---|---|---|
| ![Nivara language selection](docs/screenshots/language-selection.png) | ![Arabic right-to-left layout](docs/screenshots/arabic-right-to-left.png) | ![Mobile responsive Nivara assistant](docs/screenshots/mobile-responsive-assistant.png) |

## Demo video

[▶️ **Open the WinterSafe AI demo (MP4)**](demo/wintersafe-ai-demo.mp4)

The 25.44-second H.264 screen recording is silent (no audio stream). It demonstrates rendered app states only; it is not evidence of working speech recognition or audible synthesis. GitHub may show the video as a downloadable file rather than an inline player.

## Run locally

### Requirements

- Python 3.14 (or the runtime supported by the checked-in SAM template)
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)
- Docker, running locally for SAM Lambda emulation
- Node.js 22+ and npm
- Internet access for public weather, air-quality and geocoding data

No AWS account, cloud deployment, API key or paid service is required. SAM runs locally; do **not** run `sam deploy` for this project.

### 1. Start the local SAM API

From the repository root:

```bash
sam build
sam local start-api --host 0.0.0.0 --port 3000
```

The API is available at `http://localhost:3000`. Check `http://localhost:3000/api/health`; the original starter endpoint is still available at `http://localhost:3000/hello`.

### 2. Start the frontend

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api/*` to the local SAM service at port 3000. On WSL, run Docker and SAM in the same environment as the repository, then open the Vite localhost URL in your browser.

### Tests and repeatable visual QA

```bash
# Frontend tests and production typecheck/build
cd frontend
npm test
npm run build

# Backend unit tests (from repository root, in your Python environment)
python -m pip install -r tests/requirements.txt
python -m pytest tests/unit -q
```

Latest recorded results: **35 frontend tests passed**, **135 backend unit tests passed**, and the TypeScript/production build passed. Deployed-stack integration tests were not run because they require AWS deployment.

For deterministic screenshot/video recapture, start both local services, then from `frontend/` run `npx playwright install chromium`, `npm run screenshots` and/or `npm run demo:video`. The harness stubs microphone permission and speech events; it does not record audio. `FFMPEG_PATH` may be set to an ffmpeg executable for MP4 conversion. See [demo capture notes](demo/README.md).

## Nivara, language and speech

Nivara's mascot and UI are authored SVG/CSS. Assistant replies use deterministic intent/phrase matching and authored templates grounded in the currently loaded weather/risk data; there is no model-backed chat. The thirteen authored languages are English, Hindi, Kannada, Telugu, Tamil, French, Spanish, German, Portuguese, Arabic, Japanese, Korean and Simplified Chinese. Auto uses the browser language when supported, otherwise English; question-language recognition is heuristic, not general-purpose language identification or translation.

Speech is optional and browser-native. Recognition is available only where the browser exposes a compatible Web Speech API; some implementations may send audio to a browser-vendor service, so WinterSafe does not claim offline recognition. Microphone permission is requested only after the user initiates the flow and accepts consent. Speech synthesis depends on installed browser/OS voices and may not be available for every language. When speech is unsupported, denied or unavailable, users can continue with typed input and visible text responses. No captured microphone audio is persisted by WinterSafe.

## Risk engine

The Python engine evaluates eight forecast-derived categories: temperature swings, extreme cold, extreme heat, heavy rain, wind, thunderstorms, snow/ice, and a runoff/flood indicator. It validates inputs and returns tiered assessments with hazard-specific evidence, recommendations, a checklist and emergency guidance. Thresholds and assumptions are versioned and inspectable through `GET /api/thresholds` and [`risk_engine/thresholds.py`](risk_engine/thresholds.py).

This is a deterministic rules engine—not a trained forecasting model, flood model or official warning system. Its numeric scores are not probabilities. Forecast uncertainty and local terrain, drainage, infrastructure and individual circumstances are not fully represented. A missing/unassessed hazard must not be interpreted as “safe.” Read the [risk model documentation](docs/RISK_MODEL.md) and follow official local alerts.

## Architecture and technologies

```text
Browser: React + TypeScript + Vite
  ├─ Open-Meteo forecast / air-quality / geocoding + BigDataCloud reverse geocoding
  └─ Vite /api proxy → AWS SAM local API → Python deterministic risk engine
```

The frontend requests public weather data directly from the browser. SAM/Docker emulate Lambda locally; there is no database, account system, AWS deployment or model connection in this workflow. The original `hello_world` Lambda, `/hello` route and starter tests are preserved.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS, Three.js/React Three Fiber, Motion, Recharts, Python, AWS SAM CLI, pytest, Vitest and Playwright.

See [architecture and API details](docs/ARCHITECTURE.md).

## Privacy, cost and limitations

- Weather/geocoding providers receive the location or place query needed for requests; consult their current terms and privacy notices. Public endpoints may change availability, terms or rate limits.
- Location and microphone access are optional. Browser preferences/saved location may be held in local storage. The local risk function is stateless and does not persist requests.
- Browser speech processing is governed by browser/OS behavior and may use a vendor network service. Recognition and audible synthesis were **not independently verified** as part of the committed evidence.
- Risk guidance is informational and threshold-based, not official or professionally validated advice. Language and place detection are heuristic.
- Local workflow uses free public data and local tools; no paid AI, hosting or subscriptions are required. ₹0 project budget target; provider terms/availability are not guaranteed.

More: [data and privacy](docs/DATA_AND_PRIVACY.md), [voice and accessibility](docs/VOICE_AND_ACCESSIBILITY.md), and [final project report](FINAL_PROJECT_REPORT.md).

## Repository map

```text
hello_world/        Preserved original SAM sample
risk_engine/        Python validation, thresholds and risk assessment
frontend/           React/TypeScript dashboard, Nivara and tests
frontend/scripts/   Playwright UI evidence capture helpers
docs/screenshots/   Dashboard, assistant, language and mobile images
docs/               Architecture, risk, privacy and accessibility guides
demo/               Silent MP4 walkthrough, screenshots and QA notes
tests/              Backend unit tests; integration requires deployment
template.yaml       SAM API/Lambda resources
```
