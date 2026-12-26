"use client";

/** Skin Scanner : photo guidée, zones repérées sur le visage, puis les soins du cabinet qui y répondent. */
import Link from "next/link";
import * as React from "react";
import { FaceMeshOverlay } from "./scan/face-mesh-overlay";
import { FaceScanCapture } from "./scan/face-scan-capture";
import { FaceScanMarkerOverlay } from "./scan/face-scan-marker-overlay";
import { Check, ShieldCheck } from "lucide-react";
import { BookLink } from "./site/book-link";
import { Price } from "./site/price";
import { Ligne, Total } from "./site/total";
import { Arrow, CameraIcon, Close, Heart } from "./site/icons";
import { MAX_CART, SoinLink, useSoins } from "./site/soins-provider";
import { chf } from "@/lib/dates";
import type { SoinPublic } from "@/lib/settings";
import { Photo } from "./site/photo";
import { SkinScoreRing } from "./scan/skin-score";
import { SCAN as t } from "@/content/skin-scan";
import type { FaceLandmarkPoint } from "@/lib/face-mesh/faceMesh.types";
import { moduleToZoneResults, zonesForModules } from "@/lib/face-mesh/faceMesh.utils";
import { detectFaceScanMarkers, type FaceScanMarker } from "@/lib/face-mesh/faceScanMarkers";
import { cureConseillee, recommend } from "@/lib/recommend";
import { MODULES, type ModuleFinding, type SkinAnalysis } from "@/lib/skin/engine";

type Size = { width: number; height: number };
type Shot = { url: string; landmarks: FaceLandmarkPoint[]; size: Size; mirrored: boolean };
type Phase = "accueil" | "camera" | "lecture" | "resultat" | "souci";
type Souci = { titre: string; texte: string };

const image = (src: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });

async function upload(url: string) {
  const i = await image(url), k = Math.min(1, 1280 / Math.max(i.naturalWidth, i.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
  c.getContext("2d")?.drawImage(i, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.9);
}

async function locate(url: string) {
  const i = await image(url);
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks("/face-model/wasm");
  const make = (delegate: "GPU" | "CPU") => FaceLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: "/face-model/face_landmarker.task", delegate }, runningMode: "IMAGE", numFaces: 1, minFaceDetectionConfidence: 0.55, minFacePresenceConfidence: 0.55 });
  const f = await make("GPU").catch(() => make("CPU"));
  try { return { landmarks: (f.detect(i).faceLandmarks?.[0] ?? []) as FaceLandmarkPoint[], size: { width: i.naturalWidth, height: i.naturalHeight } }; } finally { f.close(); }
}

