import { jsx as element, jsxs as group } from 'react/jsx-runtime'
import { localProps } from './i18n.ts'
export { Fragment } from 'react/jsx-runtime'
export const jsx: typeof element = (type, props, key) => element(type, localProps(type, props), key)
export const jsxs: typeof group = (type, props, key) => group(type, localProps(type, props), key)
