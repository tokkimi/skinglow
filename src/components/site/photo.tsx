import Image from "next/image";

/** Photo recadrée au format voulu, avec un étalonnage commun à toute la série. */
export function Photo({ src, pos, alt = "", sizes, className = "", eager }: { src: string; pos?: string; alt?: string; sizes: string; className?: string; eager?: boolean }) {
  return <Image src={src} alt={alt} width={1100} height={1400} sizes={sizes} quality={90} draggable={false} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} style={{ objectPosition: pos }} className={`photo object-cover ${className}`} />;
}
