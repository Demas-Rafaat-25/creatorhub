import Image from "next/image";

interface HeroImageProps {
  src: string;
  alt: string;
  /** Mark the ONE above-the-fold (LCP) image of the page. Never set it on more than one image. */
  priority?: boolean;
  /** Override only if the hero is not full width of the page container. */
  sizes?: string;
}

export function HeroImage({
  src,
  alt,
  priority = false,
  sizes = "(max-width: 1024px) 100vw, 1024px",
}: HeroImageProps) {
  return (
    // Fixed height + `fill`: the box is reserved before the image arrives, so no layout shift (CLS)
    <div className="relative h-[400px] w-full overflow-hidden rounded-xl">
      <Image
        src={src}
        alt={alt}
        fill
        // Next.js 16 deprecated the `priority` prop. `preload` + `fetchPriority="high"`
        // is the replacement: it preloads the asset and asks the browser to fetch it first.
        preload={priority}
        fetchPriority={priority ? "high" : undefined}
        sizes={sizes}
        className="object-cover"
      />
    </div>
  );
}