export function SkinScanner() {
  const [phase, setPhase] = React.useState<Phase>("accueil");
  const [consent, setConsent] = React.useState(false);
  const [step, setStep] = React.useState(0);
  const [souci, setSouci] = React.useState<Souci>({ titre: "", texte: "" });
  const [shot, setShot] = React.useState<Shot | null>(null);
  const [analysis, setAnalysis] = React.useState<SkinAnalysis | null>(null);
  const [markers, setMarkers] = React.useState<FaceScanMarker[]>([]);
  const file = React.useRef<HTMLInputElement>(null);
  const top = React.useRef<HTMLElement>(null);

  React.useEffect(() => { if (phase !== "accueil") top.current?.scrollIntoView({ block: "start" }); }, [phase]);
  React.useEffect(() => {
    if (!shot || !analysis) return;
    let off = false;
    detectFaceScanMarkers({ imageSrc: shot.url, landmarks: shot.landmarks, imageSize: shot.size, modules: analysis.modules, mirrored: shot.mirrored }).then((m) => !off && setMarkers(m)).catch(() => {});
    return () => { off = true; };
  }, [shot, analysis]);

  const stop = (titre: string, texte: string) => { setSouci({ titre, texte }); setPhase("souci"); };
  const run = async (f: File, landmarks?: FaceLandmarkPoint[], size?: Size, mirrored = false) => {
    if (shot) URL.revokeObjectURL(shot.url);
    const url = URL.createObjectURL(f);
    setAnalysis(null); setMarkers([]); setShot(null); setStep(0); setPhase("lecture");
    try {
      let found = landmarks?.length && size ? { landmarks, size } : null;
      found ??= await locate(url).catch(() => null);
      if (!found?.landmarks.length) return stop(t.localizationTitle, t.localizationText);
      setStep(1);
      const body = JSON.stringify({ image: await upload(url), consent: true });
      setStep(2);
      const res = await fetch("/api/skin-scan", { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(70_000) });
      const data = await res.json().catch(() => null);
      if (res.status === 429) return stop("Trop d’analyses en peu de temps", "Patientez quelques minutes, puis reprenez une photo.");
      if (res.status === 422 && data?.error === "low_quality") return stop(t.lowQualityTitle, `${t.lowQualityText} ${(data.issues ?? []).map((i: keyof typeof t.captureIssues) => t.captureIssues[i] ?? "").join(", ").toLowerCase()}.`);
      if (res.status === 422) return stop(t.noFaceTitle, t.noFaceText);
      if (!res.ok || !data?.analysis) return stop(t.errorTitle, t.errorText);
      setShot({ url, ...found, mirrored }); setAnalysis(data.analysis); setPhase("resultat");
    } catch { stop(t.errorTitle, t.errorText); }
  };

  const input = <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void run(f); }} />;

  if (phase === "resultat" && analysis && shot)
    return <section ref={top} className="wrap scroll-mt-20 pb-24 pt-8 lg:pt-14">{input}<Result a={analysis} shot={shot} markers={markers} again={() => setPhase("camera")} /></section>;

  if (phase === "accueil")
    return (
      <section ref={top} className="wrap pb-20 pt-10 lg:pb-28 lg:pt-16">
        <div className="mx-auto max-w-[36rem] text-center"><h1 className="t1">Skin Scanner</h1><p className="lead mx-auto mt-4">Une photo suffit. Le scanner observe treize points de votre peau et vous montre les soins qui y répondent.</p></div>
        <div className="up mx-auto mt-10 flex max-w-[35rem] flex-col items-center gap-6 p-6 sm:p-9">
          <ShieldCheck className="size-8 text-cocoa" strokeWidth={1.1} />
          <div className="text-center"><h2 className="t2 !text-[1.5rem]">Votre consentement</h2><p className="mt-2 text-ink-soft">{t.subtitle}</p></div>
          <ul className="w-full space-y-3 text-ink-soft">
            {[
              "Votre caméra sert à prendre une seule photo, après votre confirmation.",
              "Votre photo est transmise au prestataire d’analyse le temps de la lecture. Le site ne l’enregistre jamais, ni sur disque, ni en base de données.",
              "Vos résultats restent sur votre écran. Le cabinet ne les reçoit que si vous les joignez à une demande de rendez-vous.",
              "Le résultat est une estimation cosmétique à partir d’une photo, pas un diagnostic.",
            ].map((x) => <li key={x} className="flex gap-3"><Check className="mt-1 size-4 shrink-0 text-cocoa" strokeWidth={1.6} />{x}</li>)}
          </ul>
          <label className="in flex w-full cursor-pointer items-start gap-3 p-4"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-[1.1rem] shrink-0 accent-[var(--cocoa)]" />J’accepte l’analyse de ma photo.</label>
          <button type="button" disabled={!consent} onClick={() => setPhase("camera")} className="btn btn-primary w-full"><CameraIcon />Ouvrir la caméra</button>
          <button type="button" className="link disabled:opacity-45" disabled={!consent} onClick={() => file.current?.click()}>Importer une photo</button>
          <p className="small text-center"><Link href="/confidentialite" className="link">Politique de confidentialité</Link></p>
          {input}
        </div>
      </section>
    );

  return (
    <section ref={top} className="wrap scroll-mt-20 pb-24 pt-6">
      {input}
      <div className="mx-auto max-w-[35rem]">
        {phase === "camera" && (
          <FaceScanCapture
            labels={{ start: t.captureTitle, retake: "Relancer la caméra", fallback: "Importer une photo", ...t.position }}
            onCapture={(f, l, s) => void run(f, l, s, true)} onFallbackUpload={() => file.current?.click()}
          />
        )}
        {phase === "lecture" && (
          <div className="py-16 text-center" role="status">
            <div className="up relative mx-auto grid size-48 place-items-center !rounded-full"><div className="in grid size-36 place-items-center !rounded-full">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.svg" alt="" width={1246} height={836} className="h-auto w-[6.75rem]" /></div><span className="absolute inset-5 animate-spin rounded-full border-2 border-transparent border-t-cocoa" /></div>
            <h2 className="t2 mt-10">Lecture de votre peau</h2>
            <p className="lead mx-auto mt-3">{["On repère votre visage.", "On vérifie la lumière et le cadrage.", "Comptez une vingtaine de secondes."][step]}</p>
          </div>
        )}
        {phase === "souci" && (
          <div className="up mt-10 p-8 text-center sm:p-12" role="alert">
            <h2 className="t2">{souci.titre}</h2>
            <p className="lead mx-auto mt-4">{souci.texte}</p>
            <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row"><button type="button" className="btn btn-primary" onClick={() => setPhase("camera")}>Reprendre une photo</button><button type="button" className="btn" onClick={() => file.current?.click()}>Importer une photo</button></div>
          </div>
        )}
      </div>
    </section>
  );
}

