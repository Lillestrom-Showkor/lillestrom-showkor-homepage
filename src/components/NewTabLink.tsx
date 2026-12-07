import type { ReactNode } from 'react';

type Props = {
  href: string;
  className?: string;
  children: ReactNode;
};

/** A link that opens in a new tab, and says so to screen readers. */
const NewTabLink = ({ href, className, children }: Props) => (
  <a href={href} className={className} target="_blank" rel="noopener noreferrer">
    {children}
    <span className="visually-hidden"> (åpnes i ny fane)</span>
  </a>
);

export default NewTabLink;
