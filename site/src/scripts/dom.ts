import { GLYPHS } from '../lib/glyphs';
import type { ArtifactType, Part } from '../lib/types';

type Child = Node | string | false | null | undefined;

/** Builds an element. Children are inserted as text or nodes, so catalog content is never parsed as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, attributes: Record<string, string> = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  for (const child of children) if (child) element.append(child);
  return element;
}

export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: #${id}`);
  return element as T;
}

const SVG = 'http://www.w3.org/2000/svg';

export function glyph(type: ArtifactType, filled: boolean, size: number): SVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  const path = document.createElementNS(SVG, 'path');
  const set = (el: Element, attributes: Record<string, string>) =>
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
  set(svg, { 'aria-hidden': 'true', width: `${size}`, height: `${size}`, viewBox: '0 0 16 16' });
  set(path, {
    d: GLYPHS[type], fill: filled ? 'currentColor' : 'none', stroke: 'currentColor',
    'stroke-width': '1.5', 'stroke-linejoin': 'round',
  });
  svg.append(path);
  return svg;
}

export const glyphRow = (parts: Part[], size: number) =>
  h('div', { class: 'glyphs' }, ...parts.map((p) => glyph(p.type, p.runs, size)));

export const base = document.body.dataset.base ?? '/';
export const marketplace = document.body.dataset.marketplace ?? '';

/** Copies text and says so on the button for a moment. */
export async function copy(button: HTMLElement, text: string, done = 'Copied') {
  const label = (button.dataset.label ??= button.textContent ?? '');
  let message = done;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    message = 'Copy failed';
  }
  button.textContent = message;
  setTimeout(() => { button.textContent = label; }, 2000);
}
