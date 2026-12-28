// CSS that every preview and every copied document contains. PREVIEW_BASE holds the default look of
// a design, PREVIEW_UTILITIES the few utility classes that designs use.
export const PREVIEW_BASE = String.raw`:root[data-lock-gutter]:has(dialog[open]) {
  scrollbar-gutter: stable;
}
body:has(dialog[open]) {
  overflow: hidden;
}
:root {
  color-scheme: dark;
  --text: #f5f5fa;
  --muted: #aaaab9;
  --card: #18181c;
  --soft: #2b2b34;
  --accent: #a18aff;
  --canvas: #0f0f12;
}
:root[data-theme='light'] {
  color-scheme: light;
  --canvas: #f2f2f6;
  --text: #161619;
  --muted: #585862;
  --card: #fff;
  --soft: #e4e4eb;
}
* {
  box-sizing: border-box;
  margin: 0;
}
[hidden] {
  display: none !important;
}
body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  padding: 20px;
  background: var(--canvas);
  color: var(--text);
  font:
    16px/1.5 'Be Vietnam Pro',
    -apple-system,
    'Segoe UI',
    Roboto,
    'Helvetica Neue',
    Arial,
    sans-serif;
  overflow-wrap: anywhere;
}
.panel {
  width: 340px;
  max-width: calc(100vw - 40px);
  padding: 24px;
  border: 1px solid #9993;
  border-radius: 22px;
  background: var(--card);
  box-shadow: 0 12px 35px #0002;
}
p,
small {
  color: var(--muted);
}
button,
summary,
label,
select {
  cursor: pointer;
}
button,
input,
textarea,
select {
  font: inherit;
  accent-color: var(--accent);
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--accent);
  color: #120d21;
  border: none;
  gap: 9px;
  padding: 11px 18px;
  border-radius: 12px;
  font-weight: 600;
}
button:hover {
  filter: brightness(1.1);
}
button:active {
  scale: 0.97;
}
input:not([type='checkbox'], [type='radio'], [type='range']),
textarea,
select {
  background: var(--soft);
  border: 1px solid #9994;
  border-radius: 10px;
  width: 100%;
  padding: 12px;
  color: inherit;
  min-width: 0;
}
:where(input:not([type='checkbox'], [type='radio'], [type='range']), textarea, select):focus-visible {
  outline: 2px solid transparent;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 75%, transparent);
  caret-color: var(--accent);
}
input:is([type='checkbox'], [type='radio']) {
  appearance: none;
  flex: none;
  display: inline-grid;
  place-content: center;
  width: 20px;
  height: 20px;
  border: 1.5px solid color-mix(in srgb, var(--muted) 70%, transparent);
  border-radius: 6px;
  background: var(--soft);
  vertical-align: -4px;
  cursor: pointer;
  transition:
    background 0.2s,
    border-color 0.2s;
}
input[type='radio'] {
  border-radius: 50%;
}
input:is([type='checkbox'], [type='radio']):before {
  content: '';
  width: 12px;
  height: 12px;
  background: #120d21;
  clip-path: polygon(14% 47%, 4% 58%, 39% 90%, 97% 21%, 86% 11%, 38% 68%);
  scale: 0;
  transition: scale 0.25s cubic-bezier(0.34, 1.6, 0.6, 1);
}
input[type='radio']:before {
  width: 9px;
  height: 9px;
  clip-path: circle();
}
input:is([type='checkbox'], [type='radio']):checked {
  background: var(--accent);
  border-color: var(--accent);
}
input:is([type='checkbox'], [type='radio']):checked:before {
  scale: 1;
}
/* Styled menu where the browser supports it, the native one elsewhere */
@supports (appearance: base-select) {
  select,
  select::picker(select) {
    appearance: base-select;
  }
  select {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  select::picker(select) {
    margin-top: 6px;
    padding: 6px;
    border: 1px solid #9994;
    border-radius: 14px;
    background: var(--card);
    color: var(--text);
    box-shadow: 0 16px 40px #0004;
  }
  option {
    padding: 9px 12px;
    border-radius: 9px;
  }
  option:is(:hover, :focus-visible) {
    background: var(--soft);
  }
  option:checked {
    color: var(--accent);
    font-weight: 600;
  }
}
hr {
  border: 0;
  border-top: 1px solid #9993;
}
svg {
  display: block;
}
@media (prefers-reduced-motion: reduce) {
  *,
  *:before,
  *:after {
    animation: none !important;
    transition: none !important;
  }
}
`

