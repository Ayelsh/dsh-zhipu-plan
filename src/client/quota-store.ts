/**
 * Shared client-side quota, status, booster-pack, MCP-quota, and reset state
 * store backed by React 19 `useSyncExternalStore`.
 *
 * Multiple consumers (`PlanPanel` and any number of `ComposerQuotaChip` pills)
 * share one singleton instance: concurrent refreshes coalesce, reset mutations
 * stay consistent everywhere, and background polling runs ONLY while at least
 * one active consumer is retaining polling and `!document.hidden`.
 *
 * @module dsh-zhipu-plan/client/quota-store
 */

import { useEffect, useSyncExternalStore } from 'react'
import { randomKey } from './keys.ts'
import type {
  PlanAccount,
  PlanBoosterPackSnapshot,
  PlanLoginState,
  PlanMcpQuotaSnapshot,
  PlanQuota,
  PlanResetClaim,
  PlanResetKind,
  PlanResetStatus,
  ZhipuPlanStatus,
} from './plan-types.ts'
import {
  EMPTY_RESET_STATE,
  RESET_OPPORTUNITY_DEFAULT_COOLDOWN_MS,
  RESET_OPPORTUNITY_MIN_RETRY_MS,
  RESET_STATUS_POLL_MS,
  failManualReset,
  foldResetStatus,
  startManualReset,
  type ResetState,
} from './reset.ts'

export const POLL_INTERVAL_MS = 1_000
export const VISIBILITY_REFRESH_GAP_MS = 5_000
export const OPPORTUNITY_POLL_INTERVAL_MS = 30_000

export interface QuotaStoreTransport {
  readonly loadAccount: () => Promise<PlanAccount | undefined>
  readonly loadStatus?: () => Promise<ZhipuPlanStatus>
  readonly beginLogin: (deployment: PlanAccount['deployment'], planKind: PlanAccount['planKind']) => Promise<void>
  readonly loadLoginState: () => Promise<PlanLoginState>
  readonly cancelLogin: () => Promise<void>
  readonly logout: () => Promise<void>
  readonly refreshCredential?: () => Promise<void>
  readonly loadQuota: () => Promise<PlanQuota | undefined>
  readonly loadBoosterPack?: () => Promise<PlanBoosterPackSnapshot | null>
  readonly loadMcpQuota?: () => Promise<PlanMcpQuotaSnapshot | null>
  readonly loadResetStatus: () => Promise<PlanResetStatus | undefined>
  readonly useReset: (kind: PlanResetKind, idempotencyKey: string) => Promise<void>
  readonly requestResetOpportunity: (idempotencyKey: string) => Promise<PlanResetClaim>
  readonly markResetHistoryRead: () => Promise<void>
  readonly onResetFailed?: (detail: string) => string
}

export interface PlanQuotaStoreSnapshot {
  readonly loaded: boolean
  readonly status: ZhipuPlanStatus
  readonly loginState: PlanLoginState
  readonly quota: PlanQuota | undefined
  readonly boosterPack: PlanBoosterPackSnapshot | null
  readonly mcpQuota: PlanMcpQuotaSnapshot | null
  readonly resets: ResetState
  readonly resetting: boolean
  readonly refreshing: boolean
  readonly notice: { readonly kind: PlanResetKind; readonly at: number } | undefined
}

const INITIAL_SNAPSHOT: PlanQuotaStoreSnapshot = {
  loaded: false,
  status: { state: 'signed-out' },
  loginState: { state: 'idle' },
  quota: undefined,
  boosterPack: null,
  mcpQuota: null,
  resets: EMPTY_RESET_STATE,
  resetting: false,
  refreshing: false,
  notice: undefined,
}

function isHiddenDocument(): boolean {
  return typeof document !== 'undefined' && document.hidden === true
}

