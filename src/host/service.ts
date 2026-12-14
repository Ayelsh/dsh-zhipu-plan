/**
 * Thin Cordis service and `@Remote` Facade for the `zhipuPlan` namespace.
 * Account persistence, monitor/billing reads, model route synchronization,
 * legacy `web` cleanup, and tool orchestration live in dedicated host modules.
 *
 * @module dsh-zhipu-plan/host
 */

import { Context, Service, type Volatile } from '@deepseek-ai/cordis'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import z from '@deepseek-ai/schemastery'
import {
  AccountController,
  accountGrant,
  accountScope,
  accountView,
  jwtExpiryMs,
} from './account-controller.ts'
export {
  TokenHealthCoordinator,
  UpstreamResponseError,
  classifyHttpAuthSignal,
  inspectTokenHealth,
  parseJwtExpMs,
} from './token-health.ts'
export { fetchStartPlanBalance, parseStartPlanBalancePayload, startBucketToPrimaryLimit } from './start-plan.ts'
export { fetchBoosterPack, parseBoosterPackData } from './booster-pack.ts'
export { fetchMcpQuota, mcpUsageHeaders, parseMcpQuotaPayload } from './mcp-quota.ts'
import { LegacyWebCleanup } from './legacy-web-cleanup.ts'
import { McpConnector } from './mcp-connector.ts'
import { ModelRouteSync } from './model-route-sync.ts'
import { MonitorClient } from './monitor-client.ts'
import { type ZhipuPlanAccountPayload } from './record.ts'
import type {
  McpToolLoadingMode,
  PlanBoosterPackSnapshot,
  PlanMcpQuotaSnapshot,
  PlanQuotaSnapshot,
  PlanResetClaim,
  PlanResetKind,
  PlanResetStatus,
  PlanUsageRange,
  PlanUsageReport,
  ZhipuBackendSettings,
  ZhipuConnectorStatus,
  ZhipuPlanDeployment,
  ZhipuPlanKind,
  ZhipuPlanLoginState,
  ZhipuPlanStatus,
} from './types.ts'

export {
  ACCOUNT_RECORD_ID,
  RECORD_SCOPE,
  accountRecordKey,
  readAccountPayload,
  type ZhipuPlanAccountPayload,
} from './record.ts'
export { accountGrant, accountScope, accountView, jwtExpiryMs } from './account-controller.ts'
export { zhipuPlanError, type ZhipuPlanErrorCode } from './errors.ts'
export { PlanKeyError, resolvePlanKey, type ResolvePlanKeyInput } from './plan-key.ts'
export { fetchQuota, pickPrimaryLimit, parseQuotaPayload } from './quota.ts'
export { LoginError, runLoginAttempt, type LoginFailureKind } from './login.ts'
export { createPollToken, RelayError, ZhipuAuthRelay, type RelayFlow, type RelayPoll } from './relay.ts'
export {
  fetchResetStatus,
  markResetHistoryRead,
  requestResetOpportunity,
  useReset,
  type ResetReadInput,
} from './reset.ts'

/** Service configuration; addresses, deadlines, and volatile runtime switches. */
export interface Config {
  relayBaseUrl: string
  requestTimeoutMs: number
  loginTimeoutMs: number
  bigmodelApiOrigin: string
  zaiApiOrigin: string
  zcodeApiOrigin: string
  zcodeAppVersion: string
  mcpApiOrigins: { bigmodel: string; zai: string }
  planKeyEnvs: { bigmodel: string; zai: string }
  compactContextWindow: boolean
  readonly search: Volatile<boolean>
  readonly reader: Volatile<boolean>
  readonly zread: Volatile<boolean>
  readonly zhPrompt: Volatile<boolean>
  readonly mcpToolLoading: Volatile<McpToolLoadingMode>
}

export const Config: z<Config> = z.object({
  relayBaseUrl: z.string().default('https://zcode.z.ai/api/v1'),
  requestTimeoutMs: z.natural().min(1_000).default(15_000),
  loginTimeoutMs: z.natural().min(1_000).default(300_000),
  bigmodelApiOrigin: z.string().default('https://open.bigmodel.cn'),
  zaiApiOrigin: z.string().default('https://api.z.ai'),
  zcodeApiOrigin: z.string().default('https://zcode.z.ai'),
  zcodeAppVersion: z.string().default('4.0.0'),
  mcpApiOrigins: z.object({
    bigmodel: z.string().default(''),
    zai: z.string().default(''),
  }),
  planKeyEnvs: z.object({
    bigmodel: z.string().default('DSH_ZHIPU_PLAN_KEY'),
    zai: z.string().default('DSH_ZHIPU_PLAN_KEY_ZAI'),
  }),
  compactContextWindow: z.boolean().default(false),
  search: z.boolean().default(true).volatile(),
  reader: z.boolean().default(true).volatile(),
  zread: z.boolean().default(false).volatile(),
  zhPrompt: z.boolean().default(false).volatile(),
  mcpToolLoading: z.union(['on-demand', 'eager']).default('on-demand').volatile(),
})

function readConfigFlag(value: Volatile<boolean> | boolean): boolean {
  if (typeof value === 'boolean') return value
  const live = value as { get?: unknown }
  if (typeof live.get === 'function') return Boolean((value as Volatile<boolean>).get())
  return Boolean(value)
}

function readToolLoadingMode(value: Volatile<McpToolLoadingMode> | McpToolLoadingMode): McpToolLoadingMode {
  const raw = typeof value === 'string'
    ? value
    : typeof (value as { get?: unknown }).get === 'function'
      ? (value as Volatile<McpToolLoadingMode>).get()
      : 'on-demand'
  return raw === 'eager' ? 'eager' : 'on-demand'
}

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** Zhipu coding-plan account service, owner of the `zhipuPlan` Remote namespace. */
    zhipuPlan: ZhipuPlanService
  }
}

