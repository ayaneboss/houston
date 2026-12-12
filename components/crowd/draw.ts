// Canvas renderer for the site map, the crowd and the heat map.
import { EDGES, GATES, NODES, POIS, SITE, STAGES, WORLD, ZONES, type GateId } from "@/lib/crowd/site";
import { COLS, ROWS, NAMES, type World } from "@/lib/crowd/sim";

export type HeatMode = "est" | "actual" | "off";
export const TRACK_COLORS = ["#3f88c5", "#e8a44f", "#2e9a68", "#8a5cc2", "#d9493a"];

const heatCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;

function ramp(v: number): [number, number, number, number] {
  // people per m² → colour (brand blue → orange → red)
  const stops: [number, [number, number, number, number]][] = [
    [0, [63, 136, 197, 0]],
    [0.35, [63, 136, 197, 0.32]],
    [1.5, [232, 164, 79, 0.5]],
    [3.5, [217, 73, 58, 0.66]],
    [6, [150, 24, 40, 0.8]],
  ];
  if (v <= 0) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [x1, c1] = stops[i];
    const [x0, c0] = stops[i - 1];
    if (v <= x1) {
      const t = (v - x0) / (x1 - x0);
      return c0.map((c, k) => c + (c1[k] - c) * t) as [number, number, number, number];
    }
  }
  return stops[stops.length - 1][1];
}

