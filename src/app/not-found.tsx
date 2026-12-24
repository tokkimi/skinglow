import Link from "next/link";
export const metadata = { title: "Page introuvable" };
export default function NotFound() {
  return <main className="wrap grid min-h-svh content-center justify-items-start"><h1 className="t1">Cette page n’existe pas.</h1><Link href="/" className="btn btn-primary mt-8">Revenir à l’accueil</Link></main>;
}
