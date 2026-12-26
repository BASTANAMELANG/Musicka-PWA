import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkImageProps {
  src: string;
  alt: string;
  className?: string;
  accentColor?: string;
  loading?: 'lazy' | 'eager';
}

export const ArtworkImage: React.FC<ArtworkImageProps> = ({
  src,
  alt,
  className = '',
  accentColor = '#E11D48',
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-[#18181D] text-zinc-400 ${className}`}
        style={{
          background: `radial-gradient(circle at 30% 25%, ${accentColor}38, #121216 70%)`,
        }}
        role="img"
        aria-label={alt}
      >
        <Disc3 className="h-1/3 w-1/3 max-h-10 max-w-10 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover bg-[#18181D] ${className}`}
    />
  );
};
