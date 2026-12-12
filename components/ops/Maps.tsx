import maps from "@/lib/geo/maps.json";
import { AIRPORTS, CORRIDOR, SITE, SITE_VIEW, project } from "@/lib/geo/project";
import { STORM, stormCell } from "@/lib/festival";
import { useT } from "@/lib/i18n";

const PLANE = "M0,-9 L2,-2 L9,2 L9,4 L2,2 L1.5,7 L4,9 L4,10 L0,9 L-4,10 L-4,9 L-1.5,7 L-2,2 L-9,4 L-9,2 L-2,-2 Z";

export type MapJet = {
  id: string;
  label: string;
  lon: number;
  lat: number;
  heading: number;
  tone: "signal" | "alert" | "ok" | "live" | "muted";
  ground?: boolean;
};

const TONE = { signal: "#3f88c5", alert: "#d9493a", ok: "#2e9a68", live: "#e8a44f", muted: "#7c7893" } as const;

/** Milan → Black Sea: artist jets on their way, plus any live aircraft ops is tracking. */
export function CorridorMap({ jets, route }: { jets: MapJet[]; route: [number, number][] }) {
  const { w, h, paths } = maps.corridor;
  const P = (lon: number, lat: number) => project(CORRIDOR, lon, lat);
  const routeD = route.map(([lon, lat], i) => `${i ? "L" : "M"}${P(lon, lat).map((n) => n.toFixed(1)).join(",")}`).join("");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full rounded-phi-4" role="img" aria-label="Flight map">
      <rect width={w} height={h} fill="#3f88c5" fillOpacity=".09" />
      {paths.map((d, i) => (
        <path key={i} d={d} fill="#ffffff" fillOpacity=".62" stroke="#140f2d" strokeOpacity=".13" strokeWidth=".8" />
      ))}
      <path d={routeD} fill="none" stroke="#140f2d" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="5 6" />
      {Object.entries(AIRPORTS).map(([code, a]) => {
        const [x, y] = P(a.lon, a.lat);
        return (
          <g key={code}>
            <circle cx={x} cy={y} r="3.5" fill="#140f2d" fillOpacity=".55" />
            <text x={x + 7} y={y + (code === "CND" ? 14 : -6)} fontSize="13" fontFamily="var(--font-mono)" fill="#4a4664">
              {code}
            </text>
          </g>
        );
      })}
      {(() => {
        const [x, y] = P(SITE.lon, SITE.lat);
        return (
          <g>
            <circle cx={x} cy={y} r="9" fill="#e8a44f" fillOpacity=".25" />
            <circle cx={x} cy={y} r="4" fill="#e8a44f" />
          </g>
        );
      })()}
      {jets.map((j) => {
        const [x, y] = P(j.lon, j.lat);
        const c = TONE[j.tone];
        return (
          <g key={j.id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            {(j.tone === "alert" || j.tone === "live") && (
              <circle r="16" fill={c} fillOpacity=".18" className="pulse" />
            )}
            <path d={PLANE} transform={`rotate(${j.ground ? 0 : j.heading}) scale(1.35)`} fill={c} stroke="#fff" strokeWidth=".8" />
            <g transform="translate(14 -10)">
              <rect x="-4" y="-12" width={j.label.length * 7.6 + 8} height="18" rx="5" fill="#ffffff" fillOpacity=".85" />
              <text fontSize="12.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#140f2d">
                {j.label}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** 40 km of rain radar around the site, with the storm cell when there is one. */
export function SiteRadar({ minutes }: { minutes: number }) {
  const t = useT();
  const { w, h, paths } = maps.site;
  const P = (lon: number, lat: number) => project(SITE_VIEW, lon, lat);
  const [sx, sy] = P(SITE.lon, SITE.lat);
  const pxPerKm = P(SITE.lon, SITE.lat - 1 / 111.2)[1] - sy;
  const cell = stormCell(minutes);
  const cellXY = cell ? P(cell.lon, cell.lat) : null;
  const r = (STORM.heading * Math.PI) / 180;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full rounded-phi-4" role="img" aria-label="Rain radar around the site">
      <defs>
        <radialGradient id="cell">
          <stop offset="0" stopColor="#d9493a" stopOpacity=".75" />
          <stop offset=".35" stopColor="#e8a44f" stopOpacity=".6" />
          <stop offset=".7" stopColor="#3f88c5" stopOpacity=".35" />
          <stop offset="1" stopColor="#3f88c5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={w} height={h} fill="#3f88c5" fillOpacity=".13" />
      {paths.map((d, i) => (
        <path key={i} d={d} fill="#ffffff" fillOpacity=".66" stroke="#140f2d" strokeOpacity=".15" />
      ))}
      <text x={w - 16} y={h / 2} textAnchor="end" fontSize="13" fontFamily="var(--font-mono)" fill="#245f91" fillOpacity=".6">
        {t.blackSea}
      </text>
      {[10, 20, 30].map((km) => (
        <g key={km}>
          <circle cx={sx} cy={sy} r={km * pxPerKm} fill="none" stroke="#140f2d" strokeOpacity=".14" strokeDasharray="3 5" />
          <text x={sx + 4} y={sy - km * pxPerKm - 4} fontSize="11" fontFamily="var(--font-mono)" fill="#7c7893">
            {km} km
          </text>
        </g>
      ))}
      {cellXY && cell && (
        <g>
          <circle cx={cellXY[0]} cy={cellXY[1]} r={STORM.radiusKm * pxPerKm * 1.9} fill="url(#cell)" className="pulse" />
          <line
            x1={cellXY[0]}
            y1={cellXY[1]}
            x2={cellXY[0] + Math.sin(r) * 70}
            y2={cellXY[1] - Math.cos(r) * 70}
            stroke="#140f2d"
            strokeOpacity=".55"
            strokeWidth="2"
            markerEnd="url(#arrow)"
          />
        </g>
      )}
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0,0 L10,5 L0,10 Z" fill="#140f2d" fillOpacity=".55" />
        </marker>
      </defs>
      <circle cx={sx} cy={sy} r="12" fill="#e8a44f" fillOpacity=".25" />
      <circle cx={sx} cy={sy} r="5" fill="#e8a44f" stroke="#fff" strokeWidth="1.5" />
      <text x={sx - 10} y={sy + 24} textAnchor="end" fontSize="12.5" fontWeight="600" fill="#140f2d">
        {t.festivalSite}
      </text>
    </svg>
  );
}
