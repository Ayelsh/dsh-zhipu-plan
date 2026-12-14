/**
 * The plan page: the Zhipu coding-plan account.
 *
 * State lives in the shared `PlanQuotaStore` (`./quota-store.ts`) so both
 * Settings (`PlanPanel`) and any active Composer chips stay synchronized and
 * share a single throttled poll loop. When mounted standalone (e.g. preview or
 * render smoke without a shared store), a local `PlanQuotaStore` instance is
 * created automatically from the injected callback props.
 *
 * @module dsh-zhipu-plan/client/PlanPanel
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { PlanLocaleKey } from './locales.ts'
import type {
  PlanAccount,
  PlanBoosterPackSnapshot,
  PlanLoginState,
  PlanMcpQuotaSnapshot,
  PlanQuota,
  PlanResetKind,
  PlanResetStatus,
  PlanUsageRange,
  PlanUsageReport,
  ZhipuPlanStatus,
} from './plan-types.ts'
import { QuotaSection } from './QuotaSection.tsx'
import { PlanQuotaStore, useSharedQuotaStore } from './quota-store.ts'
import { PlanUsagePanel } from './PlanUsagePanel.tsx'
import { SignInCard } from './SignInCard.tsx'
import { resetTimeText } from './quota.ts'
import { staggerAt, styles } from './styles.ts'

/** This page's copy seat. */
type Translate = (key: PlanLocaleKey, params?: Record<string, unknown>) => string

/** Host operations the panel needs, injected by the registration. */
export interface PlanPanelProps {
  readonly t: Translate
  readonly store?: PlanQuotaStore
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
  readonly loadUsage: (range: PlanUsageRange, signal?: AbortSignal) => Promise<PlanUsageReport | undefined>
  readonly loadResetStatus: () => Promise<PlanResetStatus | undefined>
  readonly useReset: (kind: PlanResetKind, idempotencyKey: string) => Promise<void>
  readonly requestResetOpportunity: (
    idempotencyKey: string,
  ) => Promise<{ readonly granted: true } | { readonly granted: false; readonly nextTryAt: number }>
  readonly markResetHistoryRead: () => Promise<void>
  readonly currentLocale: () => string
}

const COMPLETION_NOTICE_MS = 8_000
const SKELETON_ROWS = 3

/** One labelled account fact, as the sheet's `heroRow` lays it out. */
function FactRow(props: { readonly label: string; readonly value: ReactNode; readonly stale?: boolean }): ReactNode {
  const { label, value, stale = false } = props
  return (
    <div className={styles.heroRow}>
      <dt className={styles.heroLabel}>{label}</dt>
      <dd className={`${styles.heroValue}${stale ? ` ${styles.heroValueStale}` : ''}`}>{value}</dd>
    </div>
  )
}

/**
 * Render the plan page backed by the shared (or standalone local) quota store.
 */