/** Zhipu coding-plan account service and Remote namespace facade. */
export class ZhipuPlanService extends TypertRemoteService {
  static inject = ['credentials', 'authorization', 'settings']
  static Config: z<Config> = Config

  private readonly config: Config
  private readonly routes: ModelRouteSync
  private readonly accounts: AccountController
  private readonly monitor: MonitorClient
  private readonly legacyWebCleanup: LegacyWebCleanup
  private readonly mcpConnector: McpConnector

  constructor(ctx: Context, config: Config) {
    super(ctx, 'zhipuPlan', { namespace: 'zhipuPlan' })
    this.config = config
    this.routes = new ModelRouteSync({
      credentials: ctx.credentials,
      settings: ctx.settings,
      getPlanKeyEnvs: () => this.config.planKeyEnvs,
      getCatalogOptions: () => ({ compactContextWindow: Boolean(this.config.compactContextWindow) }),
    })
    this.monitor = new MonitorClient({
      requireAccount: () => this.accounts.requireAccount(),
      resolvePlanKey: account => this.accounts.planKeyFor(account),
      handleUpstreamError: (account, error) => this.accounts.handleUpstreamError(account, error),
      getConfig: () => this.config,
      logger: ctx.logger,
    })
    this.accounts = new AccountController({
      ctx,
      getConfig: () => this.config,
      syncProviderRoutes: () => this.routes.sync(),
      onAccountStateChanged: () => {
        this.monitor.clearCache()
        void this.mcpConnector.reconcile()
      },
    })
    const { settings, logger } = ctx
    this.legacyWebCleanup = new LegacyWebCleanup({
      getSettings: () => settings,
      logger,
    })
    this.mcpConnector = new McpConnector({
      ctx,
      getConfig: () => this.config,
      getSettings: () => this.backendSettings(),
    })
  }

  protected [Service.init](): void {
    this.ctx.effect(() => this.ctx.authorization.registerFlow(this.accounts.loginFlow()), 'zhipu-plan.loginFlow')
    void this.accounts.initialize().catch((error: unknown) => {
      this.ctx.logger.warn('zhipu-plan: account startup integrity check failed: %s', error)
    })
    this.ctx.effect(() => {
      void this.legacyWebCleanup.schedule()
      return () => {
        void this.legacyWebCleanup.schedule()
      }
    }, 'zhipu-plan.legacy-web-cleanup')
    this.mcpConnector.mount()
  }

  private backendSettings(): ZhipuBackendSettings {
    return {
      search: readConfigFlag(this.config.search),
      reader: readConfigFlag(this.config.reader),
      zread: readConfigFlag(this.config.zread),
      zhPrompt: readConfigFlag(this.config.zhPrompt),
      mcpToolLoading: readToolLoadingMode(this.config.mcpToolLoading),
    }
  }

  @Remote
  async status(): Promise<ZhipuPlanStatus> {
    return await this.accounts.status()
  }

  @Remote
  async connectorStatus(): Promise<ZhipuConnectorStatus> {
    return await this.mcpConnector.connectorStatus()
  }

  @Remote
  async quota(signal: AbortSignal): Promise<PlanQuotaSnapshot> {
    return await this.monitor.quota(signal)
  }

  @Remote
  async boosterPack(signal: AbortSignal): Promise<PlanBoosterPackSnapshot | null> {
    return await this.monitor.boosterPack(signal)
  }

  @Remote
  async mcpQuota(signal: AbortSignal): Promise<PlanMcpQuotaSnapshot | null> {
    return await this.monitor.mcpQuota(signal)
  }

  @Remote
  async usage(range: PlanUsageRange, timeZone: string, signal: AbortSignal): Promise<PlanUsageReport> {
    return await this.monitor.usage(range, timeZone, signal)
  }

  @Remote
  async resetStatus(signal: AbortSignal): Promise<PlanResetStatus> {
    return await this.monitor.resetStatus(signal)
  }

  @Remote
  async useReset(kind: PlanResetKind, idempotencyKey: string, signal: AbortSignal): Promise<void> {
    await this.monitor.useReset(kind, idempotencyKey, signal)
  }

  @Remote
  async requestResetOpportunity(idempotencyKey: string, signal: AbortSignal): Promise<PlanResetClaim> {
    return await this.monitor.requestResetOpportunity(idempotencyKey, signal)
  }

  @Remote
  async markResetHistoryRead(signal: AbortSignal): Promise<void> {
    await this.monitor.markResetHistoryRead(signal)
  }

  @Remote('refreshCredential')
  async refreshCredential(): Promise<{ accepted: true }> {
    return await this.accounts.refreshCredential()
  }

  @Remote('beginLogin')
  async beginLogin(
    deployment: ZhipuPlanDeployment,
    planKind: ZhipuPlanKind,
    signal: AbortSignal,
  ): Promise<{ accepted: true }> {
    return await this.accounts.beginLogin(deployment, planKind, signal)
  }

  @Remote
  loginState(): ZhipuPlanLoginState {
    return this.accounts.loginState()
  }

  @Remote
  cancelLogin(): void {
    this.accounts.cancelLogin()
  }

  @Remote
  async logout(): Promise<void> {
    await this.accounts.logout()
  }

  async account(): Promise<ZhipuPlanAccountPayload | undefined> {
    return await this.accounts.account()
  }

  protected onSignedOut(): void {
    this.accounts.onSignedOut()
  }
}

export default ZhipuPlanService
