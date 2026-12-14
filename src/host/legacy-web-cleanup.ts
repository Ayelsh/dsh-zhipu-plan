/**
 * One-shot cleanup of legacy built-in `web` row pointers written by pre-0.3.0
 * plugin builds.
 *
 * In DSH 0.3.0-rc.1 `searchProvider` and `fetchProvider` on the `web` row are
 * volatile settings, so clearing residue is a direct idempotent
 * `settings.mutate('web', ops)` without `configEditor.edit()` fallbacks or
 *常驻 100ms polling timers. Foreign provider pointers are never touched.
 *
 * @module dsh-zhipu-plan/host/legacy-web-cleanup
 */

import type { SettingsForms } from '@deepseek-ai/dsh-settings'

const LEGACY_WEB_ROW_TARGETS = {
  searchProvider: 'zhipu-web-search-prime',
  fetchProvider: 'zhipu-web-reader',
} as const

type WebRowKey = keyof typeof LEGACY_WEB_ROW_TARGETS
const WEB_ROW_KEYS: readonly WebRowKey[] = ['searchProvider', 'fetchProvider']

export interface LegacyWebCleanupDeps {
  readonly getSettings: () => SettingsForms | undefined
  readonly logger: { readonly warn: (format: string, ...args: unknown[]) => void }
}

/** Serialized, one-shot volatile `web` row cleaner for legacy Zhipu pointers. */
export class LegacyWebCleanup {
  private readonly deps: LegacyWebCleanupDeps
  private chain: Promise<void> = Promise.resolve()
  private warned = false

  constructor(deps: LegacyWebCleanupDeps) {
    this.deps = deps
  }

  /** Queue one async pass without blocking synchronous init or teardown hooks. */
  schedule(): Promise<void> {
    const next = this.chain.then(async () => {
      await Promise.resolve()
      await this.runOnce()
    })
    this.chain = next.catch(() => undefined)
    return next
  }

  /** Inspect the live `web` row and unset only legacy Zhipu provider pointers. */
  private async runOnce(): Promise<void> {
    try {
      const settings = this.deps.getSettings()
      const descriptor = settings?.describe().find(form => form.ns === 'web')
      if (settings === undefined || descriptor === undefined) {
        if (!this.warned) {
          this.warned = true
          this.deps.logger.warn('zhipu-plan: the volatile "web" settings row is unavailable; legacy cleanup skipped')
        }
        return
      }
      const current = (descriptor.value ?? {}) as Record<string, unknown>
      const ops: Array<{ op: 'unset'; path: string[] }> = []
      for (const key of WEB_ROW_KEYS) {
        if (current[key] === LEGACY_WEB_ROW_TARGETS[key]) {
          ops.push({ op: 'unset', path: [key] })
        }
      }
      if (ops.length === 0) return
      await settings.mutate('web', ops)
    } catch (error) {
      this.deps.logger.warn('zhipu-plan: legacy web row cleanup failed: %s', error)
    }
  }
}
