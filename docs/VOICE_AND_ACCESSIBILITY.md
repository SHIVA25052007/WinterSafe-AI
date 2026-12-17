# Nivara: voice, language and accessibility

## Interaction

Nivara is the animated companion docked at the left edge of the dashboard. Activating it opens a centered assistant dialog. The dialog keeps user transcripts and assistant answers visible and always offers a typed composer. Microphone use requires an explicit user action followed by a consent prompt; the permission stream used to ask the browser is stopped immediately.

The assistant is implemented in `frontend/src/assistant/`. Its authored SVG/CSS mascot and interface do not depend on generated imagery or a model service. Dialog behavior includes keyboard/focus handling, close/minimize controls, status feedback and text fallback.

## Language behavior

Thirteen languages have authored interface labels, question phrases and response templates: English, Hindi, Kannada, Telugu, Tamil, French, Spanish, German, Portuguese, Arabic, Japanese, Korean and Simplified Chinese. Arabic is configured right-to-left. The picker also offers Auto.

Auto is deliberately modest: if the browser UI language maps to one of the authored language codes, that language is selected; otherwise English is used. Question detection uses deterministic script and keyword heuristics, not a general language-identification model. Phrase matching and city extraction can fail for mixed-language, ambiguous, misspelled or unanticipated questions. Treat responses as templated answers, not open-ended conversation or translation quality guarantees.

## Browser speech capabilities

Speech recognition and speech synthesis are separate, optional browser-native capabilities and vary by browser, operating system, locale, voice installation, network and permissions. Web Speech recognition may use a browser-vendor network service; WinterSafe does not claim that recognition is offline or fully local. The app does not store raw microphone audio. The browser handles recognition transport and retention under its own policies.

A supported, permitted recognition flow can show listening/interim/final transcript states. When unsupported, denied, unavailable or errored, the app provides an explanation and retains typed input. Synthesis uses matching voices exposed by the browser/operating system; if no matching voice exists, the answer remains text. Pronunciation and audible playback cannot be guaranteed by the application.

Microphone permission may require HTTPS or a browser-recognized secure context; `localhost` is supported by current browsers. Permission can also be denied by browser settings, OS privacy settings, missing hardware or policy. Permission UI differs across browsers.

## Reduced motion and keyboard use

The interface honors `prefers-reduced-motion`: motion components shorten/disable transitions and decorative snow is hidden. Controls are native buttons/inputs with accessible names, dialog semantics and focus management. The language picker supports keyboard interaction. Text transcripts/answers and visible status labels provide alternatives to sound and animation.

## QA evidence caveat

`frontend/scripts/qa-browser.mjs` is a test/evidence helper that stubs microphone permission, recognition callbacks and synthesis callbacks. It is not shipped with the application and does not record audio. The committed screenshots and silent demo prove rendered interface states only. They are not empirical evidence of recognition accuracy, microphone hardware behavior or audible output. See `demo/README.md` for the capture notes.
