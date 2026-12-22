import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime';
import type { ElementType, Key } from 'react';
import { localise } from './localise';

export { Fragment };
export const jsx = (type: ElementType, props: unknown, key?: Key) => reactJsx(type, localise(type, props), key);
export const jsxs = (type: ElementType, props: unknown, key?: Key) => reactJsxs(type, localise(type, props), key);
