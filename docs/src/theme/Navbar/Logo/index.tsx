import React, {type ReactNode} from 'react';
import {translate} from '@docusaurus/Translate';
import Logo from '@theme/Logo';

import styles from './styles.module.css';

export default function NavbarLogo(): ReactNode {
  const homeLabel = translate({
    message: 'Back to main page',
    id: 'theme.navbar.homeLink.ariaLabel',
    description: 'The ARIA label for the link back to the main arr page',
  });

  return (
    <div className={styles.navbarBrandWrapper}>
      <a
        className={styles.homeLink}
        href="/"
        aria-label={homeLabel}
        title={homeLabel}>
        <svg
          aria-hidden="true"
          className={styles.homeIcon}
          focusable="false"
          viewBox="0 0 24 24">
          <path
            d="M15 5.5 8.5 12l6.5 6.5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.25"
          />
        </svg>
      </a>
      <Logo
        className="navbar__brand"
        imageClassName="navbar__logo"
        titleClassName="navbar__title text--truncate"
      />
    </div>
  );
}