export function PlanPanel(props: PlanPanelProps): ReactNode {
  const { t, loadUsage, currentLocale } = props

  const latestProps = useRef(props)
  latestProps.current = props
  const fallbackStore = useMemo(() => new PlanQuotaStore({
    loadAccount: () => latestProps.current.loadAccount(),
    loadStatus: latestProps.current.loadStatus === undefined ? undefined : () => latestProps.current.loadStatus!(),
    beginLogin: (d, k) => latestProps.current.beginLogin(d, k),
    loadLoginState: () => latestProps.current.loadLoginState(),
    cancelLogin: () => latestProps.current.cancelLogin(),
    logout: () => latestProps.current.logout(),
    refreshCredential: latestProps.current.refreshCredential === undefined ? undefined : () => latestProps.current.refreshCredential!(),
    loadQuota: () => latestProps.current.loadQuota(),
    loadBoosterPack: latestProps.current.loadBoosterPack === undefined ? undefined : () => latestProps.current.loadBoosterPack!(),
    loadMcpQuota: latestProps.current.loadMcpQuota === undefined ? undefined : () => latestProps.current.loadMcpQuota!(),
    loadResetStatus: () => latestProps.current.loadResetStatus(),
    useReset: (kind, key) => latestProps.current.useReset(kind, key),
    requestResetOpportunity: key => latestProps.current.requestResetOpportunity(key),
    markResetHistoryRead: () => latestProps.current.markResetHistoryRead(),
  }), [])

  useEffect(() => {
    return () => {
      if (props.store === undefined) fallbackStore.dispose()
    }
  }, [props.store, fallbackStore])

  const activeStore = props.store ?? fallbackStore
  const state = useSharedQuotaStore(activeStore, true)

  const [deployment, setDeployment] = useState<'bigmodel' | 'zai'>('zai')
  const [planKind, setPlanKind] = useState<PlanAccount['planKind']>('individual-coding-plan')
  const [refreshingCred, setRefreshingCred] = useState(false)
  const [credFeedback, setCredFeedback] = useState<{ readonly ok: boolean; readonly text: string } | undefined>()
  const [now, setNow] = useState(() => Date.now())

  const { loaded, status, loginState, quota, boosterPack, mcpQuota, resets, resetting, notice } = state
  const account = status.state === 'signed-out' ? undefined : status.account
  const expired = status.state === 'expired'

  const countingDown = resets.fiveHour.expiresAt !== undefined || resets.week.expiresAt !== undefined
  useEffect(() => {
    if (!countingDown) return
    const timer = setInterval(() => { setNow(Date.now()) }, 1_000)
    return () => { clearInterval(timer) }
  }, [countingDown])

  const signIn = (): void => {
    void activeStore.beginLogin(deployment, planKind).catch((error: unknown) => {
      console.warn('zhipu-plan: sign-in rejected:', error)
    })
  }

  const reSignIn = (targetDeployment: PlanAccount['deployment'], targetPlanKind: PlanAccount['planKind']): void => {
    setDeployment(targetDeployment)
    setPlanKind(targetPlanKind)
    void activeStore.beginLogin(targetDeployment, targetPlanKind).catch((error: unknown) => {
      console.warn('zhipu-plan: re-sign-in rejected:', error)
    })
  }

  const onRefreshCredential = (): void => {
    if (props.refreshCredential === undefined || refreshingCred) return
    setRefreshingCred(true)
    setCredFeedback(undefined)
    activeStore.refreshCredential().then(
      () => { setCredFeedback({ ok: true, text: t('planRefreshDone') }) },
      (error: unknown) => {
        const reason = error instanceof Error && error.message.trim() !== '' ? error.message.trim() : 'unknown'
        setCredFeedback({ ok: false, text: t('planRefreshFailed', { reason }) })
      },
    ).finally(() => { setRefreshingCred(false) })
  }

  if (!loaded) {
    return (
      <div className={styles.page}>
        <p className={styles.status} role="status">{t('planPending')}</p>
        <div className={styles.hero} aria-hidden="true">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className={styles.skeletonRow}>
              <span className={styles.skeleton} data-wide="true" />
              <span className={styles.skeleton} />
            </div>
          ))}
        </div>
        <div className={styles.quotaCards} aria-hidden="true">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div key={index} className={styles.quotaCard} style={staggerAt(index)}>
              <span className={styles.skeleton} data-wide="true" />
              <span className={styles.skeleton} data-figure="true" />
              <span className={styles.skeleton} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const locale = currentLocale()
  const errorText = resets.fiveHour.error ?? resets.week.error

  if (account === undefined || loginState.state === 'waiting' || loginState.state === 'failed') {
    return (
      <div className={styles.page}>
        {loginState.state === 'failed' ? <p className={styles.error} role="status">{loginState.message}</p> : null}
        <SignInCard
          t={t}
          loginState={loginState.state === 'failed' ? { state: 'idle' } : loginState}
          deployment={deployment}
          planKind={planKind}
          onDeployment={setDeployment}
          onPlanKind={setPlanKind}
          onSignIn={signIn}
          onCancel={() => { void activeStore.cancelLogin() }}
        />
      </div>
    )
  }

  const completedNotice = notice === undefined || Date.now() - notice.at > COMPLETION_NOTICE_MS
    ? undefined
    : notice.kind

  const teamScope = account.organizationName !== undefined || account.organizationId !== undefined
    ? `${account.organizationName ?? account.organizationId}${account.projectName ?? account.projectId ? ` / ${account.projectName ?? account.projectId}` : ''}`
    : undefined

  return (
    <div className={styles.page}>
      {!expired ? null : (
        <div className={styles.error} role="alert">
          <span>{t('planExpiredAlert')}</span>
          <Button
            variant="primary"
            size="sm"
            onClick={() => { reSignIn(account.deployment, account.planKind) }}
          >
            {t('planReSignIn')}
          </Button>
        </div>
      )}
      <section className={styles.hero}>
        <dl className={styles.heroFacts}>
          <FactRow label={t('planAccount')} value={account.accountLabel} />
          <FactRow
            label={t('planDeployment')}
            value={t(account.deployment === 'zai' ? 'planDeploymentZai' : 'planDeploymentBigmodel')}
          />
          <FactRow label={t('planKind')} value={t(planKindKey(account.planKind))} />
          {teamScope === undefined ? null : <FactRow label={t('planTeamScope')} value={teamScope} />}
          {account.jwtExpiresAt === undefined ? null : (
            <FactRow
              label={t('planTokenExpiry')}
              stale={expired || account.jwtExpired}
              value={expired || account.jwtExpired
                ? t('planTokenExpired')
                : resetTimeText(locale, account.jwtExpiresAt, 'dateTime')}
            />
          )}
        </dl>
        <div className={styles.heroFooter}>
          <div className={styles.heroMeta}>
            <span className={styles.heroMetaItem}>{t('localNote')}</span>
          </div>
          <div className={styles.heroActions}>
            {account.planKind !== 'team-coding-plan' || props.refreshCredential === undefined ? null : (
              <Button
                variant="outline"
                size="sm"
                disabled={refreshingCred}
                onClick={onRefreshCredential}
              >
                {refreshingCred ? t('planRefreshingCredential') : t('planRefreshCredential')}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => { void activeStore.logout() }}
            >
              {t('planSignOut')}
            </Button>
          </div>
        </div>
      </section>

      {credFeedback === undefined ? null : (
        <p className={credFeedback.ok ? styles.notice : styles.error} role="status">{credFeedback.text}</p>
      )}

      {expired ? null : (
        <>
          <QuotaSection
            t={t}
            locale={locale}
            quota={quota}
            boosterPack={boosterPack}
            resets={resets}
            resetting={resetting}
            onReset={(kind) => {
              void activeStore.spendReset(kind, detail => detail === '' ? t('resetFailed') : `${t('resetFailed')} ${detail}`)
            }}
            onRefresh={() => { void activeStore.refresh() }}
            now={now}
          />

          {completedNotice === undefined ? null : (
            <p className={styles.notice} role="status">
              {t(completedNotice === 'five_hour' ? 'resetDoneFiveHour' : 'resetDoneWeek')}
            </p>
          )}
          {errorText === undefined ? null : <p className={styles.error} role="status">{errorText}</p>}

          <PlanUsagePanel t={t} loadUsage={loadUsage} mcpQuota={mcpQuota} />
        </>
      )}
    </div>
  )
}

/** The dictionary key naming one plan kind. */
function planKindKey(kind: PlanAccount['planKind']): 'planKindIndividual' | 'planKindTeam' | 'planKindStart' {
  if (kind === 'team-coding-plan') return 'planKindTeam'
  if (kind === 'start-plan') return 'planKindStart'
  return 'planKindIndividual'
}
