'use client';

import React, { useCallback, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import cn from 'classnames';

import logo from 'public/images/logo/logo-horizontal.svg';
import style from 'src/styles/components/Header.module.scss';
import MenuIcon from 'src/components/icons/MenuIcon';

import info from 'data/info.json';
import Navigation from './Navigation';

type HeaderProps = {
  className?: string;
};

const Header = ({ className }: HeaderProps) => {
  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) {
      menuButton.current?.focus();
    }
  }, []);

  return (
    <header className={cn(className, style.headerWrapper)}>
      <div className={style.header}>
        <Link className={style.homelink} href="/">
          <Image className={style.logo} src={logo} alt={`${info.name} – til forsiden`} loading="eager" />
        </Link>
        <Navigation id="site-navigation" isOpen={isMenuOpen} onClose={closeMenu} />
        <button
          ref={menuButton}
          type="button"
          className={style.menuButton}
          aria-label="Meny"
          aria-expanded={isMenuOpen}
          aria-controls="site-navigation"
          onClick={(event) => {
            setMenuOpen(!isMenuOpen);
            event.stopPropagation();
          }}
        >
          <MenuIcon className={style.menuIcon} />
        </button>
      </div>
    </header>
  );
};

export default Header;
