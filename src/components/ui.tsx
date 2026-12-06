// Pixel UI building blocks. Styles live in index.css under "Components".
import type { ReactNode } from 'react';
import { navigate } from '../lib/router';

/** Small pixel lightning bolt for the wordmark. Original art. */
function BoltGlyph() {
  return (
    <svg className="wordmark-bolt" viewBox="0 0 10 16" aria-hidden shapeRendering="crispEdges">
      <polygon points="6,0 1,9 4,9 2,16 9,6 6,6 8,0" fill="currentColor" />
    </svg>
  );
}

/** The original wordmark: pixel type with a lightning accent on a stone slab. */
export function Wordmark({ size = 'large' }: { size?: 'large' | 'small' }) {
  return (
    <div className={`wordmark wordmark-${size}`}>
      <span className="pixel wordmark-top">TYRANITAR'S</span>
      <span className="pixel wordmark-main">
        DRAFT<BoltGlyph />CLUB
      </span>
    </div>
  );
}

/** A page heading carved into a stone slab. */
export function Plaque({ children, as: Tag = 'h1' }: { children: ReactNode; as?: 'h1' | 'h2' }) {
  return (
    <div className="plaque">
      <Tag className="pixel plaque-text">{children}</Tag>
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

/** Game-style menu: a ▶ cursor marks the hovered or focused item.
 *  `onPoint` fires when an item is hovered or focused (Tyranitar comments on it). */
export function Menu({ items, label }: {
  label: string;
  items: { label: ReactNode; hint?: ReactNode; onSelect: () => void; onPoint?: () => void }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="gb-menu">
        {items.map((it, i) => (
          <li key={i}>
            <button type="button" className="gb-menu-item" onClick={it.onSelect} onMouseEnter={it.onPoint} onFocus={it.onPoint}>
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