/** Shared reactive quota/status coordinator for Settings and all Composer instances. */
export class PlanQuotaStore {
  private readonly transport: QuotaStoreTransport
  private snapshot: PlanQuotaStoreSnapshot = INITIAL_SNAPSHOT
  private readonly listeners = new Set<() => void>()
  private pollSubscribers = 0
  private inflightRefresh: Promise<void> | undefined
  private lastRefreshAt = 0
  private pollTimer: ReturnType<typeof setInterval> | undefined
  private opportunityTimer: ReturnType<typeof setInterval> | undefined
  private loginPollTimer: ReturnType<typeof setInterval> | undefined
  private visibilityCleanup: (() => void) | undefined
  private initialLoaded = false
  private opportunityDueAt = 0
  private opportunityKey: string | undefined
  private opportunityRunning = false

  constructor(transport: QuotaStoreTransport) {
    this.transport = transport
  }

  getSnapshot = (): PlanQuotaStoreSnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    if (!this.initialLoaded) {
      this.initialLoaded = true
      void this.bootstrap()
    }
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Increment active polling reference count; returns an idempotent release disposer. */
  retainPolling(): () => void {
    this.pollSubscribers += 1
    this.attachVisibilityListener()
    this.reconcilePolling()
    let released = false
    return () => {
      if (released) return
      released = true
      this.pollSubscribers = Math.max(0, this.pollSubscribers - 1)
      this.reconcilePolling()
      if (this.pollSubscribers === 0) this.detachVisibilityListener()
    }
  }

  /** Expose active polling subscriber count for diagnostics and tests. */
  activePollSubscribers(): number {
    return this.pollSubscribers
  }

  /** Returns true when timers are active (`activePollSubscribers > 0 && !document.hidden`). */
  isPollingActive(): boolean {
    return this.pollTimer !== undefined
  }

  async bootstrap(): Promise<void> {
    await Promise.all([
      this.refreshStatus().catch(() => {}),
      this.transport.loadLoginState()
        .then((loginState) => { this.setState({ loginState }) })
        .catch(() => {}),
    ])
    this.setState({ loaded: true })
    if (this.snapshot.loginState.state === 'waiting') this.startLoginPolling()
    this.reconcilePolling()
  }

  async refreshStatus(): Promise<ZhipuPlanStatus> {
    let nextStatus: ZhipuPlanStatus
    if (this.transport.loadStatus !== undefined) {
      nextStatus = await this.transport.loadStatus()
    } else {
      const account = await this.transport.loadAccount()
      if (account === undefined) nextStatus = { state: 'signed-out' }
      else if (account.jwtExpired) nextStatus = { state: 'expired', account }
      else nextStatus = { state: 'signed-in', account }
    }
    this.setState({ status: nextStatus, loaded: true })
    this.reconcilePolling()
    return nextStatus
  }

  /** Deduplicated refresh of quota, boosterPack, mcpQuota, resets, and account status. */
  refresh = (): Promise<void> => {
    if (this.inflightRefresh !== undefined) return this.inflightRefresh
    const run = async (): Promise<void> => {
      this.setState({ refreshing: true })
      try {
        const currentStatus = this.snapshot.status.state === 'signed-out' && !this.snapshot.loaded
          ? await this.refreshStatus()
          : this.snapshot.status
        if (currentStatus.state !== 'signed-in') {
          this.lastRefreshAt = Date.now()
          return
        }
        const [quotaSnapshot, resetStatus, boosterPack, mcpQuota] = await Promise.all([
          this.transport.loadQuota().catch(() => undefined),
          this.transport.loadResetStatus().catch(() => undefined),
          this.transport.loadBoosterPack === undefined
            ? Promise.resolve(null)
            : this.transport.loadBoosterPack().catch(() => null),
          this.transport.loadMcpQuota === undefined
            ? Promise.resolve(null)
            : this.transport.loadMcpQuota().catch(() => null),
        ])
        const at = Date.now()
        this.lastRefreshAt = at
        const prevResets = this.snapshot.resets
        const fiveHour = foldResetStatus(prevResets.fiveHour, resetStatus, 'five_hour', at)
        const week = foldResetStatus(prevResets.week, resetStatus, 'week', at)
        let notice = this.snapshot.notice
        if (prevResets.fiveHour.status !== 'completed' && fiveHour.status === 'completed') {
          notice = { kind: 'five_hour', at }
        } else if (prevResets.week.status !== 'completed' && week.status === 'completed') {
          notice = { kind: 'week', at }
        }
        this.setState({
          ...(quotaSnapshot === undefined ? {} : { quota: quotaSnapshot }),
          boosterPack,
          mcpQuota,
          resets: { fiveHour, week },
          notice,
        })
        if (resetStatus?.hasUnreadHistory === true) {
          await this.transport.markResetHistoryRead().catch(() => {})
        }
        if (this.transport.loadStatus !== undefined) {
          await this.refreshStatus().catch(() => {})
        }
      } finally {
        this.setState({ refreshing: false })
      }
    }
    const promise = run().finally(() => {
      if (this.inflightRefresh === promise) this.inflightRefresh = undefined
    })
    this.inflightRefresh = promise
    return promise
  }

