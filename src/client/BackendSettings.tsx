/**
 * The runtime capability switches and live native MCP connector status card.
 *
 * All five volatile settings (`search`, `reader`, `zread`, `zhPrompt`, and
 * `mcpToolLoading`) read/write through the host `settings` namespace and take
 * effect immediately via `McpConnector`, while live server connection states
 * and account readiness come from `@Remote zhipuPlan/connectorStatus`.
 *
 * @module dsh-zhipu-plan/client/BackendSettings
 */

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type {
  McpToolLoadingMode,
  PlanBackendSettingKey,
  PlanBackendSettingsSnapshot,
  ZhipuConnectorReadiness,
  ZhipuConnectorStatus,
  ZhipuMcpServerState,
} from './plan-types.ts'
import type { PlanLocaleKey } from './locales.ts'
import type { PlanQuotaStore } from './quota-store.ts'
import { styles } from './styles.ts'

/** This page's copy seat. */
type Translate = (key: PlanLocaleKey, params?: Record<string, unknown>) => string

/** Host operations the switches need, injected by the registration. */
export interface BackendSettingsProps {
  readonly t: Translate
  /** Read the resolved switches, or undefined when the namespace is absent. */
  readonly load: () => Promise<PlanBackendSettingsSnapshot | undefined>
  /** Write one switch and return the refreshed snapshot. */
  readonly save: (
    key: PlanBackendSettingKey,
    value: boolean | McpToolLoadingMode,
  ) => Promise<PlanBackendSettingsSnapshot>
  /** Read live MCP connector readiness and per-server states. */
  readonly loadConnectorStatus?: () => Promise<ZhipuConnectorStatus | undefined>
  /** Shared quota/status store; refreshes connector status when account status changes. */
  readonly store?: PlanQuotaStore
  /** Switch the settings panel to the Plan Account view for sign-in / recovery. */
  readonly onOpenAccount?: () => void
}

interface RowSpec {
  readonly key: PlanBackendSettingKey
  readonly label: PlanLocaleKey
  readonly hint: PlanLocaleKey
  readonly tint: string
  readonly glyph: ReactNode
}

