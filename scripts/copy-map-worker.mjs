// Le moteur du plan charge son « worker » depuis notre propre domaine.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/carte", { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) cpSync(`node_modules/maplibre-gl/dist/${f}`, `public/carte/${f}`);
