import { ContactForm, HoursForm, LegalForm, MessagesForm, PasswordForm } from "@/components/admin/forms";
import { disconnectGoogle } from "@/app/admin/actions";
import { canGoogle, googleConnected } from "@/lib/google";
import { canMail } from "@/lib/mail";
import { WhatsappForm } from "@/components/admin/whatsapp-form";
import { etatWhatsapp } from "@/lib/whatsapp";
import { readSettings } from "@/lib/settings";

const RETOUR: Record<string, string> = { ok: "Google Agenda est connecté. Vos prochains rendez-vous viennent d’y être ajoutés.", refus: "La connexion a été interrompue. Réessayez.", erreur: "Google n’a pas accepté la connexion. Réessayez.", indisponible: "La connexion à Google n’est pas encore activée sur ce site." };

export default async function Reglages({ searchParams }: PageProps<"/admin/reglages">) {
  const [s, linked, q, wa] = await Promise.all([readSettings(), googleConnected(), searchParams, etatWhatsapp()]);
  const etat = (ok: boolean) => <span className={`whitespace-nowrap ${ok ? "text-success" : "text-muted"}`}>{ok ? "Branché" : "À brancher"}</span>;
  const box = (title: string, note: string, form: React.ReactNode) => <section className="up min-w-0 self-start p-6 sm:p-8"><h2 className="t3">{title}</h2><p className="small mb-6 mt-1.5">{note}</p>{form}</section>;
  return (
    <>
      <h1 className="t2">Réglages</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {box("Adresse et contact", "Le plan du site se recale tout seul sur l’adresse.", <ContactForm s={s} />)}
        {box("Horaires", "Le dernier soin se termine toujours avant la fin de journée. Le site suit dès l’enregistrement, et les pauses s’affichent dans Google Agenda.", <HoursForm s={s} />)}
        {box("Google Agenda", "Chaque rendez-vous pris, déplacé ou annulé se met à jour dans votre agenda. Ce que vous y notez comme « Occupé » bloque les créneaux du site.", <>
          {q.google && RETOUR[String(q.google)] && <p role="status" className="mb-4">{RETOUR[String(q.google)]}</p>}
          {linked ? <form action={disconnectGoogle} className="flex flex-wrap items-center gap-4"><span className="text-success">Agenda connecté</span><button className="btn btn-xs">Déconnecter</button></form>
            : canGoogle() ? <a href="/api/google/connecter" className="btn btn-primary btn-sm">Connecter mon Google Agenda</a>
            : <p className="text-muted">Le bouton de connexion apparaîtra ici une fois l’accès Google activé.</p>}
          <dl className="mt-7 border-t border-line text-[0.8125rem]">
            <div className="flex justify-between py-3"><dt>Rappels automatiques par e-mail</dt><dd>{etat(canMail())}</dd></div>
            <div className="flex justify-between py-3"><dt>Rappels automatiques sur WhatsApp</dt><dd>{etat(wa.etat === "pret")}</dd></div>
          </dl>
          <p className="small">Chaque rendez-vous a aussi un bouton Rappel : le message est déjà écrit, vous l’envoyez sur WhatsApp ou par e-mail.</p>
        </>)}
        {box("WhatsApp automatique", "Pour les clientes qui ont choisi WhatsApp. Les messages partent de votre numéro, et leurs réponses arrivent dans votre appli.", <WhatsappForm etat={wa.etat} from={wa.from} />)}
        {box("Messages aux clientes", "Ces e-mails partent à la confirmation d’un rendez-vous, puis la veille.", <MessagesForm s={s} />)}
        <div className="grid min-w-0 gap-6 self-start">
          {box("Facturation et mentions légales", "Ces informations figurent sur les factures et dans les mentions légales.", <LegalForm s={s} />)}
          {box("Mot de passe", "Au moins 10 caractères. Le changer déconnecte les autres appareils.", <PasswordForm />)}
        </div>
      </div>
    </>
  );
}