  async beginLogin(deployment: PlanAccount['deployment'], planKind: PlanAccount['planKind']): Promise<void> {
    this.setState({ loginState: { state: 'waiting' } })
    this.startLoginPolling()
    try {
      await this.transport.beginLogin(deployment, planKind)
      const state = await this.transport.loadLoginState().catch(() => ({ state: 'idle' as const }))
      this.setState({ loginState: state })
      if (state.state !== 'waiting') this.stopLoginPolling()
      if (state.state === 'signed-in') {
        await this.refreshStatus()
        await this.refresh()
      }
    } catch (error) {
      this.stopLoginPolling()
      const state = await this.transport.loadLoginState().catch((): PlanLoginState => ({ state: 'idle' }))
      const fallbackMessage = error instanceof Error && error.message.trim() !== ''
        ? error.message.trim()
        : 'Sign-in failed'
      const nextState: PlanLoginState = state.state === 'failed'
        ? state
        : { state: 'failed', message: fallbackMessage }
      this.setState({ loginState: nextState })
      throw error
    }
  }

  async cancelLogin(): Promise<void> {
    await this.transport.cancelLogin()
    const state = await this.transport.loadLoginState().catch((): PlanLoginState => ({ state: 'idle' }))
    this.setState({ loginState: state })
    if (state.state !== 'waiting') this.stopLoginPolling()
  }

  async refreshCredential(): Promise<void> {
    if (this.transport.refreshCredential === undefined) return
    await this.transport.refreshCredential()
    await this.refreshStatus()
    await this.refresh()
  }

  async logout(): Promise<void> {
    await this.transport.logout()
    this.stopLoginPolling()
    this.lastRefreshAt = 0
    this.opportunityDueAt = 0
    this.opportunityKey = undefined
    this.setState({
      loaded: true,
      status: { state: 'signed-out' },
      loginState: { state: 'idle' },
      quota: undefined,
      boosterPack: null,
      mcpQuota: null,
      notice: undefined,
    })
    this.setResets(EMPTY_RESET_STATE)
    this.reconcilePolling()
  }

  private setResets(resets: ResetState): void {
    this.setState({ resets })
  }

  async spendReset(kind: PlanResetKind, formatFailure?: (detail: string) => string): Promise<void> {
    const key = randomKey()
    const slot = kind === 'five_hour' ? 'fiveHour' : 'week'
    this.setResets({
      ...this.snapshot.resets,
      [slot]: startManualReset(this.snapshot.resets[slot], key),
    })
    this.setState({ resetting: true })
    try {
      await this.transport.useReset(kind, key)
      await this.refresh()
    } catch (error) {
      const detail = error instanceof Error && error.message.trim() !== '' ? error.message.trim() : ''
      const message = formatFailure !== undefined
        ? formatFailure(detail)
        : (this.transport.onResetFailed !== undefined ? this.transport.onResetFailed(detail) : detail)
      this.setResets({
        ...this.snapshot.resets,
        [slot]: failManualReset(this.snapshot.resets[slot], message),
      })
    } finally {
      this.setState({ resetting: false })
    }
  }

