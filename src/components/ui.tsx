// Pixel UI building blocks. Styles live in index.css under "Components".
import type { ReactNode } from 'react';
import { navigate } from '../lib/router';

/** The original wordmark: pixel type on a tent-stripe banner with marquee bulbs. */
export function Wordmark({ size = 'large' }: { size?: 'large' | 'small' }) {
  return (
    <div className={`wordmark wordmark-${size}`}>
      <div className="wordmark-banner">
        <span className="pixel wordmark-top">TYRANITAR'S</span>
        <span className="pixel wordmark-main">BATTLE CIRCUS</span>
      </div>
    </div>
  );
}

/** A heading framed by marquee bulbs. */
export function Marquee({ children, as: Tag = 'h1' }: { children: ReactNode; as?: 'h1' | 'h2' }) {
  return (
    <div className="marquee">
      <Tag className="pixel marquee-text">{children}</Tag>
    </div>
  );
}

/** Game Boy text box: thick border, inset rim, light scanlines. */
export function TextBox({ title, children, className = '' }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`gb-box ${className}`}>
      {title && <h2 className="pixel gb-title">{title}</h2>}
      {children}
    </section>
  );
}

type Variant = 'primary' | 'secondary' | 'danger';

/** Chunky pixel-edged button. Give `to` for in-app navigation. */
export function PixelButton({ children, onClick, to, variant = 'secondary', disabled, pressed, type = 'button', className = '' }: {
  children: ReactNode;
  onClick?: () => void;
  to?: string;
  variant?: Variant;
  disabled?: boolean;
  /** For toggle buttons. */
  pressed?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  return (
    <button
      type={type}
      className={`px-btn px-${variant} ${className}`}
      disabled={disabled}
      aria-pressed={pressed}
      onClick={() => (to ? navigate(to) : onClick?.())}
    >
      {children}
    </button>
  );
}

/** Game-style menu: a ▶ cursor marks the hovered or focused item. */
export function Menu({ items, label }: {
  label: string;
  items: { label: ReactNode; hint?: ReactNode; onSelect: () => void }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="gb-menu">
        {items.map((it, i) => (
          <li key={i}>
            <button type="button" className="gb-menu-item" onClick={it.onSelect}>
              <span className="gb-cursor" aria-hidden>▶</span>
              <span className="gb-menu-label">{it.label}</span>
              {it.hint && <span className="gb-menu-hint">{it.hint}</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
