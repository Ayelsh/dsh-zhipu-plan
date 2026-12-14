/**
 * Idempotent synchronization of the `llm-pi-ai` provider routes (`zai` /
 * `zai-coding-cn`) against the signed-in Zhipu coding-plan deployment.
 *
 * @module dsh-zhipu-plan/host/model-route-sync
 */

import type { Credentials } from '@deepseek-ai/dsh-credentials'
import type { SettingsForms } from '@deepseek-ai/dsh-settings'
import { profileDrifts, routeProfileValue, type ModelCatalogOptions } from './models.ts'
import { accountRecordKey, readAccountPayload } from './record.ts'
import { inspectTokenHealth } from './token-health.ts'
import type { ZhipuPlanDeployment } from './types.ts'

export function providerRouteForDeployment(deployment: ZhipuPlanDeployment): 'zai' | 'zai-coding-cn' {
  return deployment === 'bigmodel' ? 'zai-coding-cn' : 'zai'
}

export interface ModelRouteSyncDeps {
  readonly credentials: Credentials
  readonly settings: SettingsForms
  readonly getPlanKeyEnvs: () => { readonly bigmodel: string; readonly zai: string }
  readonly getCatalogOptions?: () => ModelCatalogOptions
}

/** Keeps the signed-in deployment's pi-ai coding route lit and the inactive route dark. */
export class ModelRouteSync {
  private readonly deps: ModelRouteSyncDeps

  constructor(deps: ModelRouteSyncDeps) {
    this.deps = deps
  }

  /** Read current account and apply only drift against `llm-pi-ai` provider routes. */
  async sync(): Promise<void> {
    const account = readAccountPayload(await this.deps.credentials.readRecord(accountRecordKey()))
    const usable = account !== undefined && !inspectTokenHealth(account, Date.now()).expired
    const lit = usable ? providerRouteForDeployment(account.deployment) : undefined
    const profiles = this.providerProfilesInSettings()
    const planKeyEnvs = this.deps.getPlanKeyEnvs()
    const options = this.deps.getCatalogOptions?.()
    const ops: Array<{ op: 'set'; path: string[]; value: unknown } | { op: 'unset'; path: string[] }> = []
    for (const route of ['zai', 'zai-coding-cn'] as const) {
      if (route !== lit) {
        if (profiles[route] !== undefined) ops.push({ op: 'unset', path: ['providers', route] })
        continue
      }
      const apiKeyEnv = planKeyEnvs[account!.deployment]
      if (!profileDrifts(profiles[route], apiKeyEnv, route, options)) continue
      ops.push({ op: 'set', path: ['providers', route], value: routeProfileValue(profiles[route], apiKeyEnv, route, options) })
    }
    if (ops.length === 0) return
    await this.deps.settings.mutate('llm-pi-ai', ops)
  }

  private providerProfilesInSettings(): Record<'zai' | 'zai-coding-cn', unknown> {
    const form = this.deps.settings.describe().find(descriptor => descriptor.ns === 'llm-pi-ai')
    const providers = (form?.value as { providers?: Record<string, unknown> } | undefined)?.providers ?? {}
    return { zai: providers.zai, 'zai-coding-cn': providers['zai-coding-cn'] }
  }
}
