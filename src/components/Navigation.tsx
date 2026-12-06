import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import cn from 'classnames';

import info from 'data/info.json';
import logo from 'public/images/logo/flower.svg';
import style from 'src/styles/components/Navigation.module.scss';
import CloseIcon from 'src/components/icons/CloseIcon';
import { usePathname } from 'next/navigation';

type NavItemProps = {
  path: string;
  title: string;
  currentPath: string | null;
  onClose?: () => void;
};

const NavItem = ({ path, title, currentPath, onClose }: NavItemProps) => {
  if (path === currentPath) {
    return (
      <li
        className={cn(style.item, style.current)}
        onClick={() => {
          onClose && onClose();
        }}
      >
        {title}
      </li>
    );
  }
  return (
    <li className={style.item}>
      <Link href={path}>{title}</Link>
    </li>
  );
};

type NavigationProps = {
  id?: string;
  className?: string;
  isOpen: boolean;
  onClose?: () => void;
};

export const Navigation = ({ id, className, isOpen, onClose }: NavigationProps) => {
  const currentPath = usePathname();
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const listener = (event) => {
      if (isOpen && root != event.target && root.current != null && !root.current.contains(event.target)) {
        onClose && onClose();
      }
    };

    document.addEventListener('click', listener);

    return () => {
      document.removeEventListener('click', listener);
    };
  });
  return (
    <nav id={id} ref={root} className={cn(className, style.navigation, isOpen && style.open)}>
      <Image className={style.navtitle} src={logo} alt={info.name} width={64} />
      <ul className={style.menu}>
        <NavItem path="/" currentPath={currentPath} title={'Hjem'} onClose={onClose} />
        <NavItem path="/aktuelt" currentPath={currentPath} title={'Aktuelt'} onClose={onClose} />
        <NavItem path="/kontakt" currentPath={currentPath} title={'Kontakt'} onClose={onClose} />
        <NavItem path="/opptak" currentPath={currentPath} title={'Opptak'} onClose={onClose} />
      </ul>
      <button type="button" className={style.close} aria-label="Lukk meny" onClick={() => onClose && onClose()}>
        <CloseIcon />
      </button>
    </nav>
  );
};

export default Navigation;