function Face({ shot, markers, modules, only, className }: { shot: Shot; markers: FaceScanMarker[]; modules: ModuleFinding[]; only?: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={shot.url} alt="Votre photo" className="absolute inset-0 size-full object-cover" />
      <FaceMeshOverlay landmarks={shot.landmarks} sourceWidth={shot.size.width} sourceHeight={shot.size.height} mirrored={shot.mirrored} activeZones={zonesForModules(modules.map((m) => m.id))} zoneResults={moduleToZoneResults(modules)} showGuideMesh={false} showZoneLines pulse />
      <FaceScanMarkerOverlay markers={markers} sourceWidth={shot.size.width} sourceHeight={shot.size.height} moduleId={only} className="opacity-90" />
    </div>
  );
}

const etat = (m: ModuleFinding) => (!m.observable ? "Non visible" : { low: "Équilibré", medium: "À surveiller", attention: "Priorité" }[m.severity]);

/** Le bilan : une zone par écran, avec ses soins juste dessous. */
function Result({ a, shot, markers, again }: { a: SkinAnalysis; shot: Shot; markers: FaceScanMarker[]; again: () => void }) {
  const { soins } = useSoins();
  const reco = React.useMemo(() => recommend(a, soins), [a, soins]);
  const cure = React.useMemo(() => cureConseillee(reco, soins), [reco, soins]);
  const zones = reco.flagged;
  const calm = React.useMemo(() => MODULES.map((id) => a.modules.find((m) => m.id === id)!).filter((m) => m && !zones.includes(m)), [a, zones]);
  const pages = zones.length + 1;
  // Première zone visible, et combien tiennent à l'écran : 1 sur téléphone, 2 sur tablette, 4 sur ordinateur.
  const [at, setAt] = React.useState(0);
  const [par, setPar] = React.useState(1);
  // Ouverts partout en même temps, pour que les cartes restent alignées.
  const [gestes, setGestes] = React.useState(false);
  const rail = React.useRef<HTMLDivElement>(null);
  const noms = [...zones.map((m) => t.modules[m.id].name), "Le reste de votre peau"];
  const pas = (el: HTMLElement) => (el.children.length > 1 ? (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft : el.clientWidth);
  React.useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const mesure = () => setPar(Math.max(1, Math.floor(el.clientWidth / pas(el) + 0.05)));
    const ro = new ResizeObserver(mesure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const go = (i: number) => { const el = rail.current; if (el) el.scrollTo({ left: Math.max(0, Math.min(pages - 1, i)) * pas(el), behavior: "smooth" }); };
  React.useEffect(() => { try { sessionStorage.setItem("sg-scan", zones.slice(0, 5).map((x) => t.modules[x.id].name.toLowerCase()).join(", ")); } catch {} }, [zones]);

  return (
    <div className="mx-auto max-w-[60rem]">
      <div className="flex items-center justify-center gap-5 text-center">
        <div><h1 className="t2">Votre bilan peau</h1>{a.skinType && <p className="small mt-1">{t.skinTypes[a.skinType]} en apparence</p>}</div>
        <SkinScoreRing score={a.overallScore} size={76} />
      </div>
      <p className="mx-auto mt-4 max-w-[34rem] text-center text-ink-soft">{a.summary || (a.overallScore >= 75 ? t.summaryGood : a.overallScore >= 50 ? t.summaryOk : t.summaryAttention)}</p>
      {a.referral && <div className="mx-auto mt-6 max-w-[34rem] rounded-[1.25rem] border border-danger/40 p-5"><h2 className="font-medium text-danger">{t.medicalReferralTitle}</h2><p className="mt-1 text-ink-soft">{a.referral}</p></div>}
      {reco.calme && !reco.avis && <p className="mx-auto mt-4 max-w-[34rem] text-center text-ink-soft">Votre peau montre des signes de sensibilité : on l’apaise d’abord. Peeling, lame et aiguilles attendront.</p>}

      {/* Le bord de la zone voisine dépasse, et une flèche de chaque côté de la photo y mène. */}
      <div className={`bilan mt-6 ${pages > 1 ? "" : "bilan-seul"}`}>
      {pages > 1 && ([[-1, noms[at - 1], "Zone précédente"], [1, noms[at + par], "Zone suivante"]] as const).map(([d, nom, titre]) => <button key={d} type="button" onClick={() => go(at + d)} disabled={!nom} aria-label={nom ? `${titre} : ${nom}` : titre} className={`bilan-fleche ${d < 0 ? "left-0" : "right-0"}`}><Arrow back={d < 0} /></button>)}
      <div ref={rail} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / pas(e.currentTarget)))} className="zones bilan-rail relative snap-x snap-mandatory" role="group" aria-label="Zones de votre visage">
        {zones.map((m, i) => (
          <section key={m.id} aria-label={t.modules[m.id].name} inert={i < at || i >= at + par} className="up bilan-zone">
            <Face shot={shot} markers={markers} modules={[m]} only={m.id} className="aspect-[4/3.6] w-full rounded-[1.25rem]" />
            <div className="bilan-l pt-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="t2 md:!text-[1.35rem]">{t.modules[m.id].name}</h2><span className="shrink-0 text-[0.8125rem] text-cocoa">{etat(m)}</span></div>
              <span className="in mt-3 block h-3 !rounded-full p-[3px]" role="img" aria-label={`${100 - Math.round((m.score / 9) * 100)} sur 100`}><span className="block h-full rounded-full bg-cocoa" style={{ width: `${Math.max(6, 100 - (m.score / 9) * 100)}%` }} /></span>
            </div>
            <p className="bilan-l pb-5 pt-4 text-ink-soft">{m.note || t.modulePriorityFallback}</p>
            <Remedes m={m} soins={soins} calme={reco.calme} avis={reco.avis} ouvert={gestes} setOuvert={setGestes} />
          </section>
        ))}
        <section aria-label="Le reste de votre peau" inert={pages - 1 >= at + par} className="up bilan-zone">
          <Face shot={shot} markers={[]} modules={[]} className="aspect-[4/3.6] w-full rounded-[1.25rem]" />
          <h2 className="bilan-l t2 pt-5 md:!text-[1.35rem]">{zones.length ? "Le reste de votre peau" : "Une peau en équilibre"}</h2>
          <div className="bilan-l bilan-fin flex flex-col pb-2 pt-2">
            <ul className="flex grow flex-col">{calm.map((m) => <li key={m.id} className="flex grow items-center justify-between gap-4 border-b border-line py-2 last:border-0"><span>{t.modules[m.id].name}</span><span className="text-muted">{etat(m)}</span></li>)}</ul>
            {!zones.length && !reco.avis && reco.soins[0] && <SoinCard id={reco.soins[0].soin.id} />}
          </div>
        </section>
      </div>
      </div>

      {cure && <CureConseillee cure={cure.cure} pour={cure.pour} />}
      <Recap avis={reco.avis} />
      <button type="button" onClick={again} className="link mx-auto mt-8 block text-muted">Refaire une photo</button>
      <p className="small mx-auto mt-4 max-w-[34rem] text-center">Lecture cosmétique faite à partir d’une seule photo. Elle ne remplace pas un avis médical.</p>
    </div>
  );
}

