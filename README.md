# WinterSafe AI

**WinterSafe AI** is a local-first weather and safety dashboard with a transparent rule-based risk engine and **Nivara**, an animated, multilingual weather companion. It combines current conditions and forecasts with eight explainable hazard assessments, practical preparation advice, and consent-based voice controls.

> **Safety and AI note:** despite the project name, the risk engine and Nivara do not call an AI/ML model. The risk API reports `uses_ai_model: false`. Risk levels are informational, project-authored guidance—not official alerts. Always follow local weather services and emergency authorities.

## Run locally (no cloud account or API keys)

Requirements: Python 3.14 (or the version supported by the checked-in SAM template), AWS SAM CLI, Docker, Node.js 22+, and npm. The API and frontend run locally; weather, air-quality and geocoding data are fetched from free public Open-Meteo endpoints in the browser.

From the repository root, start the local SAM API:

```bash
sam build
sam local start-api --host 0.0.0.0 --port 3000
```

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api/*` to the local SAM API on port 3000. You can check the service with `curl http://localhost:3000/api/health`; the original sample remains available at `http://localhost:3000/hello`.

For WSL, run Docker/SAM in the same environment as this repository. Open the Vite URL from the Windows browser; microphone permission and speech support depend on the browser and its secure-context rules. `localhost` is considered a secure context in current browsers. No AWS deployment is needed or performed by these instructions.

### Common commands

```bash
# Frontend checks
cd frontend
npm test
npm run build

# Backend unit tests (from repository root; activate your Python environment as needed)
python -m pip install -r tests/requirements.txt
python -m pytest tests/unit -q

# Optional repeatable browser evidence; local SAM and Vite servers must be running
cd frontend
npm run screenshots
npm run demo:video
```

The capture commands use Playwright Chromium and save outputs under `demo/`. On first use, install the browser with `npx playwright install chromium` from `frontend/`. Their browser harness stubs microphone permission, speech-recognition events and synthesis events to make visual states reproducible; it does not capture speech audio or verify that a person can hear it. The weather/risk UI calls remain connected to configured local/public data sources. `FFMPEG_PATH` may be set to an ffmpeg executable to create the MP4 alongside the WebM.

The deployed-stack integration tests under `tests/integration` are intentionally not run: they require a deployed AWS stack. Do not run `sam deploy` for the local-only project without explicit authorization.

## What’s included

- **Live dashboard:** current conditions, hourly/daily forecast, air quality, saved/current location, and responsive charts.
- **Risk engine:** deterministic assessment of temperature swings, extreme cold/heat, heavy rain, wind, thunderstorms, snow/ice, and runoff/flood indicators. Responses include scores, evidence, recommendations, checklist and emergency guidance.
- **Nivara:** authored animated SVG mascot, docked and expanded layouts, typed questions, consent-first microphone flow, visible transcripts and replies, and an accessible language picker.
- **13 authored languages plus Auto:** English, Hindi, Kannada, Telugu, Tamil, French, Spanish, German, Portuguese, Arabic, Japanese, Korean and Simplified Chinese. Arabic uses right-to-left layout.
- **Transparency and accessibility:** published thresholds, data attribution, keyboard/focus handling, error/retry feedback, reduced-motion support, and text fallback when speech is unavailable.
- **Preserved SAM starter:** the original `hello_world` Lambda and `/hello` route remain in the template with the original unit tests.

## Assistant behavior and limitations

Nivara uses authored phrase templates and deterministic keyword/intent matching—not a generative model. The “Auto” choice uses the browser language when it is one of the authored languages; otherwise English. Question language may also be inferred using script/keyword heuristics. Neither behavior is general-purpose language identification, and it can misclassify mixed-language, uncommon or ambiguous input. Answers are composed from the selected forecast and risk response; Nivara does not independently verify forecasts or offer official emergency advice.

Speech is browser-native and optional:

- Speech recognition is available only in browsers that expose the Web Speech recognition API; support and service behavior vary by browser, operating system, locale, network and permissions. Some implementations send recognition audio to a browser-vendor service. The app does not promise local/offline recognition.
- Microphone access is requested only after the user chooses the microphone and accepts the consent prompt. Permission denial, missing devices or unsupported browsers leave text entry available. The temporary permission stream is stopped immediately; speech recognition is controlled by the browser API.
- Speech synthesis is selected from the voices installed by the browser/operating system. A matching voice may not exist for every language; when there is no suitable voice, the response remains visible as text. The app cannot guarantee pronunciation, voice quality or audible output.
- Demo screenshots/video are UI evidence. Capture scripts stub speech behavior and are silent; a visible “listening” or “speaking” state is not proof of actual recognition or audible speech.

## Data, privacy and cost

The dashboard makes direct browser requests to Open-Meteo forecast, air-quality and geocoding services, and BigDataCloud reverse geocoding. Those services receive the relevant location/request data under their own terms. No API key is configured. The local SAM risk engine is stateless and uses only the submitted forecast subset; it does not persist requests. Browser local storage is used for user preferences/saved location. Browser speech APIs are subject to the browser provider's own processing and privacy behavior.

This setup intentionally avoids paid APIs, hosting, subscriptions and cloud deployment. Public service availability, rate limits and data terms can change; “free” is not a guarantee of uptime. See [Data and privacy](docs/DATA_AND_PRIVACY.md) for details.

## Project docs and demo evidence

- [Architecture and local API](docs/ARCHITECTURE.md)
- [Risk model, thresholds and limitations](docs/RISK_MODEL.md)
- [Voice, language and accessibility](docs/VOICE_AND_ACCESSIBILITY.md)
- [Data and privacy](docs/DATA_AND_PRIVACY.md)
- [Final project report](FINAL_PROJECT_REPORT.md)
- [Screenshots and QA notes](demo/README.md)

## Repository map

```text
hello_world/        Preserved original sample Lambda
risk_engine/        Rule-based risk engine and SAM API handler
tests/              Backend unit tests (integration requires deployed AWS)
frontend/           React + TypeScript + Vite dashboard and Nivara
frontend/tests/     Frontend unit/component tests
frontend/scripts/   Repeatable screenshot/video capture harness
demo/               Committed UI evidence and capture notes
docs/               Architecture, risk, privacy and voice documentation
template.yaml       Local SAM API routes and Lambda functions
```
