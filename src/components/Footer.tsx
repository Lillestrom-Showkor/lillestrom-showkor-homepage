import React from 'react';
import cn from 'classnames';
import Image from 'next/image';

import info from 'data/info.json';
import NewTabLink from 'src/components/NewTabLink';
import CopyrightYear from 'src/components/CopyrightYear';

import style from 'src/styles/components/Footer.module.scss';

type FooterProps = {
  className?: string;
};

type FooterLinkProps = {
  label: string;
  url: string;
  icon: string;
};

// The icons are shown at 1rem (see Footer.module.scss); 32px covers high-density screens.
const FooterLink = ({ label, url, icon }: FooterLinkProps) => (
  <span className={style.footerLink}>
    <NewTabLink href={url}>
      <Image src={icon} alt={''} width={32} height={32} />
      {label}
    </NewTabLink>
  </span>
);

/** Groups digits in threes, as in 922 985 022 and 766 577. */
function groupDigits(number: string): string {
  return number.replace(/(\d{3})(?=\d)/g, '$1 ');
}

const Footer: React.FunctionComponent<FooterProps> = ({ className }: FooterProps) => {
  return (
    <footer className={cn(className, style.footer)}>
      <section className={style.content}>
        <section className={style.basedata}>
          <span>
            {`${String.fromCodePoint(0x000a9)} `}
            <CopyrightYear />
            {` – ${info.name}`}
          </span>
          <span>{`Org. nr.: ${groupDigits(info.orgNumber)}`}</span>
          <span>{`Vipps: ${groupDigits(info.vippsNumber)}`}</span>
        </section>
        <section className={style.socialMedia}>
          {info.socialLinks.map((link) => (
            <FooterLink key={link.url} {...link} />
          ))}
        </section>
        <section className={style.grasrotandelen}>
          {info.supportLinks.map((link) => (
            <FooterLink key={link.url} {...link} />
          ))}
        </section>
      </section>
    </footer>
  );
};

export default Footer;
