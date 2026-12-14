/**
 * Conversation input-bar quota capsule (`conversation.input.right`, `order: 95`)
 * and body-portaled quota popover.
 *
 * Subscribes to both the session's `ModelDirectory.store` and the shared
 * `PlanQuotaStore`. Renders ONLY when the selected model provider routes to
 * Zhipu (`zai` or `zai-coding-cn`) AND an account is signed in or expired;
 * otherwise returns `null` cleanly and contributes zero DOM nodes.
 *
 * @module dsh-zhipu-plan/client/ComposerQuotaChip
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Button, IconRefreshOutlineRegular, IconSparkleRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { PlanLocaleKey } from './locales.ts'
import type { PlanQuota, PlanResetKind } from './plan-types.ts'
import {
  LIMIT_COLORS,
  fiveHourLimit,
  remainingPercentage,
  remainingText,
  resetTimeText,
  toolLimit,
  weeklyLimit,
} from './quota.ts'
import { useSharedQuotaStore, type PlanQuotaStore } from './quota-store.ts'
import { countdownText, remainingSeconds } from './reset.ts'
import { shareScale, styles } from './styles.ts'

type Translate = (key: PlanLocaleKey, params?: Record<string, unknown>) => string

export interface DirectorySnapshotShape {
  readonly current: {
    readonly provider: string
    readonly model: string
    readonly reasoningEffort?: string
  } | null
}

export interface DirectoryStoreShape {
  subscribe(listener: () => void): () => void
  getSnapshot(): DirectorySnapshotShape
}

export interface ComposerQuotaChipProps {
  readonly t: Translate
  readonly store: PlanQuotaStore
  readonly directory?: DirectoryStoreShape
  readonly currentLocale: () => string
  readonly onOpenSettings: () => void
}

const EMPTY_DIRECTORY: DirectorySnapshotShape = { current: null }

function isZhipuProvider(provider: string | undefined | null): boolean {
  return provider === 'zai' || provider === 'zai-coding-cn'
}

interface ChipBucketSummary {
  readonly id: string
  readonly label: string
  readonly percentageRemaining: number | null
  readonly valueText: string
  readonly nextResetTime?: number
  readonly color: string
}

function summarizeBuckets(quota: PlanQuota | undefined, locale: string, t: Translate): ChipBucketSummary[] {
  if (quota === undefined) return []
  if (quota.startPlan !== undefined && quota.startPlan.buckets.length > 0) {
    return quota.startPlan.buckets.map((bucket) => {
      const rem = bucket.percentage === undefined ? null : Math.max(0, Math.min(100, 100 - bucket.percentage))
      const text = rem === null
        ? '--'
        : `${new Intl.NumberFormat(locale, { maximumFractionDigits: rem >= 10 ? 0 : 1 }).format(rem)}%`
      return {
        id: bucket.bucketId,
        label: bucket.showName,
        percentageRemaining: rem,
        valueText: text,
        nextResetTime: bucket.periodEnd ?? bucket.expiresAt,
        color: LIMIT_COLORS.fiveHour,
      }
    })
  }
  const rows: ChipBucketSummary[] = []
  const five = fiveHourLimit(quota.limits)
  if (five !== null) {
    rows.push({
      id: 'five-hour',
      label: t('quotaFiveHour'),
      percentageRemaining: remainingPercentage(five),
      valueText: remainingText(locale, five),
      nextResetTime: five.nextResetTime,
      color: LIMIT_COLORS.fiveHour,
    })
  }
  const week = weeklyLimit(quota.limits)
  if (week !== null) {
    rows.push({
      id: 'weekly',
      label: t('quotaWeekly'),
      percentageRemaining: remainingPercentage(week),
      valueText: remainingText(locale, week),
      nextResetTime: week.nextResetTime,
      color: LIMIT_COLORS.weekly,
    })
  }
  const tools = toolLimit(quota.limits)
  if (tools !== null) {
    rows.push({
      id: 'tools',
      label: t('quotaTools'),
      percentageRemaining: remainingPercentage(tools),
      valueText: remainingText(locale, tools),
      nextResetTime: tools.nextResetTime,
      color: LIMIT_COLORS.tools,
    })
  }
  if (rows.length === 0 && quota.primary !== undefined) {
    rows.push({
      id: 'primary',
      label: t('quotaFiveHour'),
      percentageRemaining: remainingPercentage(quota.primary),
      valueText: remainingText(locale, quota.primary),
      nextResetTime: quota.primary.nextResetTime,
      color: LIMIT_COLORS.fiveHour,
    })
  }
  return rows
}

function leadPercentage(quota: PlanQuota | undefined): number | null {
  if (quota === undefined) return null
  const five = fiveHourLimit(quota.limits)
  if (five !== null) return remainingPercentage(five)
  const week = weeklyLimit(quota.limits)
  if (week !== null) return remainingPercentage(week)
  if (quota.primary !== undefined) return remainingPercentage(quota.primary)
  const firstStart = quota.startPlan?.buckets[0]
  if (firstStart?.percentage !== undefined) {
    return Math.max(0, Math.min(100, 100 - firstStart.percentage))
  }
  return null
}

/** Compact Zhipu quota indicator rendered beside the composer model selector. */
export function ComposerQuotaChip(props: ComposerQuotaChipProps): ReactNode {
  const { t, store, directory, currentLocale, onOpenSettings } = props
  const dirSnapshot = useSyncExternalStore(
    useCallback((listener) => directory?.subscribe(listener) ?? (() => {}), [directory]),
    useCallback(() => directory?.getSnapshot() ?? EMPTY_DIRECTORY, [directory]),
    useCallback(() => directory?.getSnapshot() ?? EMPTY_DIRECTORY, [directory]),
  )
  const zhipuRoute = isZhipuProvider(dirSnapshot.current?.provider)
  const snap = useSharedQuotaStore(store, zhipuRoute)

  const [open, setOpen] = useState(false)
  const [confirmKind, setConfirmKind] = useState<PlanResetKind | undefined>()
  const [coords, setCoords] = useState<{ readonly right: number; readonly bottom: number }>({ right: 16, bottom: 72 })
  const [now, setNow] = useState(() => Date.now())
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)

  const hasAccount = snap.status.state === 'signed-in' || snap.status.state === 'expired'
  const visible = zhipuRoute && hasAccount

  useEffect(() => {
    if (!visible && open) {
      setOpen(false)
      setConfirmKind(undefined)
    }
  }, [visible, open])

  const updateCoords = useCallback((): void => {
    const el = triggerRef.current
    if (el === null || typeof window === 'undefined') return
    const rect = el.getBoundingClientRect()
    const right = Math.max(12, window.innerWidth - rect.right)
    const bottom = Math.max(12, window.innerHeight - rect.top + 8)
    setCoords({ right, bottom })
  }, [])

  const closeAndReturnFocus = useCallback((returnFocus: boolean): void => {
    setOpen(false)
    setConfirmKind(undefined)
    if (returnFocus) triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return undefined
    updateCoords()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeAndReturnFocus(true)
      }
    }
    const onPointerDown = (event: MouseEvent): void => {
      const target = event.target as Node | null
      if (target === null) return
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return
      closeAndReturnFocus(false)
    }
    const onResize = (): void => { updateCoords() }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open, updateCoords, closeAndReturnFocus])

  useEffect(() => {
    if (!open) return undefined
    const timer = setInterval(() => { setNow(Date.now()) }, 1_000)
    return () => { clearInterval(timer) }
  }, [open])

  if (!visible) return null

  const locale = currentLocale()
  const isExpired = snap.status.state === 'expired'
  const pct = leadPercentage(snap.quota)
  const tone = isExpired
    ? 'danger'
    : pct === null
      ? 'normal'
      : pct <= 0
        ? 'danger'
        : pct <= 20
          ? 'warning'
          : 'normal'

  const chipText = isExpired
    ? t('composerQuotaExpired')
    : pct === null
      ? '--'
      : `${new Intl.NumberFormat(locale, { maximumFractionDigits: pct >= 10 ? 0 : 1 }).format(pct)}%`

  const resetEntries = [
    { kind: 'five_hour' as const, label: 'resetDialogFiveHour' as const, state: snap.resets.fiveHour },
    { kind: 'week' as const, label: 'resetDialogWeek' as const, state: snap.resets.week },
  ].filter(entry => entry.state.status === 'available' && entry.state.count > 0)
  const grantCount = resetEntries.reduce((sum, entry) => sum + entry.state.count, 0)

  const buckets = summarizeBuckets(snap.quota, locale, t)
  const showBooster = snap.boosterPack != null && snap.boosterPack.available
  const errorMsg = snap.resets.fiveHour.error ?? snap.resets.week.error

  const popover = open && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={popoverRef}
        role="dialog"
        aria-label={t('composerQuotaTooltip')}
        className={styles.popoverCard}
        style={{ right: `${String(coords.right)}px`, bottom: `${String(coords.bottom)}px` } as CSSProperties}
      >
        <div className={styles.popoverHead}>
          <div>
            <h4 className={styles.popoverTitle}>{t('composerQuotaTooltip')}</h4>
            <span className={styles.popoverMeta}>
              {snap.refreshing
                ? t('composerLoading')
                : snap.quota === undefined
                  ? t('unavailable')
                  : snap.quota.stale
                    ? t('quotaStale')
                    : t('quotaUpdatedAt', { time: resetTimeText(locale, snap.quota.fetchedAt, 'dateTime') })}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-label={t('refresh')}
            onClick={() => { void store.refresh() }}
          >
            <IconRefreshOutlineRegular size={14} />
          </Button>
        </div>

        {isExpired && snap.status.state === 'expired' ? (
          <div className={styles.popoverExpired} role="alert">
            <span>{t('planExpiredAlert')}</span>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const { deployment, planKind } = snap.status.account
                closeAndReturnFocus(false)
                void store.beginLogin(deployment, planKind)
                onOpenSettings()
              }}
            >
              {t('planReSignIn')}
            </Button>
          </div>
        ) : (
          <div className={styles.popoverBody}>
            {buckets.length === 0 ? (
              <span className={styles.popoverMeta}>{snap.refreshing ? t('composerLoading') : t('unavailable')}</span>
            ) : (
              buckets.map((bucket) => {
                const resetLabel = resetTimeText(locale, bucket.nextResetTime, 'dateTime')
                return (
                  <div key={bucket.id} className={styles.popoverRow}>
                    <div className={styles.popoverRowHead}>
                      <span className={styles.popoverRowName}>{bucket.label}</span>
                      <span className={styles.popoverRowValue}>{bucket.valueText}</span>
                    </div>
                    <div className={styles.popoverBar}>
                      <div
                        className={styles.popoverBarFill}
                        style={{ ...shareScale(bucket.percentageRemaining ?? undefined), backgroundColor: bucket.color } as CSSProperties}
                      />
                    </div>
                    {resetLabel === undefined ? null : (
                      <span className={styles.popoverSubMeta}>{resetLabel}</span>
                    )}
                  </div>
                )
              })
            )}

            {!showBooster || snap.boosterPack == null ? null : (
              <div className={styles.popoverRow}>
                <div className={styles.popoverRowHead}>
                  <span className={styles.popoverRowName}>{t('quotaBoosterTitle')}</span>
                  <span className={styles.popoverRowValue}>
                    {snap.boosterPack.remainingPercentage !== undefined
                      ? `${snap.boosterPack.remainingPercentage.toFixed(snap.boosterPack.remainingPercentage >= 10 ? 0 : 1)}%`
                      : String(snap.boosterPack.remaining ?? '--')}
                  </span>
                </div>
                <div className={styles.popoverBar}>
                  <div
                    className={styles.popoverBarFill}
                    style={{ ...shareScale(snap.boosterPack.remainingPercentage), backgroundColor: LIMIT_COLORS.tools } as CSSProperties}
                  />
                </div>
              </div>
            )}

            {resetEntries.length === 0 ? null : (
              <div className={styles.popoverResetList}>
                {resetEntries.map((entry) => {
                  const seconds = remainingSeconds(entry.state.expiresAt, now)
                  const confirming = confirmKind === entry.kind
                  return (
                    <div key={entry.kind} className={styles.popoverResetRow}>
                      <div>
                        <span>{t(entry.label)}</span>
                        {entry.state.expiresAt === undefined ? null : (
                          <div className={styles.popoverSubMeta}>
                            {t('resetExpiresIn', { time: countdownText(seconds, t) })}
                          </div>
                        )}
                      </div>
                      {confirming ? (
                        <div>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={snap.resetting}
                            onClick={() => {
                              setConfirmKind(undefined)
                              void store.spendReset(entry.kind, detail => detail === '' ? t('resetFailed') : `${t('resetFailed')} ${detail}`)
                            }}
                          >
                            {t('composerConfirmReset')}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setConfirmKind(undefined) }}
                          >
                            {t('composerCancelReset')}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={snap.resetting}
                          onClick={() => { setConfirmKind(entry.kind) }}
                        >
                          {t('reset')}
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {errorMsg === undefined ? null : <p className={styles.error}>{errorMsg}</p>}
          </div>
        )}

        <div className={styles.popoverFooter}>
          <button
            type="button"
            className={styles.popoverLink}
            onClick={() => {
              closeAndReturnFocus(false)
              onOpenSettings()
            }}
          >
            {t('composerOpenSettings')}
          </button>
        </div>
      </div>,
      document.body,
    )
    : null

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.chipTrigger}
        data-tone={tone}
        aria-label={t('composerQuotaTooltip')}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => { setOpen(previous => !previous); setConfirmKind(undefined) }}
      >
        <span className={styles.chipDot} aria-hidden="true" />
        <span className={styles.chipLabel}>{chipText}</span>
        {grantCount > 0 && !isExpired ? (
          <span className={styles.chipResetTag} title={t('composerResetGrantBadge', { count: grantCount })}>
            <IconSparkleRegular size={10} />
            {grantCount}
          </span>
        ) : null}
      </button>
      {popover}
    </>
  )
}
