import React from 'react';

interface EqualizerBarsProps {
  playing: boolean;
  className?: string;
}

export const EqualizerBars: React.FC<EqualizerBarsProps> = ({
  playing,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-end gap-[2px] h-3.5 w-3.5 ${playing ? 'eq-playing' : ''} ${className}`}
      aria-hidden="true"
    >
      <span className="eq-bar eq-bar-1 w-[3px] h-full rounded-[1px] bg-[#E11D48] scale-y-[0.45]" />
      <span className="eq-bar eq-bar-2 w-[3px] h-full rounded-[1px] bg-[#E11D48] scale-y-[0.8]" />
      <span className="eq-bar eq-bar-3 w-[3px] h-full rounded-[1px] bg-[#E11D48] scale-y-[0.55]" />
    </span>
  );
};
