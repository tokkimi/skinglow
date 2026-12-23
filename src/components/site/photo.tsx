import Image from "next/image";

/** Photo recadrée au format voulu, avec un étalonnage commun à toute la série. */
export function Photo({ src, pos, alt = "", sizes, className = "", eager }: { src: string; pos?: string; alt?: string; sizes: string; className?: string; eager?: boolean }) {
  // Un produit détouré se montre en entier, sur blanc, sans étalonnage.
  const produit = src.startsWith("/produits/");
  return <Image src={src} alt={alt} width={1100} height={1400} sizes={sizes} quality={90} draggable={false} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} style={{ objectPosition: pos }} className={`${produit ? "bg-white object-contain" : `${src.startsWith("/") ? "" : "photo"} object-cover`} ${className}`} />;
}
