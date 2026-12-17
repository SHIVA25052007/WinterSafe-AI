# Architecture and local API

## System overview

```text
Browser (React / TypeScript / Vite, :5173)
  ├─ Open-Meteo Forecast API ─────────────── current + hourly + daily weather
  ├─ Open-Meteo Air Quality API ──────────── air-quality context
  ├─ Open-Meteo Geocoding API ────────────── city search
  ├─ BigDataCloud reverse geocoding ──────── optional location label
  └─ Vite /api proxy → SAM local API (:3000)
       └─ Python RiskEngineFunction
            ├─ validates and normalizes request data
            ├─ evaluates deterministic hazard rules
            └─ returns evidence, guidance, metadata and disclaimer

Original HelloWorldFunction and GET /hello remain available in the SAM template.
```

The browser requests weather directly from the public services. Once a forecast loads, the frontend normalizes a bounded subset into the risk request and posts it to `/api/analyze-risk`; Vite proxies `/api` to `WINTERSAFE_API_TARGET` (default `http://127.0.0.1:3000`). The engine is stateless and has no database, account system, AWS SDK call, or model connection.

## Local endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health and engine metadata, including `uses_ai_model: false` |
| `GET` | `/api/thresholds` | Versioned hazard thresholds, assumptions and disclaimer |
| `POST` | `/api/analyze-risk` | Validate a weather payload and return risk assessment and guidance |
| `GET` | `/hello` | Preserved original sample endpoint |

SAM also registers `OPTIONS` handlers for the risk API routes. The frontend dev server and Vite preview proxy `/api` to the configured SAM target. To point at a different local API, set `WINTERSAFE_API_TARGET` when starting Vite.

## Local startup

Terminal 1, repository root:

```bash
sam build
sam local start-api --host 0.0.0.0 --port 3000
```

Terminal 2:

```bash
cd frontend
npm ci
npm run dev
```

Browse to <http://localhost:5173>. `sam local start-api` uses Docker to emulate Lambda; this does not deploy to AWS. The public data API requests require an internet connection.

## Data flow and failure behavior

1. The dashboard loads its default location and requests weather/air quality from Open-Meteo.
2. The user can choose a sample city, search for a place, or allow browser location access. Location permission is optional.
3. The frontend builds a validated engine payload from the forecast data and calls `/api/analyze-risk`.
4. The Python handler validates schema, finite numeric values and supported time-series lengths before evaluation. Responses use a consistent success/error envelope and include a request identifier.
5. Weather and risk loading/error states are separate. A failed risk request leaves available weather visible; retry reissues the risk assessment. Nivara omits claims that require unavailable risk data and can provide text-only weather fallback.

## Main code areas

- `frontend/src/App.tsx`: page composition and app state.
- `frontend/src/hooks/useWeatherData.ts`: weather/risk request lifecycle, separate statuses and retry.
- `frontend/src/lib/api.ts`, `weather.ts`: public data requests, API client and forecast normalization.
- `frontend/src/assistant/`: Nivara mascot, dialog, speech adapters, language data, deterministic intent matching and reply templates.
- `risk_engine/app.py`: API Gateway event routing, validation boundary and response envelopes.
- `risk_engine/validation.py`: request validation and normalized data access.
- `risk_engine/engine.py`: hazard evaluation and output composition.
- `risk_engine/thresholds.py`: versioned public metadata and threshold guide.
- `template.yaml`: Lambda/API resources; retains the original hello-world function.
