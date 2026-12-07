'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import cn from 'classnames';

import logo from 'public/images/logo/flower.svg';
import style from 'src/styles/components/Navigation.module.scss';
import CloseIcon from 'src/components/icons/CloseIcon';
import { usePathname } from 'next/navigation';
import { navCurrent } from 'src/lib/navigation';

type NavItemProps = {
  path: string;
  /** Where the pages under the item live, when not under `path` alone, like posts under Aktuelt. */
  sections?: string[];
  title: string;
  currentPath: string | null;
  onClose?: () => void;
};

const NavItem = ({ path, sections, title, currentPath, onClose }: NavItemProps) => (
  <li className={style.item}>
    {/* Closing matters for the current page's link, which doesn't load a new page. */}
    <Link
      href={path}
      aria-current={navCurrent(path, currentPath, sections)}
      data-label={title}
      onClick={() => onClose?.()}
    >
      {title}
    </Link>
  </li>
);

type NavigationProps = {
  id?: string;
  className?: string;
  isOpen: boolean;
  /** Called to close the menu. `restoreFocus` asks for focus to go back to the button that opened it. */
  onClose?: (restoreFocus?: boolean) => void;
};

export const Navigation = ({ id, className, isOpen, onClose }: NavigationProps) => {
  const currentPath = usePathname();
  const root = useRef<HTMLElement>(null);

  // On phones the menu covers the page: move focus into it when it opens.
  useEffect(() => {
    if (isOpen) {
      root.current?.querySelector<HTMLElement>('a, button')?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onClick = (event: MouseEvent) => {
      if (root.current != null && !root.current.contains(event.target as Node)) {
        onClose?.();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose?.(true);
      }
    };
    // Moving focus anywhere but the menu or its button (by tabbing, say) closes it, so focus doesn't land
    // on links hidden behind it.
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (!root.current?.contains(target) && target.getAttribute('aria-controls') !== id) {
        onClose?.();
      }
    };

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [id, isOpen, onClose]);

  return (
    <nav id={id} ref={root} className={cn(className, style.navigation, isOpen && style.open)}>
      {/* Decorative: the logo in the header already names the site. */}
      <Image className={style.navtitle} src={logo} alt="" width={64} />
      <ul className={style.menu}>
        <NavItem path="/" currentPath={currentPath} title={'Hjem'} onClose={onClose} />
        <NavItem
          path="/aktuelt"
          sections={['/aktuelt', '/posts']}
          currentPath={currentPath}
          title={'Aktuelt'}
          onClose={onClose}
        />
        <NavItem path="/arrangementer" currentPath={currentPath} title={'Arrangementer'} onClose={onClose} />
        <NavItem path="/kontakt" currentPath={currentPath} title={'Kontakt'} onClose={onClose} />
        <NavItem path="/opptak" currentPath={currentPath} title={'Opptak'} onClose={onClose} />
      </ul>
      <button type="button" className={style.close} aria-label="Lukk meny" onClick={() => onClose?.(true)}>
        <CloseIcon />
      </button>
    </nav>
  );
};

export default Navigation;
