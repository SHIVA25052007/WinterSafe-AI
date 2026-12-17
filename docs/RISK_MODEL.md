# Risk model and thresholds

## Purpose and boundary

WinterSafe's risk engine is a **deterministic, transparent rule system**, not a trained or generative AI model. The API publishes `uses_ai_model: false`, `method: transparent-rule-based`, engine version `1.0.0`, and threshold version `2026.12`. The project name does not imply use of an AI model.

The assessment is informational decision support based on a weather forecast subset. It is not a forecast provider, official warning, flood model, road condition report, or substitute for professional advice. Thresholds were authored for this project and are not official meteorological criteria. Forecast uncertainty, local exposure, terrain, drainage, infrastructure and individual health are not fully represented. Follow official local alerts and emergency instructions.

## Assessed hazards

The engine checks eight hazard categories. The endpoint `GET /api/thresholds` and in-app documentation expose the versioned threshold guide, assessment windows, notes and disclaimer.

| Hazard | Signal (high level) |
|---|---|
| Temperature swing | Largest 24-hour temperature change and forecast freeze/thaw with precipitation |
| Extreme cold | Lowest forecast apparent (feels-like) temperature; air-temperature fallback when needed |
| Extreme heat | Highest forecast apparent temperature; air-temperature fallback when needed |
| Heavy rain | Maximum hourly and rolling 24-hour precipitation |
| Wind | Sustained wind and gusts |
| Thunderstorm | Forecast WMO thunderstorm codes with supporting wind/rain/CAPE context |
| Snow and ice | Hourly and rolling snowfall plus freezing-precipitation codes |
| Runoff/flood indicator | Approximate rainfall and snowmelt runoff index, only when enough valid hourly data exists |

Threshold values and windows are centralized in `risk_engine/thresholds.py`; rule calculations and evidence generation are in `risk_engine/engine.py`. Responses include overall level and primary hazard, per-hazard status/score/evidence, recommendations, a checklist, emergency guidance and metadata. An unassessed hazard is not evidence that the hazard is absent.

Risk tiers are `low`, `moderate`, `high`, and `severe`. The overall result is composed from assessed hazard outputs. A numeric score is a rule-engine signal, not a probability that harm will occur.

## Input and missing-data behavior

The API validates incoming forecast structure and numeric values. Missing or invalid fields are not silently treated as real measurements. Individual hazards can be unassessed where their inputs are insufficient; runoff has an explicit minimum valid-hour requirement. If no useful hazard assessment can be made, the engine returns a validation/insufficient-data error rather than inventing a reassuring result. Clients should distinguish a low assessment from unavailable data.

The frontend passes only the forecast subset required by the engine. It displays weather and risk request status separately and supports risk retry. Assistant replies that depend on risk data are caveated or omit risk claims when the risk service is unavailable.

## How to audit

- Inspect thresholds: `GET /api/thresholds` or `risk_engine/thresholds.py`.
- Inspect computations/evidence: `risk_engine/engine.py`.
- Inspect payload validation: `risk_engine/validation.py`.
- Inspect test fixtures and boundary tests: `tests/unit/`.
- Check health metadata: `GET /api/health`.

Changes to thresholds should update relevant tests and the threshold version. User-facing threshold text should agree with the corresponding calculation and required-data window.