  dispose(): void {
    this.stopDataPolling()
    this.stopLoginPolling()
    this.detachVisibilityListener()
    this.listeners.clear()
  }

  private setState(patch: Partial<PlanQuotaStoreSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch }
    for (const listener of [...this.listeners]) listener()
  }

  private startLoginPolling(): void {
    if (this.loginPollTimer !== undefined) return
    const timer = setInterval(() => {
      void this.transport.loadLoginState().then((state) => {
        if (this.loginPollTimer !== timer) return
        this.setState({ loginState: state })
        if (state.state !== 'waiting') {
          this.stopLoginPolling()
          if (state.state === 'signed-in') {
            void this.refreshStatus().then(() => this.refresh())
          }
        }
      }).catch(() => {})
    }, POLL_INTERVAL_MS)
    this.loginPollTimer = timer
  }

  private stopLoginPolling(): void {
    if (this.loginPollTimer === undefined) return
    clearInterval(this.loginPollTimer)
    this.loginPollTimer = undefined
  }

  private reconcilePolling(): void {
    const shouldPoll = this.pollSubscribers > 0
      && this.snapshot.status.state === 'signed-in'
      && !isHiddenDocument()
    if (!shouldPoll) {
      this.stopDataPolling()
      return
    }
    if (this.pollTimer === undefined) {
      if (Date.now() - this.lastRefreshAt >= VISIBILITY_REFRESH_GAP_MS || this.snapshot.quota === undefined) {
        void this.refresh()
      }
      this.pollTimer = setInterval(() => {
        if (!isHiddenDocument()) void this.refresh()
      }, RESET_STATUS_POLL_MS)
    }
    if (this.opportunityTimer === undefined) {
      this.opportunityTimer = setInterval(() => {
        if (isHiddenDocument()) return
        this.pollResetOpportunity()
      }, OPPORTUNITY_POLL_INTERVAL_MS)
    }
  }

  private stopDataPolling(): void {
    if (this.pollTimer !== undefined) {
      clearInterval(this.pollTimer)
      this.pollTimer = undefined
    }
    if (this.opportunityTimer !== undefined) {
      clearInterval(this.opportunityTimer)
      this.opportunityTimer = undefined
    }
  }

  private pollResetOpportunity(): void {
    if (this.snapshot.status.state !== 'signed-in') return
    if (this.opportunityRunning || Date.now() < this.opportunityDueAt) return
    this.opportunityRunning = true
    const key = this.opportunityKey ?? randomKey()
    this.opportunityKey = key
    void this.transport.requestResetOpportunity(key).then(
      (result) => {
        const nowMs = Date.now()
        if (result.granted) {
          this.opportunityKey = undefined
          this.opportunityDueAt = nowMs + RESET_OPPORTUNITY_MIN_RETRY_MS
          void this.refresh()
          return
        }
        this.opportunityKey = undefined
        this.opportunityDueAt = Math.max(result.nextTryAt, nowMs + RESET_OPPORTUNITY_MIN_RETRY_MS)
      },
      () => {
        this.opportunityDueAt = Date.now() + RESET_OPPORTUNITY_DEFAULT_COOLDOWN_MS
      },
    ).finally(() => { this.opportunityRunning = false })
  }

  private attachVisibilityListener(): void {
    if (this.visibilityCleanup !== undefined || typeof document === 'undefined') return
    const handler = (): void => { this.reconcilePolling() }
    document.addEventListener('visibilitychange', handler)
    this.visibilityCleanup = () => {
      document.removeEventListener('visibilitychange', handler)
      this.visibilityCleanup = undefined
    }
  }

  private detachVisibilityListener(): void {
    this.visibilityCleanup?.()
  }
}

/** Subscribe a React component to shared store state and retain polling while `active`. */
export function useSharedQuotaStore(store: PlanQuotaStore, active: boolean): PlanQuotaStoreSnapshot {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  useEffect(() => {
    if (!active) return undefined
    return store.retainPolling()
  }, [store, active])
  return snapshot
}
