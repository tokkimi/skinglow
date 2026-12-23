/** Aperçu du Skin Scanner : un exemple de résultat, posé en relief. */
export function ScanPanel() {
  const rows = [["Éclat", 72], ["Hydratation", 58], ["Pores", 81]] as const;
  return (
    <figure className="mx-auto w-full max-w-[24rem] rounded-[2.75rem] bg-bg p-4 lg:max-w-[27rem]" style={{ boxShadow: "18px 22px 54px var(--dark), -16px -16px 40px #fff" }}>
      <div className="overflow-hidden rounded-[2rem]" style={{ background: "#fdf6ef" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/scan-portrait.webp" alt="Visage de profil avec les points repérés par le Skin Scanner" loading="lazy" width={900} height={1099} className="aspect-[1/1.05] w-full object-cover object-top" />
      </div>
      <figcaption className="px-3 pb-3 pt-6">
        {rows.map(([n, v]) => (
          <div key={n} className="mb-4 grid grid-cols-[6.5rem_1fr] items-center gap-4">
            <span className="text-[0.9375rem]">{n}</span>
            <span className="in block h-3 !rounded-full p-[3px]"><span className="block h-full rounded-full bg-cocoa" style={{ width: `${v}%` }} /></span>
          </div>
        ))}
        <p className="small">Exemple de résultat</p>
      </figcaption>
    </figure>
  );
}