const ROWS: readonly RowSpec[] = [
  {
    key: 'search',
    label: 'backendSearch',
    hint: 'backendSearchHint',
    tint: '#0A84FF',
    glyph: (
      <svg className={styles.backendIconGlyph} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <circle cx="7" cy="7" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10.4 10.4 13.6 13.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 'reader',
    label: 'backendReader',
    hint: 'backendReaderHint',
    tint: '#64D2FF',
    glyph: (
      <svg className={styles.backendIconGlyph} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M9.1 2H5.2C4.5 2 4 2.5 4 3.2v9.6c0 .7.5 1.2 1.2 1.2h5.6c.7 0 1.2-.5 1.2-1.2V5.9L9.1 2z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M9 2.3v2.9h3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6.2 8.4h3.6M6.2 10.6h2.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 'zread',
    label: 'backendZread',
    hint: 'backendZreadHint',
    tint: '#BF5AF2',
    glyph: (
      <svg className={styles.backendIconGlyph} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <circle cx="4.2" cy="4.1" r="1.9" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="4.2" cy="11.9" r="1.9" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="11.8" cy="4.1" r="1.9" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4.2 6V10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M11.8 6c0 3-2.7 3.6-5 4.1-1.2.3-2.1 1-2.5 1.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 'zhPrompt',
    label: 'backendPromptLanguage',
    hint: 'backendPromptLanguageHint',
    tint: '#8E8E93',
    glyph: (
      <svg className={styles.backendIconGlyph} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M4.6 12.6 8 3.6 11.4 12.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 9.6H10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 'mcpToolLoading',
    label: 'backendToolLoading',
    hint: 'backendToolLoadingHint',
    tint: '#30D158',
    glyph: (
      <svg className={styles.backendIconGlyph} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M8.8 2.2 4.3 8.8h3.4l-.5 5 4.5-6.6H8.3l.5-5z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
  },
]

const SKELETON_SLOTS = [0, 1, 2, 3, 4] as const

const READINESS_KEYS: Readonly<Record<Exclude<ZhipuConnectorReadiness, 'ready'>, PlanLocaleKey>> = {
  'signed-out': 'backendNotReadySignedOut',
  expired: 'backendNotReadyExpired',
  'missing-credential': 'backendNotReadyCredential',
  'manager-unavailable': 'backendManagerUnavailable',
}

const SERVER_STATE_KEYS: Readonly<Record<ZhipuMcpServerState, PlanLocaleKey>> = {
  connected: 'backendServerStateConnected',
  connecting: 'backendServerStateConnecting',
  failed: 'backendServerStateFailed',
  disabled: 'backendServerStateDisabled',
  inactive: 'backendServerStateInactive',
  'awaiting-credential': 'backendServerStateAwaitingCredential',
  'awaiting-oauth': 'backendServerStateAwaitingOauth',
  unavailable: 'backendServerStateUnavailable',
}

function isSwitchChecked(
  key: PlanBackendSettingKey,
  snapshot: PlanBackendSettingsSnapshot | undefined,
  optimistic: Partial<Record<PlanBackendSettingKey, boolean | McpToolLoadingMode>>,
): boolean {
  const value = optimistic[key] ?? snapshot?.settings[key]
  if (key === 'mcpToolLoading') return value !== 'eager'
  return value === true
}

/** Render capability switches, readiness banner, and native MCP server status. */
export function BackendSettings(props: BackendSettingsProps): ReactNode {
  const { t, load, save, loadConnectorStatus, store, onOpenAccount } = props
  const [snapshot, setSnapshot] = useState<PlanBackendSettingsSnapshot>()
  const [connector, setConnector] = useState<ZhipuConnectorStatus>()
  const [loadFailed, setLoadFailed] = useState(false)
  const [pending, setPending] = useState<PlanBackendSettingKey>()
  const [failedKey, setFailedKey] = useState<PlanBackendSettingKey>()
  const [optimistic, setOptimistic] = useState<Partial<Record<PlanBackendSettingKey, boolean | McpToolLoadingMode>>>({})

  const refreshConnector = useCallback((): void => {
    if (loadConnectorStatus === undefined) return
    void loadConnectorStatus().then(
      (value) => { setConnector(value) },
      () => {},
    )
  }, [loadConnectorStatus])

  useEffect(() => {
    let current = true
    setLoadFailed(false)
    void load().then(
      (value) => { if (current) setSnapshot(value) },
      () => { if (current) setLoadFailed(true) },
    )
    if (loadConnectorStatus !== undefined) {
      void loadConnectorStatus().then(
        (value) => { if (current) setConnector(value) },
        () => {},
      )
    }
    return () => { current = false }
  }, [load, loadConnectorStatus])

  useEffect(() => {
    if (store === undefined || loadConnectorStatus === undefined) return undefined
    let previousState = store.getSnapshot().status.state
    let settleTimer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = store.subscribe(() => {
      const nextState = store.getSnapshot().status.state
      if (nextState === previousState) return
      previousState = nextState
      refreshConnector()
      if (settleTimer !== undefined) clearTimeout(settleTimer)
      settleTimer = setTimeout(() => { refreshConnector() }, 600)
    })
    return () => {
      if (settleTimer !== undefined) clearTimeout(settleTimer)
      unsubscribe()
    }
  }, [store, loadConnectorStatus, refreshConnector])

  const toggle = useCallback(async (key: PlanBackendSettingKey) => {
    if (pending !== undefined || snapshot === undefined || !snapshot.writable) return
    const nextValue: boolean | McpToolLoadingMode = key === 'mcpToolLoading'
      ? (isSwitchChecked(key, snapshot, optimistic) ? 'eager' : 'on-demand')
      : !isSwitchChecked(key, snapshot, optimistic)
    setPending(key)
    setFailedKey(undefined)
    setOptimistic(prior => ({ ...prior, [key]: nextValue }))
    try {
      setSnapshot(await save(key, nextValue))
      refreshConnector()
    } catch {
      setFailedKey(key)
    } finally {
      setPending(undefined)
      setOptimistic((prior) => {
        if (prior[key] === undefined) return prior
        const rest = { ...prior }
        delete rest[key]
        return rest
      })
    }
  }, [optimistic, pending, refreshConnector, save, snapshot])

  const loading = snapshot === undefined && !loadFailed
  const frozen = snapshot !== undefined && !snapshot.writable
  const readiness = connector?.readiness
  const readinessKey = readiness !== undefined && readiness !== 'ready'
    ? READINESS_KEYS[readiness]
    : undefined
  const showAccountCta = onOpenAccount !== undefined
    && (readiness === 'signed-out' || readiness === 'expired' || readiness === 'missing-credential')

  return (
    <section className={styles.backendCard}>
      <header className={styles.backendHead}>
        <p className={styles.backendSubtitle}>{t('backendHint')}</p>
        {readinessKey !== undefined ? (
          <div className={styles.backendWarnRow} role="status">
            <p className={styles.backendWarn}>{t(readinessKey)}</p>
            {showAccountCta ? (
              <button type="button" className={styles.backendWarnAction} onClick={onOpenAccount}>
                {t('backendOpenAccount')}
              </button>
            ) : undefined}
          </div>
        ) : undefined}
      </header>
      {loadFailed ? (
        <p className={styles.backendLoadError}>{t('backendLoadFailed')}</p>
      ) : loading ? (
        <div className={styles.backendList} aria-busy="true">
          {SKELETON_SLOTS.map(slot => (
            <div key={slot} className={styles.backendSkeletonRow}>
              <span className={styles.backendSkeletonIcon} />
              <span className={styles.backendSkeletonText}>
                <span className={styles.backendSkeletonBar} />
                <span className={styles.backendSkeletonBar} />
              </span>
              <span className={styles.backendSkeletonSwitch} />
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.backendList}>
          {ROWS.map((spec) => {
            const checked = isSwitchChecked(spec.key, snapshot, optimistic)
            return (
              <div key={spec.key} className={styles.backendRowSlot}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={t(spec.label)}
                  aria-disabled={pending === spec.key}
                  className={styles.backendRow}
                  disabled={frozen}
                  onClick={() => { void toggle(spec.key) }}
                >
                  <span
                    className={styles.backendIcon}
                    style={{ '--dzp-be-tint': spec.tint } as CSSProperties}
                  >
                    {spec.glyph}
                  </span>
                  <span className={styles.backendText}>
                    <span className={styles.backendRowTitle}>{t(spec.label)}</span>
                    <span className={styles.backendRowDesc}>{t(spec.hint)}</span>
                  </span>
                  {pending === spec.key ? <span className={styles.backendSpinner} /> : undefined}
                  <span className={styles.backendSwitchTrack}>
                    <span className={styles.backendSwitchKnob} />
                  </span>
                </button>
                {failedKey === spec.key ? (
                  <p className={styles.backendRowError}>{t('backendSaveFailed')}</p>
                ) : undefined}
              </div>
            )
          })}
        </div>
      )}
      {connector !== undefined && connector.servers.length > 0 ? (
        <div className={styles.backendServerPanel}>
          <h4 className={styles.backendServerHeading}>{t('backendConnectorsTitle')}</h4>
          <div className={styles.backendServerList}>
            {connector.servers.map(server => (
              <div key={server.id} className={styles.backendServerRow}>
                <span className={styles.backendServerName}>{server.id}</span>
                <span className={styles.backendServerPill} data-state={server.state}>
                  <span className={styles.backendServerDot} aria-hidden="true" />
                  {t(SERVER_STATE_KEYS[server.state])}
                </span>
                {server.message === undefined ? undefined : (
                  <p className={styles.backendServerMsg}>{server.message}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : undefined}
      <p className={styles.backendFootnote}>{t('backendFootnote')}</p>
      {frozen ? <p className={styles.backendReadOnly}>{t('backendReadOnly')}</p> : undefined}
    </section>
  )
}