function Gestes({ m }: { m: ModuleFinding }) {
  return <ul className="flex grow flex-col text-[0.8125rem] leading-snug text-ink-soft">{t.dailyActions[m.id].map((x) => <li key={x} className="flex grow items-center border-b border-line py-2.5 last:border-0">{x}</li>)}</ul>;
}

/** Les soins de la zone, posés sur les mêmes lignes d'une carte à l'autre. Un soin seul prend la place de deux, avec sa photo en grand. */
function Remedes({ m, soins, calme, avis, ouvert, setOuvert }: { m: ModuleFinding; soins: SoinPublic[]; calme: boolean; avis: boolean; ouvert: boolean; setOuvert: (v: boolean) => void }) {
  const list = avis ? [] : soins.filter((s) => !s.cure_de && !s.zone_de && s.cible[m.id] && !(calme && s.intensif)).sort((x, y) => (y.cible[m.id] ?? 0) - (x.cible[m.id] ?? 0)).slice(0, 2);
  const titre = "bilan-l bilan-trait pt-4 font-medium";
  if (!list.length) return (
    <div className="bilan-l bilan-trait flex flex-col pb-2 pt-4" style={{ gridRow: "4 / 12" }}>
      <p className="text-ink-soft">{avis ? "Montrez d’abord ce point à un dermatologue. Skin Glow reste disponible pour en parler avec vous." : "Un avis en cabine s’impose avant tout soin sur cette zone."}</p>
      <h3 className="mt-5 font-medium">Mes gestes au quotidien</h3>
      <Gestes m={m} />
    </div>
  );
  return (
    <>
      <h3 className={titre} style={{ gridRow: 4 }}>{list.length > 1 ? "Les soins pour cette zone" : "Le soin pour cette zone"}</h3>
      {list.map((s, i) => <SoinCard key={s.id} id={s.id} ligne={5 + i * 3} seul={list.length < 2} />)}
      <details open={ouvert} onToggle={(e) => setOuvert(e.currentTarget.open)} className="bilan-l pb-2 pt-5" style={{ gridRow: 11 }}><summary className="bilan-trait pt-3 text-[0.8125rem] text-muted"><span className="link">Mes gestes au quotidien</span></summary><Gestes m={m} /></details>
    </>
  );
}

