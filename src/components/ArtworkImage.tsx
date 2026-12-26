import React, { useEffect, useState } from 'react';

interface ArtworkImageProps {
  src: string;
  alt: string;
  className?: string;
  accentColor?: string;
  loading?: 'lazy' | 'eager';
}

const FALLBACK_ARTWORK = '/icon.png';

export const ArtworkImage: React.FC<ArtworkImageProps> = ({
  src,
  alt,
  className = '',
  loading = 'lazy',
}) => {
  const [imgSrc, setImgSrc] = useState(src || FALLBACK_ARTWORK);

  useEffect(() => {
    setImgSrc(src || FALLBACK_ARTWORK);
  }, [src]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== FALLBACK_ARTWORK) {
          setImgSrc(FALLBACK_ARTWORK);
        }
      }}
      className={`object-cover bg-[#18181D] ${className}`}
    />
  );
};
