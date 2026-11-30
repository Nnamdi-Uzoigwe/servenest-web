import Image from "next/image";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { cloudinaryThumb } from "@/lib/cloudinary";
import type { CatalogImage, IconKey } from "@/lib/types";

interface CatalogThumbProps {
  image?: CatalogImage;
  iconKey: IconKey;
  size?: number;
}

// The photo if there is one, otherwise the category icon on champagne
export function CatalogThumb({ image, iconKey, size = 40 }: CatalogThumbProps) {
  if (image) {
    return (
      <Image
        src={cloudinaryThumb(image.url, size * 2)}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-control object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className="grid shrink-0 place-items-center rounded-control bg-champagne text-ink"
      style={{ width: size, height: size }}
    >
      <CategoryIcon iconKey={iconKey} className="size-5" />
    </span>
  );
}