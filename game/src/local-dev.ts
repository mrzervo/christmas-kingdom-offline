import { jsxDEV as dev } from 'react/jsx-dev-runtime'
import { localProps } from './i18n.ts'
export { Fragment } from 'react/jsx-dev-runtime'
export const jsxDEV: typeof dev = (type, props, ...rest) => dev(type, localProps(type, props), ...rest)
