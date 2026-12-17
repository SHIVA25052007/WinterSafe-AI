import { BrandMark, ExternalLinkIcon } from './Icons';
import { DATA_ATTRIBUTION_URL } from '../lib/samples';

interface FooterProps {
  onOpenDocs: () => void;
  onOpenAssistant: () => void;
}

export function Footer({ onOpenDocs, onOpenAssistant }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-[color:var(--border)] bg-[color:var(--bg)]/40">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <BrandMark size={30} />
            <span className="font-display text-lg font-semibold text-[color:var(--text)]">
              WinterSafe <span className="text-gradient">AI</span>
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            A local-first winter weather companion built for AWS Winter Hacks 2026. Live weather from Open-Meteo, transparent rule-based risk scoring on AWS SAM local, and Nivara — a multilingual browser-voice assistant who never invents data.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-soft">
            WinterSafe gives general weather-safety information, not official warnings. Always follow local authorities and emergency services in an emergency.
          </p>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-soft">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <button type="button" onClick={onOpenDocs} className="text-muted transition hover:text-[color:var(--text)]">
                How WinterSafe works
              </button>
            </li>
            <li>
              <button type="button" onClick={onOpenAssistant} className="text-muted transition hover:text-[color:var(--text)]">
                Ask Nivara a question
              </button>
            </li>
            <li>
              <a href="#current-conditions" className="text-muted transition hover:text-[color:var(--text)]">
                Current conditions
              </a>
            </li>
            <li>
              <a href="#risk-overview" className="text-muted transition hover:text-[color:var(--text)]">
                Overall risk
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-soft">Data &amp; technology</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <a
                href={DATA_ATTRIBUTION_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 transition hover:text-[color:var(--text)]"
              >
                Weather &amp; geocoding: Open-Meteo
                <ExternalLinkIcon size={13} />
              </a>
            </li>
            <li>AWS Lambda (Python) + Amazon API Gateway via AWS SAM</li>
            <li>React 19, Three.js, Motion, Recharts, Tailwind CSS</li>
            <li>Browser Web Speech API for Nivara — no third-party voice service</li>
          </ul>
          <p className="mt-4 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-3 py-2 font-mono text-[11px] text-soft">
            runs locally · ₹0 spent · no deploy
          </p>
        </div>
      </div>
      <div className="border-t border-[color:var(--border)] px-4 py-5 text-center text-xs text-soft sm:px-6">
        WinterSafe AI · built for AWS Winter Hacks 2026 · local SAM emulation only (no cloud resources created)
      </div>
    </footer>
  );
}
