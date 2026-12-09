import type { ReactNode } from 'react';
import cn from 'classnames';

import style from 'src/styles/components/FormCard.module.scss';

type FormCardProps = {
  /** The heading above the form. Give `id` to link to it. */
  title: string;
  id?: string;
  className?: string;
  children: ReactNode;
};

/** A form on a cream card with its heading, so it stands out from the text around it. */
export default function FormCard({ title, id, className, children }: FormCardProps) {
  return (
    <section className={cn(style.card, className)}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}
