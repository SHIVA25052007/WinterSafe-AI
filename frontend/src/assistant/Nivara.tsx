import { useId } from 'react';

export type NivaraMood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';

interface NivaraProps {
  /** Live mood driven by the voice-assistant state machine. */
  state?: NivaraMood;
  className?: string;
  /** Accessible description for the mascot illustration. */
  ariaLabel?: string;
  /** When true, render decoratively (the surrounding button/label carries the name). */
  decorative?: boolean;
}

/**
 * Nivara — WinterSafe's original snow-sprite mascot.
 *
 * Hand-authored SVG (no images, emoji or external assets): a round ice sprite
 * wearing a snow hood with a snowflake badge and pom-pom, fluffy ear flaps,
 * a trailing scarf, mittens and winter boots. CSS in `index.css` drives the
 * breathing, blinking and per-state animations (idle, listening, thinking,
 * speaking, happy, hover).
 */
export function Nivara({ state = 'idle', className = '', ariaLabel = 'Nivara, the WinterSafe snow-sprite mascot', decorative = false }: NivaraProps) {
  const rawId = useId();
  const uid = `nv${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const a11y = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': ariaLabel };

  return (
    <div className={`nivara-mascot nivara-mascot-${state} ${className}`} data-testid="nivara-mascot" data-state={state}>
      <svg
        viewBox="0 0 220 242"
        className="nivara-svg h-full w-full overflow-visible"
        data-state={state}
        data-testid={decorative ? undefined : 'nivara-mascot-svg'}
        {...a11y}
      >
        <defs>
          <radialGradient id={`${uid}-body`} cx="36%" cy="26%" r="82%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="36%" stopColor="#e8f7ff" />
            <stop offset="72%" stopColor="#9fdcff" />
            <stop offset="100%" stopColor="#4db8f5" />
          </radialGradient>
          <radialGradient id={`${uid}-belly`} cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#e0f5ff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-hood`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="52%" stopColor="#1d7fe0" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id={`${uid}-flap`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id={`${uid}-scarf`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="55%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id={`${uid}-scarf-tail`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id={`${uid}-boot`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="100%" stopColor="#0b1d4a" />
          </linearGradient>
          <linearGradient id={`${uid}-mitten`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <radialGradient id={`${uid}-pom`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#7dd3fc" />
          </radialGradient>
          <radialGradient id={`${uid}-eye`} cx="42%" cy="34%" r="75%">
            <stop offset="0%" stopColor="#1e3a5f" />
            <stop offset="60%" stopColor="#0b213d" />
            <stop offset="100%" stopColor="#061224" />
          </radialGradient>
          <radialGradient id={`${uid}-cheek`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f9a8d4" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#f9a8d4" stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-soft`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        {/* Soft ground shadow stays put while the sprite bobs. */}
        <ellipse className="nivara-shadow" cx="110" cy="230" rx="62" ry="8" fill="#0b2545" opacity="0.28" />

        <g className="nivara-float">
          {/* Snow boots peeking out under the round body */}
          <g className="nivara-feet">
            <g>
              <path d="M66 196h34v18c0 8-6 13-15 13H74c-7 0-12-4-12-10 0-6 2-11 4-14Z" fill={`url(#${uid}-boot)`} />
              <rect x="64" y="196" width="38" height="9" rx="4.5" fill="#f8fcff" stroke="#bae6fd" strokeWidth="1.2" />
              <path d="M70 219c8 3 18 3 26 0" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
            </g>
            <g>
              <path d="M154 196h-34v18c0 8 6 13 15 13h11c7 0 12-4 12-10 0-6-2-11-4-14Z" fill={`url(#${uid}-boot)`} />
              <rect x="118" y="196" width="38" height="9" rx="4.5" fill="#f8fcff" stroke="#bae6fd" strokeWidth="1.2" />
              <path d="M150 219c-8 3-18 3-26 0" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
            </g>
          </g>

          {/* Trailing scarf tail sits behind the body and arms */}
          <g className="nivara-scarf-tail">
            <path d="M160 186c18 5 31 17 41 33-13 6-29 0-40-13-7-8-10-17-1-20Z" fill={`url(#${uid}-scarf-tail)`} />
            <path d="M170 195c9 5 17 12 23 20" fill="none" stroke="#67e8f9" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
            <path d="M193 214l7 4M190 218l6 5M199 210l4 4" stroke="#1e3a8a" strokeWidth="2.4" strokeLinecap="round" />
          </g>

          {/* Round snow-sprite body */}
          <g className="nivara-breathe">
            <path d="M110 56c41 0 72 34 74 82 2 42-28 72-74 72s-76-30-74-72c2-48 33-82 74-82Z" fill={`url(#${uid}-body)`} />
            <ellipse cx="110" cy="158" rx="48" ry="40" fill={`url(#${uid}-belly)`} />
            <path d="M58 92c9-18 25-29 42-32" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
            <ellipse cx="110" cy="56" rx="22" ry="5" fill="#bae6fd" opacity="0.35" />
          </g>

          {/* Scarf wrap and knot */}
          <g className="nivara-scarf">
            <path d="M46 168c24 17 104 17 128 0 7 8 7 19-2 25-27 14-97 14-124 0-9-6-9-17-2-25Z" fill={`url(#${uid}-scarf)`} />
            <path d="M55 177c28 15 82 15 110 0" fill="none" stroke="#ecfeff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
            <path d="M58 190c26 12 78 12 104 0" fill="none" stroke="#0c4a6e" strokeWidth="2" strokeLinecap="round" opacity="0.28" />
            {/* tiny snow dots along the scarf */}
            <g fill="#ecfeff" opacity="0.8">
              <circle cx="76" cy="187" r="1.7" />
              <circle cx="98" cy="191" r="1.7" />
              <circle cx="122" cy="191" r="1.7" />
              <circle cx="144" cy="187" r="1.7" />
            </g>
            <g className="nivara-scarf-knot">
              <rect x="155" y="176" width="20" height="23" rx="8" fill="#1d6fd6" transform="rotate(10 165 187)" />
              <circle cx="165" cy="187" r="4" fill="#e0f2fe" />
              <path d="M161 187h8M165 183v8" stroke="#1d6fd6" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </g>

          {/* Arms and mittens */}
          <g className="nivara-arm nivara-arm-left">
            <path d="M50 158c-18 5-28 18-27 32" fill="none" stroke="#7dd3fc" strokeWidth="13" strokeLinecap="round" />
            <circle cx="23" cy="190" r="11" fill={`url(#${uid}-mitten)`} />
            <rect x="14" y="182" width="18" height="7" rx="3.5" fill="#f8fcff" transform="rotate(-8 23 185)" />
          </g>
          <g className="nivara-arm nivara-arm-right">
            <path d="M170 158c18 5 28 17 28 30" fill="none" stroke="#7dd3fc" strokeWidth="13" strokeLinecap="round" />
            <circle cx="198" cy="188" r="11" fill={`url(#${uid}-mitten)`} />
            <rect x="189" y="180" width="18" height="7" rx="3.5" fill="#f8fcff" transform="rotate(8 198 183)" />
          </g>

          {/* Face */}
          <g className="nivara-face">
            {/* rosy cheeks */}
            <circle cx="66" cy="150" r="11" fill={`url(#${uid}-cheek)`} />
            <circle cx="154" cy="150" r="11" fill={`url(#${uid}-cheek)`} />

            {/* Eyes: open, happy arcs, and animated blink lids */}
            <g className="nivara-eye-open">
              <ellipse cx="86" cy="132" rx="10.5" ry="12.5" fill={`url(#${uid}-eye)`} />
              <circle cx="82.5" cy="127" r="3.5" fill="#ffffff" />
              <circle cx="90" cy="137" r="1.8" fill="#bae6fd" />
            </g>
            <g className="nivara-eye-open">
              <ellipse cx="134" cy="132" rx="10.5" ry="12.5" fill={`url(#${uid}-eye)`} />
              <circle cx="130.5" cy="127" r="3.5" fill="#ffffff" />
              <circle cx="138" cy="137" r="1.8" fill="#bae6fd" />
            </g>
            <g className="nivara-eye-happy">
              <path d="M76 134c5-9 15-9 20 0" fill="none" stroke="#0b2545" strokeWidth="4.2" strokeLinecap="round" />
              <path d="M124 134c5-9 15-9 20 0" fill="none" stroke="#0b2545" strokeWidth="4.2" strokeLinecap="round" />
            </g>
            <rect className="nivara-eye-lid" x="74" y="118" width="24" height="28" rx="12" fill="#e4f6ff" />
            <rect className="nivara-eye-lid" x="122" y="118" width="24" height="28" rx="12" fill="#e4f6ff" />

            {/* one animated mouth per mood, switched with CSS */}
            <path className="nivara-mouth nivara-mouth-smile" d="M101 152c4 7 14 7 18 0" fill="none" stroke="#0c4a6e" strokeWidth="3.2" strokeLinecap="round" />
            <ellipse className="nivara-mouth nivara-mouth-listen" cx="110" cy="155" rx="3.6" ry="4.4" fill="#0c4a6e" />
            <circle className="nivara-mouth nivara-mouth-think" cx="113" cy="155" r="2.7" fill="#0c4a6e" />
            <g className="nivara-mouth nivara-mouth-speak">
              <ellipse cx="110" cy="155" rx="6.6" ry="5.4" fill="#0c4a6e" />
              <ellipse cx="110" cy="157.5" rx="3.6" ry="2.2" fill="#fb7185" opacity="0.85" />
            </g>
            <g className="nivara-mouth nivara-mouth-happy">
              <path d="M97 149c4 14 22 14 26 0-8 4-18 4-26 0Z" fill="#0c4a6e" />
              <path d="M103 158c4 4 10 4 14 0" fill="none" stroke="#fb7185" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          </g>

          {/* Fluffy snow hood with ear flaps */}
          <g className="nivara-hood">
            {/* ear flaps behind cap edge */}
            <g className="nivara-flap nivara-flap-left">
              <path d="M52 100C34 104 25 125 28 150c1 8 9 11 16 6 11-8 18-24 19-42Z" fill={`url(#${uid}-flap)`} />
              <circle cx="34" cy="156" r="8.5" fill={`url(#${uid}-pom)`} stroke="#bae6fd" strokeWidth="1.2" />
            </g>
            <g className="nivara-flap nivara-flap-right">
              <path d="M168 100c18 4 27 25 24 50-1 8-9 11-16 6-11-8-18-24-19-42Z" fill={`url(#${uid}-flap)`} />
              <circle cx="186" cy="156" r="8.5" fill={`url(#${uid}-pom)`} stroke="#bae6fd" strokeWidth="1.2" />
            </g>

            {/* cap */}
            <path d="M42 121C35 74 63 43 110 43s75 31 68 78c-14-15-35-23-54-22-5-8-23-8-28 0-19-1-40 7-54 22Z" fill={`url(#${uid}-hood)`} />
            <path d="M60 72c10-12 25-19 41-21" fill="none" stroke="#bae6fd" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
            <path d="M126 51c10 4 19 10 26 18" fill="none" stroke="#7dd3fc" strokeWidth="3" strokeLinecap="round" opacity="0.45" />

            {/* snowflake badge */}
            <g className="nivara-badge" transform="translate(110 76)" stroke="#f0f9ff" strokeWidth="2.3" strokeLinecap="round" fill="none">
              <circle r="15" fill="#0c4a6e" fillOpacity="0.22" stroke="#bae6fd" strokeWidth="1.2" />
              <path d="M0-9V9M-7.8-4.5 7.8 4.5M-7.8 4.5 7.8-4.5" />
              <path d="M-2.8-6.6 0-9l2.8 2.4M-2.8 6.6 0 9l2.8-2.4M-6.5-1.8l-2.2-2.8 3.4-.6M6.5 1.8l2.2 2.8-3.4.6M-6.5 1.8l-2.2 2.8 3.4.6M6.5-1.8l2.2-2.8-3.4-.6" />
            </g>

            {/* fluffy trim */}
            <g fill="#f8fcff" stroke="#bae6fd" strokeWidth="1.3">
              <circle cx="46" cy="116" r="7.5" />
              <circle cx="60" cy="106" r="9" />
              <circle cx="79" cy="100" r="8.5" />
              <circle cx="97" cy="98" r="8" />
              <circle cx="112" cy="99" r="8.6" />
              <circle cx="128" cy="99" r="8.6" />
              <circle cx="145" cy="102" r="8.5" />
              <circle cx="160" cy="107" r="9" />
              <circle cx="174" cy="116" r="7.5" />
            </g>

            {/* pom-pom on the cap */}
            <g className="nivara-pom">
              <circle cx="110" cy="34" r="14" fill={`url(#${uid}-pom)`} stroke="#bae6fd" strokeWidth="1.4" />
              <path d="M104 35c3-4 9-4 12 0M108 29c0 5 0 8 2 11" fill="none" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
            </g>
          </g>
        </g>

        {/* Ambient state sparkles / waves (decorative, animated in CSS) */}
        <g className="nivara-fx" aria-hidden="true">
          <g className="nivara-fx-listen">
            <path d="M34 86c-8 6-14 14-17 22" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
            <path d="M24 78c-11 9-19 20-22 32" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
            <path d="M186 86c8 6 14 14 17 22" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
            <path d="M196 78c11 9 19 20 22 32" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
          </g>
          <g className="nivara-fx-think">
            <circle cx="176" cy="58" r="5" fill="#bae6fd" />
            <circle cx="190" cy="44" r="3.6" fill="#7dd3fc" />
            <circle cx="200" cy="28" r="2.6" fill="#67e8f9" />
          </g>
          <g className="nivara-fx-speak">
            <path d="M26 112c-10 0-18 4-24 10" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
            <path d="M22 128c-9 0-16 3-22 8" fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
            <path d="M194 112c10 0 18 4 24 10" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" />
            <path d="M198 128c9 0 16 3 22 8" fill="none" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
          </g>
          <g className="nivara-fx-happy">
            <path d="M28 52l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#67e8f9" />
            <path d="M192 60l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5Z" fill="#a5b4fc" />
            <path d="M180 24l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z" fill="#7dd3fc" />
          </g>
          <g className="nivara-fx-idle">
            <circle cx="30" cy="70" r="2.6" fill="#bae6fd" opacity="0.85" />
            <circle cx="194" cy="96" r="2.2" fill="#67e8f9" opacity="0.75" />
            <circle cx="186" cy="40" r="1.8" fill="#e0f2fe" opacity="0.7" />
          </g>
        </g>
      </svg>
    </div>
  );
}
