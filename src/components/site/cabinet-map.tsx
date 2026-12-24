/** Plan OpenStreetMap en images simples : aucun script, s'affiche sur tous les appareils. */
const SIZE = 208, COLS = 5, ROWS = 5;

export function CabinetMap({ lat, lng, exact }: { lat: number; lng: number; exact: boolean }) {
  const z = exact ? 16 : 15, n = 2 ** z, rad = (lat * Math.PI) / 180;
  const x = ((lng + 180) / 360) * n, y = ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n;
  const x0 = Math.floor(x) - 2, y0 = Math.floor(y) - 2;
  return (
    <div role="group" aria-label="Plan du quartier du cabinet Skin Glow à Chêne-Bourg" className="relative aspect-[4/4.4] w-full overflow-hidden rounded-[1.15rem] bg-bg-soft">
      <div aria-hidden="true" className="absolute left-1/2 top-1/2 grid" style={{ width: SIZE * COLS, gridTemplateColumns: `repeat(${COLS}, ${SIZE}px)`, transform: `translate(${-(x - x0) * SIZE}px, ${-(y - y0) * SIZE}px)`, filter: "grayscale(1) sepia(.22) brightness(1.06) contrast(.86)" }}>
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`https://tile.openstreetmap.org/${z}/${x0 + (i % COLS)}/${y0 + Math.floor(i / COLS)}.png`} alt="" loading="lazy" width={SIZE} height={SIZE} className="block max-w-none" style={{ width: SIZE, height: SIZE }} />
        ))}
      </div>
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={exact ? { width: 24, height: 24, background: "#45220f", boxShadow: "0 0 0 7px rgba(255,255,255,.95), 0 10px 24px rgba(69,34,15,.45)" } : { width: 170, height: 170, background: "rgba(69,34,15,.13)", boxShadow: "inset 0 0 0 1.5px rgba(69,34,15,.5)" }} />
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="absolute bottom-0 right-0 rounded-tl-lg bg-bg/90 px-2.5 py-1 text-[0.6875rem] text-muted">© OpenStreetMap</a>
    </div>
  );
}
