import { Fragment, jsxDEV as reactJsxDEV } from 'react/jsx-dev-runtime';
import type { ElementType, Key } from 'react';
import { localise } from './localise';

export { Fragment };
export const jsxDEV = (type: ElementType, props: unknown, key: Key | undefined, isStatic: boolean, source?: unknown, self?: unknown) =>
  (reactJsxDEV as (...a: unknown[]) => unknown)(type, localise(type, props), key, isStatic, source, self);
