import { Suspense } from "react";
import { Avis } from "@/components/site/avis";
import { Bubble } from "@/components/site/bubble";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { SoinsProvider } from "@/components/site/soins-provider";
import { Tracker } from "@/components/site/tracker";
import { instagram, publicData, tel, whatsapp } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { settings: s, soins } = await publicData();
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="intro" aria-hidden="true"><img src="/logo.svg" alt="" /></div>
      <a href="#contenu" className="btn btn-sm fixed left-4 top-4 z-[95] -translate-y-24 focus:translate-y-0">Aller au contenu</a>
      <SoinsProvider soins={soins}>
        <Header phone={s.phone} tel={tel(s)} whatsapp={whatsapp(s, "Bonjour, ")} instagram={instagram(s)} />
        <main id="contenu">{children}</main>
        <Avis />
        <Footer />
        <Bubble phone={s.phone} tel={tel(s)} whatsapp={whatsapp(s, "Bonjour, ")} instagram={instagram(s)} />
      </SoinsProvider>
      <Suspense><Tracker /></Suspense>
    </>
  );
}