function SoinCard({ id, ligne, seul }: { id: string; ligne?: number; seul?: boolean }) {
  const { soins, wishlist, wish } = useSoins();
  const s = soins.find((x) => x.id === id), on = wishlist.includes(id), l = ligne ? "bilan-l " : "", r = (n: number) => (ligne ? { gridRow: seul ? (n ? 8 + n : "5 / 9") : ligne + n } : undefined);
  if (!s) return null;
  return (
    <>
      <SoinLink id={id} className={`${l}pt-4 ${seul ? "flex flex-col gap-3" : "grid grid-cols-[5.25rem_1fr] items-start gap-4"}`} style={r(0)}>
        <Photo src={s.image} pos={s.pos} sizes={seul ? "20rem" : "6rem"} className={seul ? "h-0 min-h-[9rem] w-full grow rounded-[1rem]" : "aspect-square w-full rounded-[1rem]"} />
        <span><span className="t3 block">{s.nom}</span><span className="small mt-0.5 block">{s.court}</span></span>
      </SoinLink>
      <div className={`${l}pt-2.5`} style={r(1)}><Price s={s} className="text-[0.875rem]" /></div>
      <div className={`${l}pt-3`} style={r(2)}><button type="button" aria-pressed={on} onClick={() => wish(id)} className="btn w-full"><span className={on ? "text-cocoa" : ""}><Heart on={on} /></span>{on ? "Dans ma wishlist" : "Ajouter à ma wishlist"}</button></div>
    </>
  );
}

