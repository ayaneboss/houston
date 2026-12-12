// Pre-draws the two map backgrounds (Natural Earth via world-atlas, public domain) into small SVG paths.
// Run once: bun scripts/build-geo.ts  -> lib/geo/maps.json
import { geoPath, geoTransform, geoClipRectangle } from "d3-geo";
import { feature } from "topojson-client";
import countries50 from "world-atlas/countries-50m.json";
import land10 from "world-atlas/land-10m.json";
import { writeFileSync } from "node:fs";
import { CORRIDOR, SITE_VIEW, height, project, type View } from "../lib/geo/project";

function draw(v: View, geo: GeoJSON.FeatureCollection | GeoJSON.Feature) {
  const h = height(v);
  const t = geoTransform({
    point(lon, lat) {
      const [x, y] = project(v, lon, lat);
      this.stream.point(x, y);
    },
  });
  const clip = geoClipRectangle(-5, -5, v.w + 5, h + 5);
  const path = geoPath({ stream: (s) => t.stream(clip(s)) }).digits(1);
  const feats = "features" in geo ? geo.features : [geo];
  return { w: v.w, h: Math.round(h), paths: feats.map((f) => path(f)).filter((d): d is string => !!d && d.length > 4) };
}

// @ts-expect-error topojson typing
const c = feature(countries50, countries50.objects.countries) as GeoJSON.FeatureCollection;
// @ts-expect-error topojson typing
const l = feature(land10, land10.objects.land) as GeoJSON.FeatureCollection;
const out = { corridor: draw(CORRIDOR, c), site: draw(SITE_VIEW, l) };
writeFileSync(new URL("../lib/geo/maps.json", import.meta.url), JSON.stringify(out));
console.log("corridor paths", out.corridor.paths.length, "site paths", out.site.paths.length, "bytes", JSON.stringify(out).length);
