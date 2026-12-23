import type { Metadata } from "next";
import { Visit } from "@/components/site/visit";
import { address, publicData, whatsapp } from "@/lib/settings";
import { byToken, visitData } from "@/lib/visit";

export const metadata: Metadata = { title: "Mon rendez-vous", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function Rdv({ params }: PageProps<"/rdv/[token]">) {
  const a = await byToken(decodeURIComponent((await params).token)), { settings } = await publicData();
  return (
    <section className="wrap pb-24 pt-10">
      <div className="up mx-auto max-w-[32rem] p-6 sm:p-9">
        <h1 className="t2 text-center">{a ? "Mon rendez-vous" : "Lien non reconnu"}</h1>
        {a ? <><Visit v={visitData(a)} whatsapp={whatsapp(settings, "Bonjour, ")} /><address className="mt-6 border-t border-line pt-5 text-center not-italic text-ink-soft">Skin Glow Geneva<br />{address(settings)}</address></>
          : <p className="mt-4 text-center text-ink-soft">Vérifiez que l’adresse est complète, ou <a className="link" href={whatsapp(settings, "Bonjour, ")}>écrivez-nous</a>.</p>}
      </div>
    </section>
  );
}
