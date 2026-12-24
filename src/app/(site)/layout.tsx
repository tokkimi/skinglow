import { Suspense } from "react";
import { Avis } from "@/components/site/avis";
import { Bubble } from "@/components/site/bubble";
import { Cookies } from "@/components/site/cookies";
import { DonneesCabinet } from "@/components/site/donnees";
import { Protege } from "@/components/site/protege";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Intro } from "@/components/site/intro";
import { SoinsProvider } from "@/components/site/soins-provider";
import { Tracker } from "@/components/site/tracker";
import { instagram, publicData, tel, whatsapp } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { settings: s, soins, autres } = await publicData();
  return (
    <>
      <DonneesCabinet />
      <Protege />
      <Intro />
      <a href="#contenu" className="btn btn-sm fixed left-4 top-4 z-[95] -translate-y-24 focus:translate-y-0">Aller au contenu</a>
      <SoinsProvider soins={soins} autres={autres}>
        <Header phone={s.phone} tel={tel(s)} whatsapp={whatsapp(s, "Bonjour, ")} instagram={instagram(s)} />
        <main id="contenu">{children}</main>
        <Avis />
        <Footer />
        <Bubble phone={s.phone} tel={tel(s)} whatsapp={whatsapp(s, "Bonjour, ")} instagram={instagram(s)} />
        <Cookies />
      </SoinsProvider>
      <Suspense><Tracker /></Suspense>
    </>
  );
}
