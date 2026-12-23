import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { activate, login } from "@/app/admin/actions";
import { Form } from "@/components/admin/ui";
import { adminRow, isAdmin, sha } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connexion", robots: { index: false }, referrer: "no-referrer" };

export default async function Connexion({ searchParams }: PageProps<"/admin/connexion">) {
  if (await isAdmin()) redirect("/admin");
  const code = String((await searchParams).activation ?? "");
  const row = code ? await adminRow() : null;
  const first = Boolean(row?.activation_hash && row.activation_hash === sha(code));
  return (
    <main className="grid min-h-svh place-items-center p-5">
      <div className="up w-full max-w-md p-8 sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="Skin Glow Geneva" className="mx-auto w-52" />
        <h1 className="t3 mt-9 text-center">{first ? "Choisissez votre mot de passe" : "Administration"}</h1>
        <Form action={first ? activate : login} submit={first ? "Créer mon accès" : "Se connecter"} className="mt-6 grid gap-5">
          {first && <input type="hidden" name="code" value={code} />}
          <label><span className="label">Mot de passe</span><input className="field" type="password" name="password" required autoComplete={first ? "new-password" : "current-password"} /></label>
          {first && <label><span className="label">Encore une fois</span><input className="field" type="password" name="again" required autoComplete="new-password" /></label>}
        </Form>
      </div>
    </main>
  );
}