/** Une cure, quand plusieurs séances ont plus de sens qu'une seule. */
function CureConseillee({ cure: s, pour }: { cure: SoinPublic; pour: ModuleFinding[] }) {
  const { wishlist, wish, soins } = useSoins();
  const on = wishlist.includes(s.id), n = s.cure_de!.seances, base = soins.find((x) => x.id === s.cure_de!.soin);
  return (
    <section className="up mx-auto mb-10 mt-2 max-w-[34rem] p-3">
      <SoinLink id={s.id} tabIndex={-1} aria-hidden className="block overflow-hidden rounded-[1.25rem]"><Photo src={s.image} pos={s.pos} sizes="(min-width: 640px) 32rem, 92vw" className="aspect-[2/1] w-full" /></SoinLink>
      <div className="px-3 pb-4 pt-6 text-center sm:px-6">
        <h2 className="t2 !text-[1.5rem]">Pour aller plus loin, une cure</h2>
        <p className="mt-3 text-ink-soft">{new Intl.ListFormat("fr").format(pour.slice(0, 3).map((m) => t.modules[m.id].name.toLowerCase())).replace(/^./, (c) => c.toUpperCase())} : le résultat se construit sur plusieurs séances.</p>
        <p className="t3 mt-5">{s.nom}</p>
        {s.price != null && <p className="mt-1">{chf(Number(s.promo ?? s.price))} <span className="small">les {n} séances{s.promo != null && base?.price != null ? `, au lieu de ${chf(Number(s.price))}` : ""}</span></p>}
        <div className="mt-5 grid grid-cols-2 gap-3"><button type="button" aria-pressed={on} onClick={() => wish(s.id)} className="btn btn-primary !px-2">{on ? "Cure choisie" : "Choisir la cure"}</button><SoinLink id={s.id} className="btn !px-2">Découvrir</SoinLink></div>
        <p className="small mt-4">{base ? "Elle remplace la séance seule dans votre wishlist. " : ""}Le choix se confirme au cabinet, en regardant votre peau.</p>
      </div>
    </section>
  );
}

/** Tous les soins retenus, réservables en une fois. */
function Recap({ avis }: { avis: boolean }) {
  const { soins, wishlist, wish, ready } = useSoins();
  const list = wishlist.map((id) => soins.find((s) => s.id === id)).filter((s) => s != null);
  if (!ready || avis) return null;
  return (
    <section className="up mx-auto mt-2 max-w-[34rem] p-5 sm:p-8" aria-live="polite">
      <h2 className="t2 text-center !text-[1.5rem]">Ma wishlist</h2>
      {list.length ? (
        <>
          <ul className="mt-4">{list.map((s, i) => <li key={s.id} className="flex items-center gap-4 border-b border-line py-3 last:border-0"><Photo src={s.image} pos={s.pos} sizes="4rem" className="size-14 shrink-0 rounded-[0.9rem]" /><span className="min-w-0 grow"><span className="block">{s.nom}</span>{i < MAX_CART && <Ligne list={list.slice(0, MAX_CART)} i={i} className="mt-0.5 block text-[0.875rem]" />}</span><button type="button" aria-label={`Retirer ${s.nom}`} onClick={() => wish(s.id)} className="grid size-11 shrink-0 place-items-center text-muted hover:text-ink"><Close /></button></li>)}</ul>
          <Total list={list.slice(0, MAX_CART)} className="border-t border-line pt-4" />
          {list.length > MAX_CART && <p className="small mt-3">Un rendez-vous réunit {MAX_CART} soins au maximum : le total compte les {MAX_CART} premiers.</p>}
          <BookLink ids={list.slice(0, MAX_CART).map((s) => s.id)} className="btn btn-primary mt-6 w-full">Prendre rendez-vous</BookLink>
        </>
      ) : <p className="mt-3 text-center text-ink-soft">Ajoutez les soins qui vous plaisent, vous les réserverez ici en une fois.</p>}
    </section>
  );
}
