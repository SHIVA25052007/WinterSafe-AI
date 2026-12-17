import { useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useModalBehavior } from '../hooks/useModalBehavior';
import { LANGUAGES } from '../assistant/languages';
import {
  AlertIcon,
  BookOpenIcon,
  CheckIcon,
  ExternalLinkIcon,
  MicIcon,
  ShieldIcon,
  SparklesIcon,
  VolumeIcon,
  XIcon,
} from './Icons';

interface DocsModalProps {
  open: boolean;
  onClose: () => void;
}

const HAZARD_TABLE = [
  ['Temperature swing', 'Sudden 24-hour temperature changes and freeze–thaw cycles that create black ice.'],
  ['Extreme cold', 'Low temperatures and wind chill that raise frostbite and hypothermia risk.'],
  ['Extreme heat', 'Unusual heat and humidex, included because WinterSafe checks all seasons.'],
  ['Heavy rain', 'Rainfall intensity and accumulation that cause poor visibility and flooding.'],
  ['Damaging wind', 'Sustained winds and gusts that bring down branches and make travel hazardous.'],
  ['Thunderstorm potential', 'Instability (CAPE), gusts and convective precipitation.'],
  ['Snow and ice', 'Snowfall totals and freezing precipitation affecting roads and footing.'],
  ['Runoff and flooding', 'Rain plus snowmelt and saturated ground that can flood low-lying areas.'],
];

