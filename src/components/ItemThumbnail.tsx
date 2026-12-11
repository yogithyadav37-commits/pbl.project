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
        className={`${className} flex flex-col items-center justify-center rounded-lg border border-[#253875] bg-gradient-to-br from-[#16234D] via-[#0F1836] to-[#26193A] px-4 text-center text-slate-300`}
      >
        <Package
          className="h-7 w-7 text-[#38BDF8] transition-transform duration-300 group-hover:scale-110"
          aria-hidden="true"
        />
        <span className="mt-2 text-xs font-semibold text-white">{category}</span>
        <span className="mt-0.5 text-[11px] text-slate-400">Text-matched report (no photo)</span>
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden rounded-lg border border-[#22336B] bg-[#0B122B]`}>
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
