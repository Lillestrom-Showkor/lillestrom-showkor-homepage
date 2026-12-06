import React from 'react';

type IconProps = {
  className?: string;
  direction: 'left' | 'right';
};

const PATHS = {
  left: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z',
  right: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
};

/** Decorative: put it inside a button that has its own label. */
const ChevronIcon = ({ className, direction }: IconProps) => {
  return (
    <svg className={className} focusable="false" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path d={PATHS[direction]}></path>
    </svg>
  );
};

export default ChevronIcon;