/** Accessible “How it works” dialog: architecture, data, risk engine and Nivara's honest capabilities. */
export function DocsModal({ open, onClose }: DocsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion() ?? false;

  useModalBehavior({ open, onClose, containerRef: dialogRef, restoreFocus: true });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          data-testid="docs-modal-root"
        >
          <div className="absolute inset-0 bg-[#020817]/72 backdrop-blur-md" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="docs-title"
            tabIndex={-1}
            initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="glass-strong relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[1.75rem] outline-none"
            data-testid="docs-modal"
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[color:var(--border)] px-5 py-4 sm:px-7 sm:py-5">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sky-400/15 text-sky-300">
                  <BookOpenIcon size={20} />
                </span>
                <div>
                  <h2 id="docs-title" className="font-display text-xl font-semibold text-[color:var(--text)] sm:text-2xl">
                    How WinterSafe AI works
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">
                    Live data, deterministic risk scoring and a browser-voice companion — with no hidden models.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] text-muted transition hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--text)]"
                aria-label="Close documentation"
                data-testid="docs-close"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
              <section aria-labelledby="docs-architecture">
                <h3 id="docs-architecture" className="font-display text-lg font-semibold text-[color:var(--text)]">
                  Architecture at a glance
                </h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  {[
                    { step: '01', title: 'Live weather', body: 'Your browser calls Open-Meteo directly for forecasts, air quality and city search. Free, keyless, CORS-enabled.' },
                    { step: '02', title: 'Risk engine', body: 'The forecast is posted to /api/risk — an AWS Lambda handler (Python, zero third-party runtime deps) running locally under AWS SAM.' },
                    { step: '03', title: 'Nivara', body: 'A deterministic multilingual intent matcher reads your typed or recognised question, loads live data, and answers in your language.' },
                  ].map((item) => (
                    <div key={item.step} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] p-3.5">
                      <span className="font-mono text-[11px] font-bold text-sky-300">{item.step}</span>
                      <p className="mt-1 text-sm font-semibold text-[color:var(--text)]">{item.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{item.body}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section aria-labelledby="docs-engine">
                <h3 id="docs-engine" className="flex items-center gap-2 font-display text-lg font-semibold text-[color:var(--text)]">
                  <ShieldIcon size={18} className="text-sky-300" />
                  The risk engine — transparent, not “AI-powered”
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Eight hazards are scored from validated weather inputs against published thresholds. The API reports{' '}
                  <code className="rounded bg-[color:var(--bg)]/50 px-1.5 py-0.5 font-mono text-xs text-sky-200">uses_ai_model: false</code>, and
                  every number in the dashboard can be traced back to a measured input. If a hazard cannot be assessed with the available data,
                  the engine says so in <strong className="font-semibold text-[color:var(--text)]">Data gaps</strong> instead of guessing.
                </p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {HAZARD_TABLE.map(([title, body]) => (
                    <li key={title} className="flex items-start gap-2.5 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3.5 py-3">
                      <CheckIcon size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                      <span className="text-xs leading-relaxed text-muted">
                        <strong className="font-semibold text-[color:var(--text)]">{title}:</strong> {body}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-relaxed text-soft">
                  Overall risk combines the highest hazard tiers and includes priority actions, a preparation checklist and emergency guidance.
                  The full threshold guide comes live from <code className="font-mono">GET /api/thresholds</code> in the dashboard&apos;s Engine tab.
                </p>
              </section>

              <section aria-labelledby="docs-nivara">
                <h3 id="docs-nivara" className="flex items-center gap-2 font-display text-lg font-semibold text-[color:var(--text)]">
                  <SparklesIcon size={18} className="text-sky-300" />
                  Nivara — what is real, and what depends on your browser
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Nivara is an original animated snow-sprite mascot plus a deterministic, authored intent matcher. She is <strong className="font-semibold text-[color:var(--text)]">not</strong>{' '}
                  a large language model: she recognises weather / rain / umbrella / snow / travel / safety / explanation / temperature questions,
                  identifies a city from a built-in gazetteer or Open-Meteo geocoding, and composes the reply from real live data using hand-written
                  templates in {LANGUAGES.length} languages. Anything she cannot map to an intent gets an honest clarification question.
                </p>

                <div className="mt-3 overflow-hidden rounded-2xl border border-[color:var(--border)]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[color:var(--surface-soft)] text-soft">
                      <tr>
                        <th scope="col" className="px-3.5 py-2.5 font-semibold">Feature</th>
                        <th scope="col" className="px-3.5 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[color:var(--border)] text-muted">
                      <tr>
                        <td className="px-3.5 py-2.5 font-semibold text-[color:var(--text)]">
                          <span className="inline-flex items-center gap-1.5"><SparklesIcon size={13} className="text-sky-300" /> Typed questions &amp; answers</span>
                        </td>
                        <td className="px-3.5 py-2.5">Works in every modern browser. Real live weather + rule-engine replies in 13 authored languages.</td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-semibold text-[color:var(--text)]">
                          <span className="inline-flex items-center gap-1.5"><MicIcon size={13} className="text-sky-300" /> Voice input</span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          Uses the browser&apos;s Web Speech API speech recognition. Available in Chromium-based browsers and some Safari versions;
                          not in Firefox. Recognition languages, accuracy and availability depend on the browser, OS, microphone and internet.
                          Chrome may send audio to its speech service. WinterSafe never records or stores audio.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-semibold text-[color:var(--text)]">
                          <span className="inline-flex items-center gap-1.5"><VolumeIcon size={13} className="text-sky-300" /> Spoken replies</span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          Uses the browser&apos;s SpeechSynthesis with voices installed on your device. Some languages may have no installed voice
                          on a given OS/browser — Nivara detects this, never fakes speech, and shows the answer as text with a notice.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-semibold text-[color:var(--text)]">
                          <span className="inline-flex items-center gap-1.5"><BookOpenIcon size={13} className="text-sky-300" /> Auto language detect</span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          Reliable for distinct scripts (Devanagari, Kannada, Telugu, Tamil, Arabic, Japanese, Korean, Chinese) and strong Latin
                          markers. For plain Latin text it correctly falls back to the selected/browser language rather than claiming to detect it.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-semibold text-[color:var(--text)]">
                          <span className="inline-flex items-center gap-1.5"><AlertIcon size={13} className="text-amber-300" /> AI / cloud voice service</span>
                        </td>
                        <td className="px-3.5 py-2.5">Not used. No LLM, no Amazon Lex/Polly/Transcribe, no paid APIs, no stored audio — only local SAM + free Open-Meteo + browser speech.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section aria-labelledby="docs-privacy">
                <h3 id="docs-privacy" className="font-display text-lg font-semibold text-[color:var(--text)]">
                  Privacy, cost &amp; data
                </h3>
                <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-muted">
                  <li className="flex items-start gap-2.5">
                    <CheckIcon size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                    <span>No accounts, API keys, analytics or tracking. Theme, units, checklist progress, language and saved city stay in this browser&apos;s localStorage.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckIcon size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                    <span>
                      Weather, air quality and geocoding data by{' '}
                      <a href="https://open-meteo.com/" target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200">
                        Open-Meteo <ExternalLinkIcon size={12} />
                      </a>{' '}
                      (free for non-commercial use, CC BY 4.0). Reverse geocoding for “Use my location” uses BigDataCloud&apos;s free client API.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckIcon size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                    <span>The risk engine runs as a Python AWS Lambda handler with Amazon API Gateway, emulated locally with AWS SAM CLI and Docker. Nothing is deployed and no AWS charges are incurred.</span>
                  </li>
                </ul>
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/25 bg-amber-400/8 px-3.5 py-3 text-xs leading-relaxed text-muted">
                  <AlertIcon size={16} className="mt-0.5 shrink-0 text-amber-300" />
                  <p>
                    <strong className="font-semibold text-[color:var(--text)]">Safety disclaimer:</strong> WinterSafe AI provides general weather-safety
                    information for planning, not official meteorological warnings. Always follow local authorities, weather agencies and emergency
                    services. In an emergency, contact your local emergency number immediately.
                  </p>
                </div>
              </section>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[color:var(--border)] bg-[color:var(--surface-soft)] px-5 py-3.5 sm:px-7">
              <p className="text-[11px] text-soft">Built for AWS Winter Hacks 2026 · runs locally · ₹0 spent</p>
              <button type="button" onClick={onClose} className="btn btn-primary !px-4 !py-2 !text-xs">
                Got it
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
