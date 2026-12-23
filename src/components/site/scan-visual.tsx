import Image from "next/image";

const ROWS = [["Hydratation", 96], ["Fermeté", 94], ["Pores", 88], ["Taches", 91], ["Rougeurs", 85]] as const;

/** Présentation du Skin Scanner : la peau en gros plan et un exemple de lecture. */
export function ScanVisual({ tall }: { tall?: boolean }) {
  return (
    <figure className="up p-2.5 sm:p-3.5">
      <div className={`scan-visual relative overflow-hidden rounded-[1.3rem] ${tall ? "aspect-[4/5]" : "aspect-[4/5] sm:aspect-[3/2]"}`}>
        <Image src="/scan-analyse.webp" alt="Peau en gros plan dans le cadre d’analyse du Skin Scanner" width={1536} height={1024} sizes={tall ? "(min-width: 1024px) 36rem, 130vw" : "(min-width: 1248px) 73rem, (min-width: 640px) 100vw, 150vw"} className="absolute inset-0 h-full w-full object-cover object-[50%_50%]" />
        <span className="scan-line" aria-hidden="true" />
        <figcaption className={`scan-card ${tall ? "" : "sm:scan-card-wide"}`}>
          <span className="block text-[1.05em]">Analyse de peau</span>
          <span className="block font-title text-[3.4em] leading-none">98<span className="text-[0.6em]">%</span></span>
          <span className="mt-[0.5em] block opacity-90">Exemple de lecture</span>
          <span className="my-[1.1em] block h-px bg-white/60" />
          {ROWS.map(([n, v]) => <span key={n} className="flex justify-between gap-[1em] py-[0.28em]"><span>{n}</span><span className="tabular-nums">{v}%</span></span>)}
        </figcaption>
      </div>
    </figure>
  );
}
