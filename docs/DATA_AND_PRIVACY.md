# Data, privacy and cost notes

## Data sources

The browser requests weather, air-quality and geocoding data from these public endpoints:

- Open-Meteo forecast: `api.open-meteo.com`
- Open-Meteo air quality: `air-quality-api.open-meteo.com`
- Open-Meteo geocoding: `geocoding-api.open-meteo.com`
- BigDataCloud reverse geocoding: `api.bigdatacloud.net`

Refer to the providers' current terms, privacy notices, attribution requirements and rate limits. Public availability and pricing terms may change. The project requires no API key and has no guarantee of uptime.

## What the app sends

- Forecast and air-quality requests include location coordinates and requested fields.
- City lookup sends the typed place-name query to Open-Meteo geocoding.
- Optional reverse-geocoding sends coordinates to BigDataCloud.
- Optional browser location uses the browser's location permission and returns coordinates to the page; the app can be used without location permission.
- The frontend sends the risk engine a normalized subset of forecast inputs to the local `/api/analyze-risk` endpoint. The engine is stateless and does not persist requests.
- Browser-native speech recognition is controlled by the browser. Some implementations may transmit recognition audio to a browser-vendor service; consult that vendor's policy. WinterSafe does not claim that speech recognition is local/offline and does not persist captured microphone audio.

Saved location and interface preferences may use browser local storage on the current device. No account, server-side profile or analytics service is included in this project.

## Local-only deployment and costs

SAM local emulation runs the Python functions using Docker on the developer's machine. Vite serves the frontend locally. These instructions do not create an AWS stack or call paid AI services. Public internet data services are still contacted from the browser. Do not deploy the template to AWS without separate explicit authorization and cost review.

## User choices

Location access and microphone access are optional. A user can select a listed city or type a place instead of sharing device location, and can use the assistant by text when speech is unavailable or undesired. Follow browser and operating-system privacy controls to revoke permissions.
