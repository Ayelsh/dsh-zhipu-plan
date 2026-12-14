/**
 * Browser Typert remote client contribution built on the shared invocation
 * descriptors and Zod schemas in `./schemas.js`.
 *
 * @module dsh-zhipu-plan/wire/typert-remote-client
 */

import { ZHIPU_PLAN_INVOCATIONS } from './schemas.js'

export const TYPERT_REMOTE = {
  package: 'dsh-zhipu-plan',
  descriptors: ZHIPU_PLAN_INVOCATIONS,
}

export default TYPERT_REMOTE
