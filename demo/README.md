# Demo evidence

## Video

[Open the silent UI walkthrough](wintersafe-ai-demo.mp4). It demonstrates the dashboard, Nivara dialog, consent/listening interface, a typed London forecast question, speech-state UI, language selection and Arabic RTL. The MP4 has no audio track. It is a UI recording, not an audio or recognition-accuracy demo.

## Screenshots

| State | Evidence |
|---|---|
| Dashboard and docked Nivara | [01-home-docked.png](screenshots/01-home-docked.png) |
| Expanded assistant | [02-assistant-expanded.png](screenshots/02-assistant-expanded.png) |
| Microphone consent | [03-microphone-consent.png](screenshots/03-microphone-consent.png) |
| Listening | [04-assistant-listening.png](screenshots/04-assistant-listening.png) |
| Answer / speaking UI | [05-assistant-speaking.png](screenshots/05-assistant-speaking.png) |
| Language selector | [06-language-selection.png](screenshots/06-language-selection.png) |
| Arabic right-to-left | [07-arabic-rtl.png](screenshots/07-arabic-rtl.png) |
| Mobile assistant | [08-mobile-expanded.png](screenshots/08-mobile-expanded.png) |
| Risk service error/retry state | [09-risk-error.png](screenshots/09-risk-error.png) |

## Capture and interpretation notes

Evidence was captured from the running local WinterSafe app in Chromium. Visual QA uses controlled browser shims for microphone permission and SpeechRecognition so consent and listening UI can be shown deterministically. The initial local Chrome exploration reached the native SpeechSynthesis `speaking` state with installed Windows voices; actual audible output was not independently verified. The repeatable repository scripts also stub synthesis events. None of the evidence establishes actual speech recognition, acoustic output, supported behavior in other browsers, or localization quality.

Weather cards and the London reply use the running frontend and configured public forecast services; risk analysis is served by the local SAM API. The risk-error screenshot intentionally injects one failed risk request to show the error affordance; the capture script then verifies a successful retry. Mobile QA uses a 390px viewport and reduced-motion preference.

## Reproduce

Start local SAM (`:3000`) and Vite (`:5173`) as described in the root [README](../README.md), then from `frontend/` run:

```bash
npm ci
npx playwright install chromium
npm run screenshots
npm run demo:video
```

The scripts write screenshots and QA summary to this directory. The video command writes WebM and tries to convert an MP4 if `ffmpeg` is installed or `FFMPEG_PATH` is set. The test harness is `frontend/scripts/qa-browser.mjs`; it is not application runtime code. Review `qa-report.json` for the latest automated capture summary.
