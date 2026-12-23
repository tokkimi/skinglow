"use client";

/** Skin Scanner : photo guidée, zones repérées sur le visage, puis les soins du cabinet qui y répondent. */
import Link from "next/link";
import * as React from "react";
import { FaceMeshOverlay } from "./scan/face-mesh-overlay";
import { FaceScanCapture } from "./scan/face-scan-capture";
import { FaceScanMarkerOverlay } from "./scan/face-scan-marker-overlay";
import { Check, ShieldCheck } from "lucide-react";
import { CameraIcon } from "./site/icons";
import { Photo } from "./site/photo";
import { SkinScoreRing } from "./scan/skin-score";
import { SCAN as t } from "@/content/skin-scan";
import type { FaceLandmarkPoint } from "@/lib/face-mesh/faceMesh.types";
import { moduleToZoneResults, zonesForModules } from "@/lib/face-mesh/faceMesh.utils";
import { detectFaceScanMarkers, type FaceScanMarker } from "@/lib/face-mesh/faceScanMarkers";
import { recommend } from "@/lib/recommend";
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

export function SkinScanner({ visible }: { visible: string[] }) {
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
    return <section ref={top} className="wrap scroll-mt-20 pb-24 pt-8 lg:pt-14">{input}<Result a={analysis} shot={shot} markers={markers} visible={visible} again={() => setPhase("camera")} /></section>;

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
            <div className="up relative mx-auto grid size-48 place-items-center !rounded-full"><div className="in grid size-36 place-items-center !rounded-full">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.svg" alt="" width={353} height={119} className="h-auto w-[6.5rem]" /></div><span className="absolute inset-5 animate-spin rounded-full border-2 border-transparent border-t-cocoa" /></div>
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

function Result({ a, shot, markers, visible, again }: { a: SkinAnalysis; shot: Shot; markers: FaceScanMarker[]; visible: string[]; again: () => void }) {
  const list = React.useMemo(() => MODULES.map((id) => a.modules.find((m) => m.id === id)!).filter(Boolean).sort((x, y) => Number(y.flagged) - Number(x.flagged) || y.score - x.score), [a]);
  const reco = React.useMemo(() => recommend(a, visible), [a, visible]);
  const [id, setId] = React.useState(list[0].id);
  const [chosen, setChosen] = React.useState<string[]>([]);
  const m = list.find((x) => x.id === id)!;
  const copy = t.modules[m.id];
  const noter = () => { try { sessionStorage.setItem("sg-scan", reco.flagged.slice(0, 5).map((x) => t.modules[x.id].name.toLowerCase()).join(", ")); } catch {} };
  const href = `/rendez-vous${chosen.length ? `?soins=${chosen.join(",")}` : ""}`;

  return (
    <>
      <div className="grid items-center gap-9 lg:grid-cols-[26rem_1fr] lg:gap-16">
        <div className="up p-3"><Face shot={shot} markers={markers} modules={a.modules.filter((x) => x.flagged)} className="aspect-square rounded-[1.15rem]" /></div>
        <div>
          <div className="flex items-center gap-6">
            <h1 className="t1 ">Votre bilan peau</h1>
            <SkinScoreRing score={a.overallScore} size={92} />
          </div>
          <p className="lead mt-5 !max-w-xl">{a.summary || (a.overallScore >= 75 ? t.summaryGood : a.overallScore >= 50 ? t.summaryOk : t.summaryAttention)}</p>
          {a.skinType && <p className="mt-4"><span className="font-medium">{t.skinTypes[a.skinType]}</span> <span className="text-muted">en apparence, à confirmer en cabine</span></p>}
          <button type="button" onClick={again} className="btn btn-sm mt-6">Refaire une photo</button>
        </div>
      </div>
      {a.referral && <div className="mt-9 rounded-[1.25rem] border border-danger/40 p-6"><h2 className="font-medium text-danger">{t.medicalReferralTitle}</h2><p className="mt-1 text-ink-soft">{a.referral}</p></div>}

      <h2 className="t2 mt-20">Point par point</h2>
      <div className="mt-8 grid gap-9 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div className="grid auto-rows-fr grid-cols-2 gap-4 self-start sm:grid-cols-3 lg:grid-cols-2">
          {list.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className="pick min-h-[4.75rem] !flex-col !items-start !justify-center px-4 py-3 !text-left">
              <span className=" font-medium">{t.modules[x.id].name}</span>
              <span className={`mt-1 text-sm ${x.flagged && x.severity === "attention" ? "text-cocoa" : "text-muted"}`}>{etat(x)}</span>
            </button>
          ))}
        </div>
        <div className="up self-start p-6 sm:p-8" aria-live="polite">
          {m.flagged && <Face shot={shot} markers={markers} modules={[m]} only={m.id} className="mb-6 aspect-[4/3] rounded-[1.15rem]" />}
          <h3 className="t3 !text-[1.375rem]">{copy.name}</h3>
          <p className="mt-2 text-ink-soft">{!m.observable ? t.moduleNotAssessable : m.note || (m.flagged ? t.modulePriorityFallback : t.noConcern)}</p>
          {m.observable && <span className="in mt-5 block h-3.5 !rounded-full p-[3px]" role="img" aria-label={`${100 - Math.round((m.score / 9) * 100)} sur 100`}><span className="block h-full rounded-full bg-cocoa" style={{ width: `${Math.max(6, 100 - (m.score / 9) * 100)}%` }} /></span>}
          <h4 className="mt-7 font-medium">Vos gestes au quotidien</h4>
          <ul className="mt-1 text-ink-soft">{t.dailyActions[m.id].map((x) => <li key={x} className="border-b border-line py-3 last:border-0">{x}</li>)}</ul>
        </div>
      </div>

      <h2 className="t2 mt-20">{reco.avis ? "Un avis d’abord" : "Les soins qui vous correspondent"}</h2>
      {reco.avis && <p className="lead mt-4">Mieux vaut montrer ce point à un dermatologue avant un soin esthétique. Skin Glow reste disponible pour en parler avec vous.</p>}
      {reco.calme && !reco.avis && <p className="lead mt-4">Votre peau montre des signes de sensibilité. On l’apaise d’abord : peeling, lame et aiguilles attendront.</p>}
      {!reco.flagged.length && !reco.avis && <p className="lead mt-4">Votre peau est en bel équilibre. Un soin d’entretien suffit à garder son éclat.</p>}
      <ul className="mt-9 grid gap-7 md:grid-cols-2">
        {reco.soins.map(({ soin, pour }) => {
          const on = chosen.includes(soin.id);
          return (
            <li key={soin.id} className="up flex flex-col p-3 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-5">
              <Photo src={soin.image} pos={soin.pos} sizes="(min-width: 640px) 10rem, 90vw" className="aspect-[4/2.6] w-full rounded-[1.15rem] sm:aspect-auto sm:h-full" />
              <div className="flex flex-col p-3 sm:pl-0">
                <h3 className="t3">{soin.nom}</h3>
                <p className="mb-4 mt-2  text-ink-soft">{pour.length ? `Pour ${pour.slice(0, 3).map((x) => t.modules[x.id].name.toLowerCase()).join(", ")}. ` : ""}{soin.court}</p>
                <button type="button" aria-pressed={on} onClick={() => setChosen(on ? chosen.filter((x) => x !== soin.id) : [...chosen, soin.id])} className="pick mt-auto h-12 !rounded-full text-[0.8125rem]">{on ? "Ajouté à ma demande" : "Ajouter à ma demande"}</button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-10 flex flex-col gap-4 sm:flex-row"><Link href={href} onClick={noter} className="btn btn-primary">{chosen.length ? "Continuer vers le rendez-vous" : "Prendre rendez-vous"}</Link><Link href="/soins" className="btn">Voir tous les soins</Link></div>
      <p className="small mt-8 max-w-2xl">Ce bilan est une lecture cosmétique faite à partir d’une seule photo. Il est confirmé en cabine et ne remplace pas un avis médical.</p>
    </>
  );
}
