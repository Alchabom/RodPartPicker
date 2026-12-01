import { useId } from 'react'
import { cn } from '@/lib/utils'
import {
  CAST_ROUTE,
  DROP_OUTLINE,
  GUIDES,
  LINE_OUTLINE,
  REEL,
  ROD_PATH,
  ROD_WIDTH,
  guideLegs,
} from '../utils/castGeometry'

// A Blue Ridge lake at first light: a stone-page → dawn sky, a pale sun in a
// saddle, two ranges of peaks and a foothill fading into haze, and a calm lake
// with an angler standing in a drift boat. The angler's rod line runs up through
// five guides and is cast down out of the bottom of the scene, into the home
// page's steps. `drawCast` draws the line in once; everything else is there from
// the start.
export function RidgeScene({ drawCast = false }: { drawCast?: boolean }) {
  const skyId = useId()
  const maskId = useId()
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 460"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--stone-page)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--dawn)' }} />
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="460">
          <path
            d={CAST_ROUTE}
            pathLength={1}
            fill="none"
            stroke="white"
            strokeWidth={10}
            strokeLinecap="round"
            // Dash 1, gap 2: hidden at offset 1 the only dash end is the route's
            // start, at the reel, so no stray cap shows at the exit
            strokeDasharray="1 2"
            className={cn(drawCast && 'motion-safe:animate-cast')}
          />
        </mask>
      </defs>
      <rect width="1200" height="460" fill={`url(#${skyId})`} />
      {/* The sun's pale gold has no token: it appears nowhere else */}
      <circle cx="830" cy="150" r="28" fill="#F6E7C9" />
      {/* Far and near ranges: peaks with rounded summits, Appalachian-style */}
      <path
        className="fill-haze-1"
        d="M0 238 L60 214 Q84 202 104 210 L150 230 L230 168 Q250 154 270 166 L330 206 L372 192 L450 132 Q470 118 490 130 L560 178 L610 170 L680 120 Q700 106 720 118 L800 172 L850 162 L930 116 Q950 104 970 116 L1040 160 L1090 150 L1150 118 Q1170 108 1190 118 L1200 124 V460 H0Z"
      />
      <path
        className="fill-haze-2"
        d="M0 286 L70 250 Q90 240 110 250 L180 286 L260 232 Q280 220 300 232 L380 276 L460 228 Q480 216 500 228 L570 266 L640 224 Q660 212 680 224 L760 270 L850 222 Q870 210 890 222 L960 260 L1040 216 Q1060 204 1080 216 L1150 254 L1200 238 V460 H0Z"
      />
      {/* The far shore's foothills */}
      <path className="fill-haze-3" d="M0 322 C120 304 240 312 360 318 S600 300 720 312 S960 300 1200 306 V460 H0Z" />
      {/* The lake: calm and flat, lighter where it reflects the sky */}
      <path className="fill-haze-1" d="M0 340 H1200 V460 H0Z" />
      <path className="fill-haze-2" d="M0 392 H1200 V460 H0Z" />
      <g data-testid="glints" strokeWidth={1.2} strokeLinecap="round" className="stroke-stone-page">
        <path d="M300 350 H336" />
        <path d="M420 358 H440" />
        <path d="M700 352 H730" />
        <path d="M880 362 H900" />
        <path d="M200 372 H220" />
        <path d="M980 378 H1010" />
      </g>
      {/* The rod, line, guides, boat and angler are hidden below lg, where the
          slice crop would leave a stray diagonal. The line sits between the rod
          and its guides, so each guide's ring is drawn over it */}
      <path
        data-testid="rod"
        d={ROD_PATH}
        fill="none"
        strokeWidth={ROD_WIDTH}
        strokeLinecap="round"
        className="hidden stroke-dorsal-band lg:block"
      />
      <g data-testid="cast" className="hidden lg:block" mask={`url(#${maskId})`}>
        <path d={LINE_OUTLINE} className="fill-belly" />
      </g>
      <g data-testid="guides" fill="none" strokeLinecap="round" className="hidden stroke-dorsal-band lg:block">
        {GUIDES.map((guide) => (
          <g key={guide.t}>
            {guideLegs(guide).map(([foot, edge]) => (
              <path key={`${foot.x} ${foot.y}`} d={`M${foot.x} ${foot.y} L${edge.x} ${edge.y}`} strokeWidth={0.5} />
            ))}
            <circle cx={guide.ring.x} cy={guide.ring.y} r={guide.ring.r} strokeWidth={0.45} />
          </g>
        ))}
      </g>
      {/* The reel: part of the rod's silhouette, a spool on a short foot with a handle knob */}
      <g data-testid="reel" className="hidden lg:block">
        <path
          d={`M${REEL.foot[0].x} ${REEL.foot[0].y} L${REEL.foot[1].x} ${REEL.foot[1].y}`}
          strokeWidth={1}
          strokeLinecap="round"
          className="stroke-dorsal-band"
        />
        <circle cx={REEL.x} cy={REEL.y} r={REEL.r} className="fill-dorsal-band" />
        <circle cx={REEL.handle.x} cy={REEL.handle.y} r={0.7} className="fill-dorsal-band" />
      </g>
      {/* The angler stands amidships in a drift boat, the arm forward at chest height
          holding the rod at ROD_GRIP */}
      <g data-testid="angler" className="hidden lg:block">
        <path
          d="M536 359 C560 363 620 363 646 358"
          fill="none"
          strokeWidth={1}
          strokeLinecap="round"
          className="stroke-stone-page"
          opacity={0.8}
        />
        <g className="fill-dorsal-band">
          <path d="M548 342 Q556 346 566 347 L612 347 Q624 346 632 340 L628 352 Q618 358 590 358 Q560 358 552 352Z" />
          <ellipse cx="579" cy="299.5" rx="7.5" ry="1.6" />
          <path d="M574.5 299.8 C575 295 583 295 583.5 299.8Z" />
          <circle cx="579" cy="303" r="3.6" />
          <path d="M572 308 C574 306 584 306 586 308.5 L588 324 L586 347 L581 347 L579.5 330 L577.5 347 L572.5 347 L571.5 324 C570.5 317 570.8 311 572 308Z" />
          <path d="M582 310 C586 311 592 312 598 312.5 L598 316.5 C592 316.5 586 316 582 315.5Z" />
        </g>
      </g>
      {/* The near shore */}
      <path
        className="fill-haze-5"
        d="M0 430 C160 418 300 424 440 426 S700 414 860 420 S1080 414 1200 418 V460 H0Z"
      />
      {/* The drop again, over the near shore, so the line visibly falls out
          of the bottom of the scene. Same mask: it draws in with the cast */}
      <path
        data-testid="drop"
        d={DROP_OUTLINE}
        mask={`url(#${maskId})`}
        className="hidden fill-belly lg:block"
      />
    </svg>
  )
}
