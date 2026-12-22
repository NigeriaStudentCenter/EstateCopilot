import { Fragment } from 'react';
import { active, tr } from './core';

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'label'];
const textish = (c: unknown) => c === null || c === undefined || ['string', 'number', 'boolean'].includes(typeof c);
const said = (c: unknown) => typeof c === 'string' || typeof c === 'number';

// "Hello {name}!" reaches React as three pieces. They are looked up as one sentence, and put back in the same
// number of places, so React sees the same shape in every language.
function children(c: unknown): unknown {
  if (typeof c === 'string') return tr(c);
  if (!Array.isArray(c)) return c;
  const out = c.slice();
  for (let i = 0; i < c.length; ) {
    if (!textish(c[i])) {
      if (Array.isArray(c[i])) out[i] = children(c[i]);
      i += 1;
      continue;
    }
    let j = i;
    while (j < c.length && textish(c[j])) j += 1;
    const spots = [...Array(j - i).keys()].map((n) => n + i).filter((n) => said(c[n]));
    const whole = spots.map((n) => String(c[n])).join('');
    const translated = tr(whole);
    if (translated !== whole) spots.forEach((n, k) => { out[n] = k === 0 ? translated : ''; });
    else spots.forEach((n) => { if (typeof c[n] === 'string') out[n] = tr(c[n] as string); });
    i = j;
  }
  return out;
}

export function localise<P>(type: unknown, props: P): P {
  if (!active() || !props || (typeof type !== 'string' && type !== Fragment)) return props;
  if ((props as Record<string, unknown>).translate === 'no') return props; // the HTML way to say "leave this in English"
  const next = { ...(props as Record<string, unknown>) };
  // an <option> with no value of its own sends its text: keep sending the English
  if (type === 'option' && next.value === undefined && typeof next.children === 'string') next.value = next.children;
  if ('children' in next) next.children = children(next.children);
  if (type !== Fragment) for (const a of ATTRS) if (typeof next[a] === 'string') next[a] = tr(next[a] as string);
  return next as P;
}