export const PREVIEW_UTILITIES = String.raw`/*! tailwindcss v4.3.5 | MIT License | https://tailwindcss.com */
@layer properties {
  @supports (((-webkit-hyphens: none)) and (not (margin-trim: block))) or
    ((-moz-orient: inline) and (not (color: rgb(from red r g b)))) {
    *,
    :before,
    :after,
    ::backdrop {
      --tw-rotate-x: initial;
      --tw-rotate-y: initial;
      --tw-rotate-z: initial;
      --tw-skew-x: initial;
      --tw-skew-y: initial;
      --tw-border-style: solid;
      --tw-backdrop-blur: initial;
      --tw-backdrop-brightness: initial;
      --tw-backdrop-contrast: initial;
      --tw-backdrop-grayscale: initial;
      --tw-backdrop-hue-rotate: initial;
      --tw-backdrop-invert: initial;
      --tw-backdrop-opacity: initial;
      --tw-backdrop-saturate: initial;
      --tw-backdrop-sepia: initial;
    }
  }
}
:root,
:host {
  --spacing: 0.25rem;
  --default-transition-duration: 0.15s;
  --default-transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
.relative {
  position: relative;
}
.flex {
  display: flex;
}
.grid {
  display: grid;
}
.hidden {
  display: none;
}
.transform {
  transform: var(--tw-rotate-x,) var(--tw-rotate-y,) var(--tw-rotate-z,) var(--tw-skew-x,) var(--tw-skew-y,);
}
.flex-wrap {
  flex-wrap: wrap;
}
.items-center {
  align-items: center;
}
.justify-between {
  justify-content: space-between;
}
.justify-center {
  justify-content: center;
}
.gap-3 {
  gap: calc(var(--spacing) * 3);
}
.overflow-hidden {
  overflow: hidden;
}
.border {
  border-style: var(--tw-border-style);
  border-width: 1px;
}
.italic {
  font-style: italic;
}
.backdrop-filter {
  -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,)
    var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,)
    var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
  backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,)
    var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,)
    var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
}
.transition {
  transition-property:
    color,
    background-color,
    border-color,
    outline-color,
    text-decoration-color,
    fill,
    stroke,
    --tw-gradient-from,
    --tw-gradient-via,
    --tw-gradient-to,
    opacity,
    box-shadow,
    transform,
    translate,
    scale,
    rotate,
    filter,
    -webkit-backdrop-filter,
    backdrop-filter,
    display,
    content-visibility,
    overlay,
    pointer-events;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
}
@property --tw-rotate-x {
  syntax: '*';
  inherits: false;
}
@property --tw-rotate-y {
  syntax: '*';
  inherits: false;
}
@property --tw-rotate-z {
  syntax: '*';
  inherits: false;
}
@property --tw-skew-x {
  syntax: '*';
  inherits: false;
}
@property --tw-skew-y {
  syntax: '*';
  inherits: false;
}
@property --tw-border-style {
  syntax: '*';
  inherits: false;
  initial-value: solid;
}
@property --tw-backdrop-blur {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-brightness {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-contrast {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-grayscale {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-hue-rotate {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-invert {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-opacity {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-saturate {
  syntax: '*';
  inherits: false;
}
@property --tw-backdrop-sepia {
  syntax: '*';
  inherits: false;
}
`
