import Image from "next/image";

interface BrandLogoProps {
  size?: number;
  alt?: string;
  className?: string;
}

export function BrandLogo({
  size = 32,
  alt = "Quovra",
  className = "rounded-xl",
}: BrandLogoProps) {
  return (
    <Image
      src="/icon.svg"
      alt={alt}
      width={size}
      height={size}
      priority={size >= 32}
      className={className}
    />
  );
}
