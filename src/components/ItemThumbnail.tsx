import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ItemThumbnailProps {
  src?: string;
  alt: string;
  category: string;
  className?: string;
}

export const ItemThumbnail: React.FC<ItemThumbnailProps> = ({
  src,
  alt,
  category,
  className = 'aspect-[4/3] w-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center rounded-lg border border-[#D5E0D7] bg-gradient-to-br from-[#E3EAE4] via-[#EDF2EE] to-[#F2F5F2] px-4 text-center text-[#4A5D52]`}
      >
        <Package
          className="h-7 w-7 text-[#15803D] transition-transform duration-300 group-hover:scale-110"
          aria-hidden="true"
        />
        <span className="mt-2 text-xs font-semibold text-[#13221A]">{category}</span>
        <span className="mt-0.5 text-[11px] text-[#4A5D52]">Text-matched report (no photo)</span>
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden rounded-lg border border-[#D5E0D7] bg-[#E3EAE4]`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
      />
    </div>
  );
};