export function draw(
  ctx: CanvasRenderingContext2D,
  w: World,
  width: number,
  opts: { heat: HeatMode; phones: boolean; selected: number | null; frame: number },
) {
  const k = width / (WORLD.x1 - WORLD.x0);
  const X = (x: number) => (x - WORLD.x0) * k;
  const Y = (y: number) => (y - WORLD.y0) * k;
  const height = (WORLD.y1 - WORLD.y0) * k;
  ctx.clearRect(0, 0, width, height);

  // land, beach, sea
  ctx.fillStyle = "#eef0f3";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#f1e5cc";
  ctx.fillRect(X(886), 0, X(940) - X(886), height);
  const sea = ctx.createLinearGradient(X(940), 0, width, 0);
  sea.addColorStop(0, "#9cc3e4");
  sea.addColorStop(1, "#6fa6d6");
  ctx.fillStyle = sea;
  ctx.fillRect(X(940), 0, width - X(940), height);
  ctx.save();
  ctx.translate(X(965), Y(300));
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.font = `600 ${11 * Math.max(0.8, k)}px var(--font-mono), monospace`;
  ctx.textAlign = "center";
  ctx.fillText("BLACK SEA", 0, 0);
  ctx.restore();

  // railway
  ctx.strokeStyle = "rgba(20,15,45,.35)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(X(-18), 0);
  ctx.lineTo(X(-18), height);
  ctx.stroke();
  ctx.setLineDash([]);

  // site
  ctx.fillStyle = "#fbfaf7";
  ctx.strokeStyle = "rgba(20,15,45,.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(X(SITE.x0), Y(SITE.y0), X(SITE.x1) - X(SITE.x0), Y(SITE.y1) - Y(SITE.y0), 18 * k);
  ctx.fill();
  ctx.stroke();

  // green areas
  ctx.fillStyle = "rgba(46,154,104,.10)";
  for (const [x, y, rx, ry] of [
    [215, 350, 70, 62],
    [330, 70, 70, 28],
    [700, 70, 140, 40],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(X(x), Y(y), rx * k, ry * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // paths
  ctx.lineCap = "round";
  for (const [a, b, covered] of EDGES) {
    ctx.strokeStyle = covered ? "rgba(63,136,197,.28)" : "rgba(20,15,45,.07)";
    ctx.lineWidth = (covered ? 14 : 10) * k;
    ctx.beginPath();
    ctx.moveTo(X(NODES[a][0]), Y(NODES[a][1]));
    ctx.lineTo(X(NODES[b][0]), Y(NODES[b][1]));
    ctx.stroke();
  }

  // zones
  for (const z of Object.values(ZONES)) {
    if (z.id === "front") continue;
    ctx.beginPath();
    ctx.ellipse(X(z.x), Y(z.y), z.rx * k, z.ry * k, 0, 0, Math.PI * 2);
    ctx.fillStyle = z.covered ? "rgba(63,136,197,.12)" : "rgba(20,15,45,.025)";
    ctx.fill();
    ctx.strokeStyle = z.covered ? "rgba(63,136,197,.45)" : "rgba(20,15,45,.10)";
    ctx.setLineDash(z.covered ? [] : [4, 4]);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // stages
  for (const s of STAGES) {
    ctx.fillStyle = "#140f2d";
    ctx.beginPath();
    ctx.roundRect(X(s.x), Y(s.y), s.w * k, s.h * k, 5 * k);
    ctx.fill();
  }

  // heat map
  if (opts.heat !== "off" && heatCanvas) {
    const g = opts.heat === "est" ? w.est : w.actual;
    heatCanvas.width = COLS;
    heatCanvas.height = ROWS;
    const hctx = heatCanvas.getContext("2d")!;
    const img = hctx.createImageData(COLS, ROWS);
    for (let i = 0; i < COLS * ROWS; i++) {
      const [r, gg, b, a] = ramp(g[i]);
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = gg;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = a * 255;
    }
    hctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(heatCanvas, X(SITE.x0), Y(SITE.y0), COLS * 20 * k, ROWS * 20 * k);
    ctx.restore();
  }

  // medic lane
  if (w.sos) {
    const p = w.sos.path;
    if (w.sos.laneOpen) {
      ctx.strokeStyle = "rgba(217,73,58,.25)";
      ctx.lineWidth = 16 * k;
      ctx.beginPath();
      p.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      ctx.stroke();
    }
    const pulse = 8 + 4 * Math.sin(opts.frame / 6);
    ctx.fillStyle = "rgba(217,73,58,.25)";
    ctx.beginPath();
    ctx.arc(X(w.sos.x), Y(w.sos.y), pulse * Math.max(1, k), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d9493a";
    ctx.beginPath();
    ctx.arc(X(w.sos.x), Y(w.sos.y), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // people
  const tracked: { x: number; y: number; i: number; route: [number, number][]; ri: number; walking: boolean }[] = [];
  for (const a of w.agents) {
    if (a.state === "gone") continue;
    if (a.tracked !== undefined) {
      tracked.push({ x: a.x, y: a.y, i: a.tracked, route: a.route, ri: a.ri, walking: a.state === "walk" });
      continue;
    }
    const phone = opts.phones && a.phone;
    ctx.fillStyle = phone ? "rgba(63,136,197,.95)" : "rgba(20,15,45,.30)";
    const r = phone ? 1.9 : 1.4;
    ctx.fillRect(X(a.x) - r, Y(a.y) - r, r * 2, r * 2);
  }

  // medic
  if (w.sos) {
    const [mx, my] = w.sos.medic;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#d9493a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(mx), Y(my), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d9493a";
    ctx.fillRect(X(mx) - 1.2, Y(my) - 4, 2.4, 8);
    ctx.fillRect(X(mx) - 4, Y(my) - 1.2, 8, 2.4);
  }

  // tracked visitors and their routes
  for (const t of tracked) {
    const color = TRACK_COLORS[t.i % TRACK_COLORS.length];
    const sel = opts.selected === t.i;
    if (t.walking && t.ri < t.route.length) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = sel ? 0.95 : 0.55;
      ctx.lineWidth = sel ? 3 : 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(X(t.x), Y(t.y));
      for (let k2 = t.ri; k2 < t.route.length; k2++) ctx.lineTo(X(t.route[k2][0]), Y(t.route[k2][1]));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = color;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(t.x), Y(t.y), sel ? 10 : 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = `700 ${sel ? 10 : 8.5}px var(--font-geist-sans), sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(NAMES[t.i][0], X(t.x), Y(t.y) + 0.5);
  }

  // labels
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  const label = (text: string, x: number, y: number, color = "#4a4664", size = 11, weight = 600) => {
    ctx.font = `${weight} ${size}px var(--font-geist-sans), sans-serif`;
    ctx.fillStyle = "rgba(251,250,247,.85)";
    const wdt = ctx.measureText(text).width;
    ctx.fillRect(X(x) - wdt / 2 - 3, Y(y) - size + 1, wdt + 6, size + 3);
    ctx.fillStyle = color;
    ctx.fillText(text, X(x), Y(y));
  };
  ctx.font = `700 10px var(--font-geist-sans), sans-serif`;
  for (const s of STAGES) {
    ctx.save();
    ctx.fillStyle = "#e8a44f";
    ctx.translate(X(s.x + s.w / 2), Y(s.y + s.h / 2) + 3);
    if (s.h > s.w) ctx.rotate(-Math.PI / 2);
    ctx.fillText(s.name, 0, 0);
    ctx.restore();
  }
  label("Food court · covered", 460, 196);
  label("Covered market", 615, 218);
  label("Beach Dome · covered", 800, 212);
  label("Orbit Stage", 190, 132);
  label("Bars", 735, 432);
  label("Planet garden", 215, 300);
  for (const p of POIS) {
    ctx.fillStyle = p.tone === "alert" ? "#d9493a" : "#3f88c5";
    ctx.beginPath();
    ctx.arc(X(p.x), Y(p.y), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = `700 9px var(--font-geist-sans), sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(p.label === "💧" ? "W" : p.label, X(p.x), Y(p.y) + 0.5);
    ctx.textBaseline = "alphabetic";
  }

  // gates
  for (const id of Object.keys(GATES) as GateId[]) {
    const g = GATES[id];
    const q = w.queues[id].length * 50;
    const text = `${g.short} gate${q ? ` · ${q.toLocaleString("en")} queuing` : ""}`;
    ctx.font = `700 11px var(--font-geist-sans), sans-serif`;
    const wdt = ctx.measureText(text).width + 16;
    let gx = X(g.x);
    let gy = Y(g.y);
    if (id === "N") gy -= 16;
    if (id === "S") gy += 18;
    if (id === "W") gx += wdt / 2 + 10;
    if (id === "E") gx -= wdt / 2 + 10;
    const busy = q > 15000;
    ctx.fillStyle = busy ? "#d9493a" : "#140f2d";
    ctx.beginPath();
    ctx.roundRect(gx - wdt / 2, gy - 10, wdt, 20, 10);
    ctx.fill();
    ctx.fillStyle = busy ? "#fff" : "#e8a44f";
    ctx.textBaseline = "middle";
    ctx.fillText(text, gx, gy + 0.5);
    ctx.textBaseline = "alphabetic";
  }
  label("Train station →", -2, 500, "#7c7893", 10, 500);
  label("Bus station · camping", 200, -16, "#7c7893", 10, 500);
  label("Village", 700, 610, "#7c7893", 10, 500);

  // rain
  if (w.rain) {
    ctx.fillStyle = "rgba(63,136,197,.07)";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(63,136,197,.35)";
    ctx.lineWidth = 1;
    const off = (opts.frame * 9) % 40;
    ctx.beginPath();
    for (let x = -height; x < width; x += 26)
      for (let y = -40 + off; y < height; y += 40) {
        const xx = x + y * 0.35;
        ctx.moveTo(xx, y);
        ctx.lineTo(xx - 4, y + 11);
      }
    ctx.stroke();
  }

  return { k, X, Y, tracked };
}
