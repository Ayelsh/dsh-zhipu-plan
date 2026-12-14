window.__ModuleLoader__.load({ id: "dsh-zhipu-plan", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  NS: () => NS,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/wire/schemas.js
var import_zod = require("zod");
function cached(factory) {
  let value;
  return () => value ??= factory();
}
var deploymentSchema = cached(() => import_zod.z.union([import_zod.z.literal("bigmodel"), import_zod.z.literal("zai")]));
var planKindSchema = cached(
  () => import_zod.z.union([import_zod.z.literal("individual-coding-plan"), import_zod.z.literal("team-coding-plan"), import_zod.z.literal("start-plan")])
);
var acceptedResultSchema = cached(
  () => import_zod.z.object({
    accepted: import_zod.z.literal(true)
  })
);
var voidResultSchema = cached(() => import_zod.z.void());
var loginStateResultSchema = cached(
  () => import_zod.z.union([
    import_zod.z.object({ state: import_zod.z.literal("idle").readonly() }),
    import_zod.z.object({ state: import_zod.z.literal("waiting").readonly(), authorizeUrl: import_zod.z.string().readonly().optional() }),
    import_zod.z.object({ state: import_zod.z.literal("failed").readonly(), message: import_zod.z.string().readonly() }),
    import_zod.z.object({ state: import_zod.z.literal("signed-in").readonly() })
  ])
);
var quotaLimitSchema = cached(
  () => import_zod.z.object({
    type: import_zod.z.string().readonly(),
    unit: import_zod.z.number().readonly().optional(),
    number: import_zod.z.number().readonly().optional(),
    usage: import_zod.z.number().readonly().optional(),
    currentValue: import_zod.z.number().readonly().optional(),
    remaining: import_zod.z.number().readonly().optional(),
    percentage: import_zod.z.number().readonly().optional(),
    nextResetTime: import_zod.z.number().readonly().optional(),
    usageDetails: import_zod.z.array(
      import_zod.z.object({
        modelCode: import_zod.z.string().readonly().optional(),
        displayName: import_zod.z.string().readonly().optional(),
        usage: import_zod.z.number().readonly().optional()
      })
    ).readonly().optional()
  })
);
var startBalanceBucketSchema = cached(
  () => import_zod.z.object({
    bucketId: import_zod.z.string().readonly(),
    showName: import_zod.z.string().readonly(),
    meter: import_zod.z.string().readonly().optional(),
    totalUnits: import_zod.z.number().readonly().optional(),
    remainingUnits: import_zod.z.number().readonly().optional(),
    usedUnits: import_zod.z.number().readonly().optional(),
    percentage: import_zod.z.number().readonly().optional(),
    expiresAt: import_zod.z.number().readonly().optional(),
    periodEnd: import_zod.z.number().readonly().optional()
  })
);
var startPlanQuotaSchema = cached(
  () => import_zod.z.object({
    planName: import_zod.z.string().readonly().optional(),
    status: import_zod.z.string().readonly().optional(),
    buckets: import_zod.z.array(startBalanceBucketSchema()).readonly()
  })
);
var quotaResultSchema = cached(
  () => import_zod.z.object({
    deployment: deploymentSchema().readonly(),
    fetchedAt: import_zod.z.number().readonly(),
    stale: import_zod.z.boolean().readonly(),
    level: import_zod.z.string().readonly().optional(),
    limits: import_zod.z.array(quotaLimitSchema()).readonly(),
    primary: quotaLimitSchema().readonly().optional(),
    startPlan: startPlanQuotaSchema().readonly().optional()
  })
);
var boosterPackBucketSchema = cached(
  () => import_zod.z.object({
    id: import_zod.z.string().readonly().optional(),
    name: import_zod.z.string().readonly().optional(),
    remaining: import_zod.z.number().readonly().optional(),
    total: import_zod.z.number().readonly().optional(),
    used: import_zod.z.number().readonly().optional(),
    remainingPercentage: import_zod.z.number().readonly().optional(),
    expiresAt: import_zod.z.number().readonly().optional(),
    status: import_zod.z.string().readonly().optional()
  })
);
var boosterPackProductSchema = cached(
  () => import_zod.z.object({
    id: import_zod.z.string().readonly(),
    name: import_zod.z.string().readonly(),
    status: import_zod.z.string().readonly().optional(),
    description: import_zod.z.string().readonly().optional()
  })
);
var boosterPackResultSchema = cached(
  () => import_zod.z.union([
    import_zod.z.null(),
    import_zod.z.object({
      deployment: deploymentSchema().readonly(),
      fetchedAt: import_zod.z.number().readonly(),
      available: import_zod.z.boolean().readonly(),
      remaining: import_zod.z.number().readonly().optional(),
      total: import_zod.z.number().readonly().optional(),
      used: import_zod.z.number().readonly().optional(),
      remainingPercentage: import_zod.z.number().readonly().optional(),
      expiresAt: import_zod.z.number().readonly().optional(),
      status: import_zod.z.string().readonly().optional(),
      packs: import_zod.z.array(boosterPackBucketSchema()).readonly(),
      products: import_zod.z.array(boosterPackProductSchema()).readonly()
    })
  ])
);
var mcpQuotaItemSchema = cached(
  () => import_zod.z.object({
    name: import_zod.z.string().readonly(),
    used: import_zod.z.number().readonly().optional(),
    total: import_zod.z.number().readonly().optional(),
    remaining: import_zod.z.number().readonly().optional()
  })
);
var mcpQuotaResultSchema = cached(
  () => import_zod.z.union([
    import_zod.z.null(),
    import_zod.z.object({
      deployment: deploymentSchema().readonly(),
      fetchedAt: import_zod.z.number().readonly(),
      total: import_zod.z.number().readonly().optional(),
      used: import_zod.z.number().readonly().optional(),
      remaining: import_zod.z.number().readonly().optional(),
      remainingPercentage: import_zod.z.number().readonly().optional(),
      nextResetTime: import_zod.z.number().readonly().optional(),
      items: import_zod.z.array(mcpQuotaItemSchema()).readonly()
    })
  ])
);
var idempotencyKeySchema = cached(() => import_zod.z.string());
var resetClaimResultSchema = cached(
  () => import_zod.z.union([
    import_zod.z.object({ granted: import_zod.z.literal(true).readonly() }),
    import_zod.z.object({ granted: import_zod.z.literal(false).readonly(), nextTryAt: import_zod.z.number().readonly() })
  ])
);
var resetOpportunitySchema = cached(
  () => import_zod.z.object({
    expireAt: import_zod.z.number().readonly()
  })
);
var resetStatusResultSchema = cached(
  () => import_zod.z.object({
    fiveHour: import_zod.z.array(resetOpportunitySchema()).readonly(),
    week: import_zod.z.array(resetOpportunitySchema()).readonly(),
    fiveHourUsedAt: import_zod.z.number().readonly().optional(),
    weekUsedAt: import_zod.z.number().readonly().optional(),
    hasUnreadHistory: import_zod.z.boolean().readonly()
  })
);
var accountViewSchema = cached(
  () => import_zod.z.object({
    deployment: deploymentSchema().readonly(),
    planKind: planKindSchema().readonly(),
    accountId: import_zod.z.string().readonly(),
    accountLabel: import_zod.z.string().readonly(),
    organizationId: import_zod.z.string().readonly().optional(),
    projectId: import_zod.z.string().readonly().optional(),
    organizationName: import_zod.z.string().readonly().optional(),
    projectName: import_zod.z.string().readonly().optional(),
    accessTokenExpiresAt: import_zod.z.number().readonly().optional(),
    jwtExpiresAt: import_zod.z.number().readonly().optional(),
    jwtExpired: import_zod.z.boolean().readonly()
  })
);
var statusResultSchema = cached(
  () => import_zod.z.union([
    import_zod.z.object({ state: import_zod.z.literal("signed-out").readonly() }),
    import_zod.z.object({ state: import_zod.z.literal("signed-in").readonly(), account: accountViewSchema().readonly() }),
    import_zod.z.object({ state: import_zod.z.literal("expired").readonly(), account: accountViewSchema().readonly() })
  ])
);
var usageRangeSchema = cached(() => import_zod.z.union([import_zod.z.literal("7d"), import_zod.z.literal("30d"), import_zod.z.literal("all")]));
var timeZoneSchema = cached(() => import_zod.z.string());
var usageResultSchema = cached(
  () => import_zod.z.object({
    deployment: deploymentSchema().readonly(),
    range: usageRangeSchema().readonly(),
    fetchedAt: import_zod.z.number().readonly(),
    models: import_zod.z.object({
      days: import_zod.z.array(import_zod.z.string()).readonly(),
      calls: import_zod.z.number().readonly(),
      tokens: import_zod.z.number().readonly(),
      models: import_zod.z.array(
        import_zod.z.object({
          model: import_zod.z.string().readonly(),
          tokens: import_zod.z.number().readonly()
        })
      ).readonly()
    }).readonly(),
    tools: import_zod.z.object({
      searches: import_zod.z.number().readonly(),
      webReads: import_zod.z.number().readonly(),
      zreads: import_zod.z.number().readonly(),
      tools: import_zod.z.array(
        import_zod.z.object({
          tool: import_zod.z.string().readonly(),
          calls: import_zod.z.number().readonly()
        })
      ).readonly()
    }).readonly(),
    activity: import_zod.z.object({
      days: import_zod.z.array(
        import_zod.z.object({
          date: import_zod.z.string().readonly(),
          tokens: import_zod.z.number().readonly(),
          mcpCalls: import_zod.z.number().readonly()
        })
      ).readonly(),
      totalTokens: import_zod.z.number().readonly(),
      peakDayTokens: import_zod.z.number().readonly(),
      peakDay: import_zod.z.string().readonly().optional(),
      totalUsageMs: import_zod.z.number().readonly(),
      currentStreakDays: import_zod.z.number().readonly(),
      longestStreakDays: import_zod.z.number().readonly()
    }).readonly(),
    credits: import_zod.z.object({
      cacheHitRate: import_zod.z.number().readonly().optional(),
      offPeakRate: import_zod.z.number().readonly().optional(),
      totalCredits: import_zod.z.number().readonly().optional()
    }).readonly(),
    decodeSpeed: import_zod.z.object({
      days: import_zod.z.array(import_zod.z.string()).readonly(),
      proMax: import_zod.z.array(import_zod.z.number()).readonly(),
      lite: import_zod.z.array(import_zod.z.number()).readonly()
    }).readonly(),
    subscriptions: import_zod.z.array(
      import_zod.z.object({
        productName: import_zod.z.string().readonly(),
        status: import_zod.z.string().readonly(),
        inCurrentPeriod: import_zod.z.boolean().readonly(),
        autoRenew: import_zod.z.boolean().readonly(),
        renewTime: import_zod.z.string().readonly().optional(),
        billingCycle: import_zod.z.string().readonly().optional(),
        validRange: import_zod.z.string().readonly().optional(),
        period: import_zod.z.number().readonly().optional()
      })
    ).readonly()
  })
);
var resetKindSchema = cached(() => import_zod.z.union([import_zod.z.literal("five_hour"), import_zod.z.literal("week")]));
var mcpToolLoadingSchema = cached(() => import_zod.z.union([import_zod.z.literal("on-demand"), import_zod.z.literal("eager")]));
var mcpServerIdSchema = cached(
  () => import_zod.z.union([import_zod.z.literal("zhipu-web-search"), import_zod.z.literal("zhipu-web-reader"), import_zod.z.literal("zhipu-zread")])
);
var connectorReadinessSchema = cached(
  () => import_zod.z.union([
    import_zod.z.literal("ready"),
    import_zod.z.literal("signed-out"),
    import_zod.z.literal("expired"),
    import_zod.z.literal("missing-credential"),
    import_zod.z.literal("manager-unavailable")
  ])
);
var mcpServerStateSchema = cached(
  () => import_zod.z.union([
    import_zod.z.literal("disabled"),
    import_zod.z.literal("inactive"),
    import_zod.z.literal("connecting"),
    import_zod.z.literal("connected"),
    import_zod.z.literal("failed"),
    import_zod.z.literal("awaiting-credential"),
    import_zod.z.literal("awaiting-oauth"),
    import_zod.z.literal("unavailable")
  ])
);
var connectorServerStatusSchema = cached(
  () => import_zod.z.object({
    id: mcpServerIdSchema().readonly(),
    settingKey: import_zod.z.union([import_zod.z.literal("search"), import_zod.z.literal("reader"), import_zod.z.literal("zread")]).readonly(),
    enabled: import_zod.z.boolean().readonly(),
    registered: import_zod.z.boolean().readonly(),
    toolLoading: mcpToolLoadingSchema().readonly(),
    state: mcpServerStateSchema().readonly(),
    message: import_zod.z.string().readonly().optional()
  })
);
var connectorStatusResultSchema = cached(
  () => import_zod.z.object({
    readiness: connectorReadinessSchema().readonly(),
    deployment: deploymentSchema().readonly().optional(),
    managerAvailable: import_zod.z.boolean().readonly(),
    toolLoading: mcpToolLoadingSchema().readonly(),
    servers: import_zod.z.array(connectorServerStatusSchema()).readonly()
  })
);
function strictCodec(typeSymbol, create) {
  return { mode: "strict", typeSymbol, create };
}
function param(name, typeSymbol, create) {
  return { name, wire: name, source: "json", codec: strictCodec(typeSymbol, create) };
}
function directMethod(method, { parameters = [], cancellable = false, resultType, resultSchema, sourceLocation }) {
  const entry = {
    id: `dsh-zhipu-plan#zhipuPlan/${method}`,
    service: "zhipuPlan",
    namespace: "zhipuPlan",
    method,
    invocation: { kind: "direct" },
    parameters
  };
  if (cancellable) entry.cancellation = { parameter: "signal" };
  entry.result = strictCodec(resultType, resultSchema);
  if (sourceLocation) entry.sourceLocation = sourceLocation;
  return entry;
}
var ZHIPU_PLAN_INVOCATIONS = [
  directMethod("beginLogin", {
    parameters: [
      param("deployment", "dsh-zhipu-plan/types#ZhipuPlanDeployment", deploymentSchema),
      param("planKind", "dsh-zhipu-plan/types#ZhipuPlanKind", planKindSchema)
    ],
    cancellable: true,
    resultType: "dsh-zhipu-plan#zhipuPlan/beginLogin:result",
    resultSchema: acceptedResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 473, column: 9 }
  }),
  directMethod("boosterPack", {
    cancellable: true,
    resultType: "dsh-zhipu-plan/types#PlanBoosterPackSnapshot",
    resultSchema: boosterPackResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 190, column: 9 }
  }),
  directMethod("cancelLogin", {
    resultType: "dsh-zhipu-plan#zhipuPlan/cancelLogin:result",
    resultSchema: voidResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 513, column: 3 }
  }),
  directMethod("connectorStatus", {
    resultType: "dsh-zhipu-plan/types#ZhipuConnectorStatus",
    resultSchema: connectorStatusResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 175, column: 9 }
  }),
  directMethod("loginState", {
    resultType: "dsh-zhipu-plan/types#ZhipuPlanLoginState",
    resultSchema: loginStateResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 504, column: 3 }
  }),
  directMethod("logout", {
    resultType: "dsh-zhipu-plan#zhipuPlan/logout:result",
    resultSchema: voidResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 521, column: 9 }
  }),
  directMethod("markResetHistoryRead", {
    cancellable: true,
    resultType: "dsh-zhipu-plan#zhipuPlan/markResetHistoryRead:result",
    resultSchema: voidResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 405, column: 9 }
  }),
  directMethod("mcpQuota", {
    cancellable: true,
    resultType: "dsh-zhipu-plan/types#PlanMcpQuotaSnapshot",
    resultSchema: mcpQuotaResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 195, column: 9 }
  }),
  directMethod("quota", {
    cancellable: true,
    resultType: "dsh-zhipu-plan/types#PlanQuotaSnapshot",
    resultSchema: quotaResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 244, column: 9 }
  }),
  directMethod("refreshCredential", {
    resultType: "dsh-zhipu-plan#zhipuPlan/refreshCredential:result",
    resultSchema: acceptedResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 452, column: 9 }
  }),
  directMethod("requestResetOpportunity", {
    parameters: [
      param("idempotencyKey", "dsh-zhipu-plan#zhipuPlan/requestResetOpportunity:idempotencyKey", idempotencyKeySchema)
    ],
    cancellable: true,
    resultType: "dsh-zhipu-plan#zhipuPlan/requestResetOpportunity:result",
    resultSchema: resetClaimResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 382, column: 9 }
  }),
  directMethod("resetStatus", {
    cancellable: true,
    resultType: "dsh-zhipu-plan/types#PlanResetStatus",
    resultSchema: resetStatusResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 339, column: 9 }
  }),
  directMethod("status", {
    resultType: "dsh-zhipu-plan/types#ZhipuPlanStatus",
    resultSchema: statusResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 228, column: 9 }
  }),
  directMethod("usage", {
    parameters: [
      param("range", "dsh-zhipu-plan/types#PlanUsageRange", usageRangeSchema),
      param("timeZone", "dsh-zhipu-plan#zhipuPlan/usage:timeZone", timeZoneSchema)
    ],
    cancellable: true,
    resultType: "dsh-zhipu-plan/types#PlanUsageReport",
    resultSchema: usageResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 300, column: 9 }
  }),
  directMethod("useReset", {
    parameters: [
      param("kind", "dsh-zhipu-plan/types#PlanResetKind", resetKindSchema),
      param("idempotencyKey", "dsh-zhipu-plan#zhipuPlan/useReset:idempotencyKey", idempotencyKeySchema)
    ],
    cancellable: true,
    resultType: "dsh-zhipu-plan#zhipuPlan/useReset:result",
    resultSchema: voidResultSchema,
    sourceLocation: { file: "src/host/service.ts", line: 361, column: 9 }
  })
];

// src/wire/typert-remote-client.js
var TYPERT_REMOTE = {
  package: "dsh-zhipu-plan",
  descriptors: ZHIPU_PLAN_INVOCATIONS
};
var typert_remote_client_default = TYPERT_REMOTE;

// src/client/BackendSettings.tsx
var import_react = require("react");

// src/client/styles.ts
var STYLE_CLASSES = [
  // The shell's own wrapper around this page; the two-view shell and its bar.
  "panel",
  "shell",
  "tabs",
  "tabsThumb",
  "tab",
  "tabPanel",
  // The page itself.
  "page",
  "hero",
  "heroFacts",
  "heroRow",
  "heroLabel",
  "heroValue",
  "heroValueStale",
  "heroFooter",
  "heroMeta",
  "heroMetaItem",
  "heroActions",
  // Feedback: load, notes, warnings, errors, the completion notice, the spinner.
  "status",
  "note",
  "warning",
  "error",
  "notice",
  "spinner",
  // The stand-in a surface shows while it is still being read.
  "skeleton",
  "skeletonRow",
  "emptyState",
  // Sections: the head, the title, the meta line, the one action in a head.
  "section",
  "sectionHead",
  "sectionTitle",
  "sectionTitleGroup",
  "sectionMeta",
  "cardAction",
  // Quota: the grid of bucket cards, their figures, their bars.
  "quotaCards",
  "quotaCard",
  "quotaCardHead",
  "quotaCardLabel",
  "quotaCardFigures",
  "quotaCardValue",
  "quotaCardReset",
  "quotaBar",
  "quotaBarFill",
  "resetBadge",
  "resetBadgeCountdown",
  "resetEntry",
  "resetDone",
  "resetPending",
  // The reset dialog.
  "dialogBody",
  "dialogSection",
  "dialogSectionTitle",
  "dialogUsageRow",
  "dialogUsageLabel",
  "dialogUsageValue",
  "dialogUsageMeta",
  "dialogResetRow",
  "dialogResetInfo",
  "dialogResetLabel",
  "dialogResetMeta",
  "countPill",
  // Labelled facts, and the usage tables behind the quota.
  "facts",
  "factRow",
  "factLabel",
  "factValue",
  // The activity figures as a grid of labelled numbers, and the line a table
  // closes with when its rows have a total.
  "stats",
  "stat",
  "statLabel",
  "statValue",
  "statMeta",
  "usageTotal",
  "rangeTabs",
  "rangeThumb",
  "rangeTab",
  "usagePanel",
  "usageSwap",
  "usageProgress",
  "usageStatus",
  "usageFailure",
  "usageRetry",
  "usageSection",
  "usageSectionHead",
  "usageBlock",
  "usageTable",
  // Signing in: the card, the two pickers, the authorize notice, its actions.
  "signInCard",
  "pickers",
  "signInActions",
  "pickerRow",
  "picker",
  "authorize",
  "authorizeLink",
  // The runtime capability switches above the account card: one translucent
  // material, its grouped rows, and the states a row can hold.
  "backendCard",
  "backendHead",
  "backendSubtitle",
  "backendWarn",
  "backendWarnRow",
  "backendWarnAction",
  "backendList",
  "backendRowSlot",
  "backendRow",
  "backendIcon",
  "backendIconGlyph",
  "backendText",
  "backendRowTitle",
  "backendRowDesc",
  "backendSpinner",
  "backendSwitchTrack",
  "backendSwitchKnob",
  "backendRowError",
  "backendLoadError",
  "backendServerPanel",
  "backendServerHeading",
  "backendServerList",
  "backendServerRow",
  "backendServerName",
  "backendServerPill",
  "backendServerDot",
  "backendServerMsg",
  "backendFootnote",
  "backendReadOnly",
  "backendSkeletonRow",
  "backendSkeletonIcon",
  "backendSkeletonText",
  "backendSkeletonBar",
  "backendSkeletonSwitch",
  // Composer input-bar quota chip and its body-portaled popover.
  "chipTrigger",
  "chipDot",
  "chipLabel",
  "chipResetTag",
  "popoverCard",
  "popoverHead",
  "popoverTitle",
  "popoverMeta",
  "popoverBody",
  "popoverRow",
  "popoverRowHead",
  "popoverRowName",
  "popoverRowValue",
  "popoverBar",
  "popoverBarFill",
  "popoverSubMeta",
  "popoverResetList",
  "popoverResetRow",
  "popoverExpired",
  "popoverFooter",
  "popoverLink"
];
var PREFIX = "dzp-";
var MOTION = `
.dzp-page {
  --dzp-ease: cubic-bezier(0.2, 0.9, 0.2, 1);
  --dzp-ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --dzp-fast: 130ms;
  --dzp-base: 220ms;
  --dzp-settle: 520ms;
}
`;
var SHEET = `
${MOTION}
/* The settings column scrolls with no top padding of its own, so the page keeps
   the air the shell's ambient field needs. Without it the field's rounded
   corners are cut by the scroll container, and the bar reads as clipped. */
.dzp-panel { display: block; min-width: 0; padding: 16px 0 6px; }

/* ---- the two views: the ambient field and the bar ----------------------- */

/* The capability switches and the account are separate subjects, so they are
   chosen rather than stacked: one view is on screen at a time and the bar says
   which. What makes the surface read as glass is the field behind it \u2014 a wide,
   soft tint the cards' own backdrops refract. The field carries light only,
   never a surface, so nothing translucent is stacked on something translucent. */
.dzp-page, .dzp-shell {
  --dzp-glass: rgba(255, 255, 255, 0.58);
  --dzp-glass-strong: rgba(255, 255, 255, 0.8);
  --dzp-glass-edge: rgba(255, 255, 255, 0.72);
  --dzp-glass-hair: rgba(0, 0, 0, 0.07);
  --dzp-glass-sheen: linear-gradient(168deg, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0) 46%);
  --dzp-glass-blur: blur(26px) saturate(180%);
  --dzp-glass-shadow:
    0 1px 1px rgba(0, 0, 0, 0.03),
    0 10px 28px -10px rgba(0, 0, 0, 0.14),
    0 28px 56px -28px rgba(0, 0, 0, 0.2);
}
body[data-ds-dark-theme] .dzp-page, body[data-ds-dark-theme] .dzp-shell {
    --dzp-glass: rgba(28, 28, 30, 0.52);
    --dzp-glass-strong: rgba(58, 58, 60, 0.72);
    --dzp-glass-edge: rgba(255, 255, 255, 0.12);
    --dzp-glass-hair: rgba(255, 255, 255, 0.1);
    --dzp-glass-sheen: linear-gradient(168deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0) 46%);
  --dzp-glass-shadow:
    0 1px 1px rgba(0, 0, 0, 0.24),
    0 12px 32px -12px rgba(0, 0, 0, 0.5),
    0 32px 64px -32px rgba(0, 0, 0, 0.6);
}
.dzp-shell {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}
.dzp-shell::before {
  content: '';
  position: absolute;
  inset: -12px -14px -14px;
  z-index: -1;
  border-radius: 26px;
  background:
    radial-gradient(70% 50% at 14% 4%, rgba(10, 132, 255, 0.26), rgba(10, 132, 255, 0) 66%),
    radial-gradient(58% 42% at 98% 2%, rgba(191, 90, 242, 0.24), rgba(191, 90, 242, 0) 68%),
    radial-gradient(86% 58% at 56% 112%, rgba(100, 210, 255, 0.22), rgba(100, 210, 255, 0) 70%);
  pointer-events: none;
}
body[data-ds-dark-theme] .dzp-shell::before {
  background:
    radial-gradient(70% 50% at 14% 4%, rgba(10, 132, 255, 0.3), rgba(10, 132, 255, 0) 66%),
    radial-gradient(58% 42% at 98% 2%, rgba(191, 90, 242, 0.28), rgba(191, 90, 242, 0) 68%),
    radial-gradient(86% 58% at 56% 112%, rgba(100, 210, 255, 0.2), rgba(100, 210, 255, 0) 70%);
}

/* The bar: one glass track, one pill painted behind the labels. The pill is a
   single element that travels, so a selection reads as one object moving
   rather than as two backgrounds cross-fading. */
.dzp-tabs {
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  padding: 3px;
  border-radius: 13px;
  background: rgba(120, 120, 128, 0.16);
  box-shadow:
    inset 0 0 0 0.5px var(--dzp-glass-hair),
    inset 0 1px 2px rgba(0, 0, 0, 0.05);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  backdrop-filter: blur(14px) saturate(160%);
}
.dzp-tabsThumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--dzp-tab-count, 2));
  border-radius: 10px;
  background-color: var(--dzp-glass-strong);
  background-image: var(--dzp-glass-sheen);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  backdrop-filter: blur(20px) saturate(180%);
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge),
    0 1px 2px rgba(0, 0, 0, 0.08),
    0 4px 12px -4px rgba(0, 0, 0, 0.16);
  transform: translateX(calc(var(--dzp-tab-index, 0) * 100%));
  transition: transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
  pointer-events: none;
}
.dzp-tab {
  position: relative;
  z-index: 1;
  min-height: 30px;
  padding: 5px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  letter-spacing: -0.005em;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    color 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.dzp-tab:hover { color: var(--dsw-alias-label-primary); }
/* The press is answered on the way down, not on the way up. */
.dzp-tab:active { transform: scale(0.97); transition: transform 0s; }
.dzp-tab[aria-selected='true'] {
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.dzp-tab:focus-visible {
  outline: 3px solid rgba(10, 132, 255, 0.4);
  outline-offset: 2px;
}
/* The view settles in from the value already on screen: a short lift, never a
   fade from black, so a switch reads as content arriving rather than loading. */
.dzp-tabPanel {
  min-width: 0;
  animation: dzp-tab-in 340ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.dzp-tabPanel[hidden] { display: none; }
@keyframes dzp-tab-in {
  from { opacity: 0; transform: translateY(8px) scale(0.994); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.dzp-page, .dzp-dialogBody, .dzp-dialogSection, .dzp-signInCard,
.dzp-pickers, .dzp-facts, .dzp-usageSection, .dzp-usageBlock, .dzp-authorize,
.dzp-hero, .dzp-heroFacts, .dzp-quotaSection { display: flex; flex-direction: column; }
.dzp-page { gap: 22px; min-width: 0; }
.dzp-dialogBody { gap: 20px; }
.dzp-dialogSection { gap: 10px; }
/* The window's groups are one surface with a hairline between them, not a stack
   of cards: the material groups the figures, and the rule only marks where one
   group ends and the next begins. */
.dzp-usageSection { gap: 0; }
.dzp-usageSection > * { padding-top: 16px; }
.dzp-usageSection > *:first-child { padding-top: 0; }
.dzp-usageSection > * + * { border-top: 0.5px solid var(--dsw-alias-border-l1); }
.dzp-usageBlock { gap: 8px; }
.dzp-facts { gap: 0; margin: 0; padding: 0; }
.dzp-heroFacts { gap: 0; margin: 0; }

/* ---- feedback ---------------------------------------------------------- */

.dzp-status, .dzp-note, .dzp-warning, .dzp-error, .dzp-notice {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  letter-spacing: 0.005em;
  color: var(--dsw-alias-label-tertiary);
}
.dzp-note { font-size: 12px; line-height: 18px; }
.dzp-warning { color: var(--dsw-alias-state-warn-label); }
.dzp-error { color: var(--dsw-alias-state-error-secondary); }
/* The one line that reports something the user caused; it arrives, then stays. */
.dzp-notice {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--dsw-alias-state-success-primary);
  font-weight: 500;
  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;
}
/* A waiting state says so with motion, so an unchanged screen is not read as a
   hung one. */
.dzp-spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1.5px solid var(--dsw-alias-interactive-bg-hover-solid);
  border-top-color: var(--dsw-alias-label-tertiary);
  animation: dzp-spin 720ms linear infinite;
}

/* A surface that has been asked for but has not answered yet is stood in for by
   a block of its own shape. The sweep runs on the compositor: it says "still
   coming" without moving the layout around it. */
.dzp-skeleton {
  display: block;
  width: 96px;
  height: 12px;
  border-radius: 4px;
  background: var(--dsw-alias-interactive-bg-hover-solid);
  opacity: 0.5;
  animation: dzp-breathe 1.6s var(--dzp-ease) infinite;
}
.dzp-skeleton[data-wide='true'] { width: 132px; }
.dzp-skeleton[data-figure='true'] { width: 64px; height: 20px; border-radius: 6px; }
.dzp-skeletonRow { display: flex; align-items: center; gap: 14px; padding: 3px 0; }
.dzp-skeletonRow .dzp-skeleton:first-child { width: 88px; height: 10px; }
/* Inside a table cell the block fills the column it is standing in for. */
.dzp-skeleton[data-cell='true'] { width: 100%; max-width: 160px; }
table td .dzp-skeleton { margin-left: auto; }
table td:first-child .dzp-skeleton { margin-left: 0; }

/* "Nothing here" is a fact about the window, said once, in the middle of the
   surface the data would have filled. */
.dzp-emptyState {
  margin: 0;
  padding: 28px 0;
  text-align: center;
  font-size: 13px;
  line-height: 20px;
  letter-spacing: 0.005em;
  color: var(--dsw-alias-label-tertiary);
  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;
}

/* ---- the account block ------------------------------------------------- */

/* One raised surface for everything about the account. The material is what
   groups it; no rule is needed around the rows inside. */
.dzp-hero {
  gap: 16px;
  padding: 18px 20px 20px;
  border-radius: 18px;
  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));
  background-image: var(--dzp-glass-sheen, none);
  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),
    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));
  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;
}
.dzp-heroRow {
  display: flex;
  align-items: baseline;
  gap: 14px;
  min-width: 0;
  padding: 3px 0;
}
.dzp-heroLabel {
  flex: 0 0 88px;
  font-size: 12px;
  line-height: 18px;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-tertiary);
}
.dzp-heroValue {
  margin: 0;
  min-width: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
  letter-spacing: -0.005em;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
/* An expired credential is the one account fact worth flagging in colour. */
.dzp-heroValueStale { color: var(--dsw-alias-state-warn-label); }
.dzp-heroFooter {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.dzp-heroMeta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-tertiary);
}
.dzp-heroMetaItem { display: inline-flex; align-items: center; gap: 6px; }
.dzp-heroMetaItem + .dzp-heroMetaItem::before {
  content: '';
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.5;
}
.dzp-heroActions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  flex: 0 0 auto;
}

/* ---- the section head -------------------------------------------------- */

.dzp-section { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dzp-sectionHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
}
.dzp-sectionTitle {
  margin: 0;
  font-size: 15px;
  line-height: 22px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--dsw-alias-label-primary);
}
/* A title and the pill that belongs to it read as one group at the head. */
.dzp-sectionTitleGroup {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}
.dzp-sectionMeta {
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
/* One glyph-sized action, sized for the pointer rather than for the text. */
.dzp-cardAction { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; flex: 0 0 auto; }

/* On a narrow surface the head stacks: the title keeps its own line and the
   timestamp and refresh control sit under it, right-aligned. */
@media (max-width: 560px) {
  .dzp-sectionHead { row-gap: 6px; }
  .dzp-sectionTitleGroup { flex: 1 0 100%; }
}

/* ---- the quota cards --------------------------------------------------- */

.dzp-quotaSection { gap: 12px; }
.dzp-quotaCards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(172px, 1fr));
  gap: 10px;
  min-width: 0;
}
.dzp-quotaCard {
  position: relative;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 16px;
  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));
  background-image: var(--dzp-glass-sheen, none);
  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),
    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));
  transition:
    background-color var(--dzp-fast) var(--dzp-ease),
    box-shadow var(--dzp-fast) var(--dzp-ease),
    transform var(--dzp-fast) var(--dzp-ease-out);
  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;
  animation-delay: var(--dzp-stagger, 0ms);
}
.dzp-quotaCard:hover {
  background-color: var(--dzp-glass-strong, rgba(255, 255, 255, 0.8));
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),
    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));
}
.dzp-quotaCard:active { transform: scale(0.996); }
.dzp-quotaCardHead {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 18px;
  min-width: 0;
}
.dzp-quotaCardLabel {
  font-size: 12px;
  line-height: 18px;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dzp-quotaCardFigures {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
/* The figure is the focal point: large, tight, and on the tabular grid so it
   cannot jitter as the number changes. */
.dzp-quotaCardValue {
  font-size: 26px;
  line-height: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}
.dzp-quotaCardReset {
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The bar is painted once at full width and scaled to the remaining share, so a
   new snapshot animates on the compositor instead of re-laying out, and the
   change reads as the value moving rather than as a redraw. A bucket below a
   tenth keeps a sliver of colour, so "nearly spent" still reads as a bar rather
   than as an empty track. */
.dzp-quotaBar {
  height: 5px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--dsw-alias-interactive-bg-hover);
}
.dzp-quotaBarFill {
  width: 100%;
  height: 100%;
  min-width: 4px;
  border-radius: inherit;
  transform-origin: 0 50%;
  transform: scaleX(var(--dzp-fill, 0));
  transition: transform var(--dzp-settle) var(--dzp-ease), background-color var(--dzp-base) linear;
  will-change: transform;
}

/* ---- the reset affordances --------------------------------------------- */

/* The one control here that spends something, so it reads as a control: a pill,
   a fill, and a press that lands on the pointer. */
.dzp-resetEntry, .dzp-resetBadge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 9px;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-state-success-tertiary);
  color: var(--dsw-alias-state-success-primary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.01em;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background var(--dzp-fast) var(--dzp-ease),
    transform var(--dzp-fast) var(--dzp-ease-out);
}
.dzp-resetEntry:hover, .dzp-resetBadge:hover { background: var(--dsw-alias-interactive-bg-hover-accent); }
.dzp-resetEntry:active, .dzp-resetBadge:active { transform: scale(0.94); }
.dzp-resetBadge { height: 24px; padding: 0 10px; font-size: 12px; }
.dzp-resetBadgeCountdown {
  margin-left: 2px;
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
}
/* A reset in flight is reported with the spinner rather than a bare word. */
.dzp-resetPending {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-tertiary);
}
.dzp-resetDone {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-state-success-primary);
  animation: dzp-pop var(--dzp-base) var(--dzp-ease-out) both;
}

/* ---- the reset dialog -------------------------------------------------- */

.dzp-dialogSectionTitle {
  margin: 0;
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-tertiary);
}
/* Rows are separated by a hairline between neighbours rather than by a box
   each, which is what makes a list read as one surface. */
.dzp-dialogUsageRow {
  display: grid;
  grid-template-columns: minmax(96px, 1fr) 64px minmax(96px, auto);
  align-items: center;
  gap: 6px 12px;
  min-height: 46px;
  padding: 10px 2px;
}
.dzp-dialogUsageRow + .dzp-dialogUsageRow { border-top: 0.5px solid var(--dsw-alias-border-l1); }
.dzp-dialogUsageRow .dzp-quotaBar { grid-column: 1 / -1; }
.dzp-dialogUsageLabel {
  font-size: 13px;
  line-height: 18px;
  letter-spacing: 0.005em;
  color: var(--dsw-alias-label-primary);
}
.dzp-dialogUsageValue {
  font-size: 14px;
  line-height: 18px;
  font-weight: 500;
  text-align: right;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}
.dzp-dialogUsageMeta {
  font-size: 11px;
  line-height: 16px;
  text-align: right;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dzp-dialogResetRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 2px;
}
.dzp-dialogResetRow + .dzp-dialogResetRow { border-top: 0.5px solid var(--dsw-alias-border-l1); }
.dzp-dialogResetInfo { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.dzp-dialogResetLabel {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  letter-spacing: -0.005em;
  color: var(--dsw-alias-label-primary);
}
.dzp-dialogResetMeta {
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}
.dzp-countPill {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--dsw-alias-state-success-tertiary);
  color: var(--dsw-alias-state-success-primary);
  font-size: 11px;
  font-weight: 500;
}

/* ---- the runtime capability switches ---------------------------------- */

/* One translucent material for the whole card: what groups the rows is the
   surface itself, so nothing inside carries a background of its own. The
   hairline, the top-edge light, and the layered shadow are what make the
   material read as raised rather than drawn. */
.dzp-backendCard {
  --dzp-be-bg: rgba(255, 255, 255, 0.62);
  --dzp-be-edge: rgba(0, 0, 0, 0.06);
  --dzp-be-topline: rgba(255, 255, 255, 0.5);
  --dzp-be-label: rgba(0, 0, 0, 0.9);
  --dzp-be-secondary: rgba(0, 0, 0, 0.6);
  --dzp-be-tertiary: rgba(0, 0, 0, 0.38);
  --dzp-be-hair: rgba(0, 0, 0, 0.08);
  --dzp-be-press: rgba(120, 120, 128, 0.12);
  --dzp-be-skeleton: rgba(120, 120, 128, 0.22);
  --dzp-be-track: rgba(120, 120, 128, 0.32);
  --dzp-be-on: #34C759;
  --dzp-be-warn: #B25F00;
  --dzp-be-error: #FF453A;
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--dzp-glass-hair, var(--dzp-be-edge));
  border-radius: 18px;
  background-color: var(--dzp-glass, var(--dzp-be-bg));
  background-image: var(--dzp-glass-sheen, none);
  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(20px) saturate(180%));
  backdrop-filter: var(--dzp-glass-blur, blur(20px) saturate(180%));
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge, var(--dzp-be-topline)),
    var(--dzp-glass-shadow, 0 8px 24px rgba(0, 0, 0, 0.08));
  animation: dzp-be-in 320ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
body[data-ds-dark-theme] .dzp-backendCard {
    --dzp-be-bg: rgba(28, 28, 30, 0.62);
    --dzp-be-edge: rgba(255, 255, 255, 0.08);
    --dzp-be-topline: rgba(255, 255, 255, 0.08);
    --dzp-be-label: rgba(255, 255, 255, 0.92);
    --dzp-be-secondary: rgba(255, 255, 255, 0.6);
    --dzp-be-tertiary: rgba(255, 255, 255, 0.38);
    --dzp-be-hair: rgba(255, 255, 255, 0.14);
    --dzp-be-skeleton: rgba(120, 120, 128, 0.32);
    --dzp-be-on: #30D158;
  --dzp-be-warn: #FF9F0A;
  box-shadow: inset 0 1px 0 var(--dzp-be-topline), 0 8px 24px rgba(0, 0, 0, 0.32);
}

.dzp-backendHead { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 2px 2px 13px; }
.dzp-backendSubtitle {
  margin: 0;
  font-size: 12.5px;
  line-height: 17px;
  letter-spacing: -0.005em;
  color: var(--dzp-be-secondary);
}
/* The tools run on the plan credential; without it the switches still flip
   but nothing answers. */
.dzp-backendWarn {
  margin: 3px 0 0;
  font-size: 12.5px;
  line-height: 17px;
  color: var(--dzp-be-warn);
}
.dzp-backendWarnRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
  padding: 8px 10px;
  border-radius: 9px;
  background: rgba(255, 149, 0, 0.12);
  border: 1px solid rgba(255, 149, 0, 0.25);
}
.dzp-backendWarnAction {
  flex: none;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid currentColor;
  background: transparent;
  color: var(--dzp-be-warn);
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  cursor: pointer;
}
.dzp-backendWarnAction:hover { background: rgba(255, 149, 0, 0.16); }

.dzp-backendList { display: flex; flex-direction: column; min-width: 0; }
.dzp-backendRowSlot { position: relative; display: flex; flex-direction: column; min-width: 0; }
/* A hairline between neighbours that starts beside the text, not at the
   card's edge; the icon column reads as part of the row above it. */
.dzp-backendRowSlot + .dzp-backendRowSlot::after {
  content: '';
  position: absolute;
  top: 0;
  left: 40px;
  right: 0;
  height: 1px;
  background: var(--dzp-be-hair);
}

/* The row is the switch: one button across the whole width, keyboard
   toggleable, with the track as its rightmost element. */
.dzp-backendRow {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 48px;
  padding: 8px 2px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
/* Press feedback lands on pointer-down and fades out on release: the
   transition belongs to the resting state only. */
.dzp-backendRow:active { background-color: var(--dzp-be-press); transition: none; }
.dzp-backendRow:disabled { opacity: 0.45; cursor: not-allowed; }
.dzp-backendRow:focus-visible {
  outline: 3px solid rgba(10, 132, 255, 0.4);
  outline-offset: 2px;
}
/* Stays ours: containment against host skins (for example dsh-liquid-glass,
   which restyles every [role='switch'] as a switch track \u2014 a solid accent
   fill, a capsule radius, and its own inset light). The row carries the switch
   role for its semantics, but the track is the span at its end; the row itself
   is a hit area on the card's surface, so it must not borrow that material.
   The declaration is important on purpose: the skin's own
   [role='switch'][aria-checked='true'] outranks a single class, and only the
   important bit keeps the row transparent whatever the injection order. */
.dzp-backendRow[role='switch'],
.dzp-backendRow[role='switch']:hover,
.dzp-backendRow[role='switch'][aria-checked='true'],
.dzp-backendRow[role='switch'][aria-checked='false'] {
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-radius: 10px !important;
}
/* The press tint is the one background the row owns; it still lands, and it
   still lands on pointer-down. */
.dzp-backendRow[role='switch']:active {
  background-color: var(--dzp-be-press) !important;
  transition: none;
}

/* Icon tile: a solid system tint with a white stroke glyph. */
.dzp-backendIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--dzp-be-tint, #0A84FF);
  color: #fff;
}
.dzp-backendIconGlyph { display: block; width: 16px; height: 16px; }

.dzp-backendText { display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; min-width: 0; }
.dzp-backendRowTitle {
  font-size: 14px;
  line-height: 18px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--dzp-be-label);
}
.dzp-backendRowDesc {
  font-size: 12.5px;
  line-height: 1.35;
  color: var(--dzp-be-secondary);
}

/* A write in flight: a 14px conic sweep beside the track, while the track
   holds the optimistically flipped value. */
.dzp-backendSpinner {
  flex: 0 0 auto;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: conic-gradient(from 0deg, rgba(120, 120, 128, 0), var(--dzp-be-secondary));
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));
  animation: dzp-spin 800ms linear infinite;
}

/* The switch: a 51x31 track and a 27px knob that settles without
   overshooting. */
.dzp-backendSwitchTrack {
  position: relative;
  flex: 0 0 auto;
  width: 51px;
  height: 31px;
  border-radius: 999px;
  background: var(--dzp-be-track);
  transition:
    width 120ms cubic-bezier(0.2, 0.8, 0.2, 1),
    background-color 200ms ease-out;
}
.dzp-backendRow[aria-checked='true'] .dzp-backendSwitchTrack { background: var(--dzp-be-on); }
.dzp-backendSwitchKnob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 27px;
  height: 27px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
  transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.dzp-backendRow[aria-checked='true'] .dzp-backendSwitchKnob { transform: translateX(20px); }
/* The iOS stretch: while the row is held the track widens and the knob grows
   a touch; both answer within 120ms. */
.dzp-backendRow:active .dzp-backendSwitchTrack { width: 55px; }
.dzp-backendRow:active .dzp-backendSwitchKnob {
  transform: scale(1.06);
  transition: transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.dzp-backendRow:active[aria-checked='true'] .dzp-backendSwitchKnob { transform: translateX(20px) scale(1.06); }

/* A refused write is the row's own fact, said under the row it belongs to. */
.dzp-backendRowError {
  margin: 0;
  padding: 0 2px 8px 40px;
  font-size: 12px;
  line-height: 16px;
  color: var(--dzp-be-error);
  animation: dzp-be-fade 160ms ease-out both;
}
.dzp-backendLoadError {
  margin: 0;
  padding: 0 2px 4px;
  font-size: 12.5px;
  line-height: 17px;
  color: var(--dzp-be-error);
  animation: dzp-be-fade 160ms ease-out both;
}

.dzp-backendServerPanel {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--dzp-be-hair);
}
.dzp-backendServerHeading {
  margin: 0 0 6px;
  padding: 0 2px;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  color: var(--dzp-be-secondary);
}
.dzp-backendServerList {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.dzp-backendServerRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 5px 4px;
  font-size: 12.5px;
  line-height: 17px;
}
.dzp-backendServerName {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: var(--dzp-be-primary);
}
.dzp-backendServerPill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  line-height: 15px;
  background: var(--dzp-be-hover);
  color: var(--dzp-be-secondary);
}
.dzp-backendServerDot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: currentColor;
}
.dzp-backendServerPill[data-state='connected'] { color: var(--dzp-be-on); background: rgba(52, 199, 89, 0.14); }
.dzp-backendServerPill[data-state='connecting'] { color: #0A84FF; background: rgba(10, 132, 255, 0.14); }
.dzp-backendServerPill[data-state='failed'] { color: var(--dzp-be-error); background: rgba(255, 59, 48, 0.14); }
.dzp-backendServerPill[data-state='awaiting-credential'],
.dzp-backendServerPill[data-state='awaiting-oauth'] { color: var(--dzp-be-warn); background: rgba(255, 149, 0, 0.14); }
.dzp-backendServerMsg {
  width: 100%;
  margin: 0;
  font-size: 11.5px;
  line-height: 15px;
  color: var(--dzp-be-error);
}

.dzp-backendFootnote {
  margin: 10px 0 0;
  padding: 0 2px;
  font-size: 12px;
  line-height: 16px;
  color: var(--dzp-be-tertiary);
}
.dzp-backendReadOnly {
  margin: 4px 0 0;
  padding: 0 2px;
  font-size: 12px;
  line-height: 16px;
  color: var(--dzp-be-secondary);
}

/* The stand-in rows while the snapshot is still on its way. */
.dzp-backendSkeletonRow {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 8px 2px;
}
.dzp-backendSkeletonIcon {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--dzp-be-skeleton);
  animation: dzp-breathe 1.6s ease-in-out infinite;
}
.dzp-backendSkeletonText { display: flex; flex-direction: column; gap: 5px; flex: 1 1 auto; min-width: 0; }
.dzp-backendSkeletonBar {
  display: block;
  height: 12px;
  width: 46%;
  border-radius: 4px;
  background: var(--dzp-be-skeleton);
  animation: dzp-breathe 1.6s ease-in-out infinite;
}
.dzp-backendSkeletonBar + .dzp-backendSkeletonBar { width: 30%; }
.dzp-backendSkeletonSwitch {
  flex: 0 0 auto;
  width: 51px;
  height: 31px;
  border-radius: 999px;
  background: var(--dzp-be-skeleton);
  animation: dzp-breathe 1.6s ease-in-out infinite;
}

/* The card arrives once: rising into place with the settling curve. */
@keyframes dzp-be-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes dzp-be-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* ---- labelled facts and the usage tables ------------------------------- */

.dzp-factRow {
  display: flex;
  align-items: baseline;
  gap: 14px;
  min-width: 0;
  padding: 7px 0;
}
.dzp-factRow + .dzp-factRow { border-top: 0.5px solid var(--dsw-alias-border-l1); }
.dzp-factLabel {
  flex: 0 0 42%;
  max-width: 220px;
  font-size: 13px;
  line-height: 18px;
  letter-spacing: 0.005em;
  color: var(--dsw-alias-label-tertiary);
}
.dzp-factValue {
  margin: 0;
  min-width: 0;
  flex: 1 1 auto;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.dzp-usageTable { width: 100%; border-collapse: collapse; font-size: 13px; }
.dzp-usageTable th, .dzp-usageTable td {
  padding: 8px 10px;
  text-align: left;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
}
.dzp-usageTable thead th {
  padding-top: 4px;
  padding-bottom: 6px;
  border-bottom-color: var(--dsw-alias-border-l2);
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-tertiary);
}
.dzp-usageTable tbody tr { transition: background var(--dzp-fast) var(--dzp-ease); }
.dzp-usageTable tbody tr:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dzp-usageTable tbody tr:last-child td { border-bottom: 0; }
.dzp-usageTable td { color: var(--dsw-alias-label-primary); }
.dzp-usageTable td:not(:first-child), .dzp-usageTable th:not(:first-child) {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
/* Inside the card the table shares the card's content column: its first and last
   cells are flush with the text above it, so the figures read as the card's own
   rows rather than as a table dropped into it. */
.dzp-usageTable th:first-child, .dzp-usageTable td:first-child { padding-left: 0; }
.dzp-usageTable th:last-child, .dzp-usageTable td:last-child { padding-right: 0; }
/* The models table's total is a line under its rows, not a row among them. */
.dzp-usageTotal {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  letter-spacing: 0.005em;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}
.dzp-usageTotal > span:first-child { color: var(--dsw-alias-label-tertiary); }

/* ---- the activity figures ---------------------------------------------- */

/* The activity numbers are a grid of labelled figures rather than a list of
   label/value rows: each is a number first, so each gets its own column and its
   own size, and the eye compares them down the column. */
.dzp-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(118px, 1fr));
  gap: 14px 12px;
  margin: 0;
}
.dzp-stat { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dzp-stat[data-wide='true'] { grid-column: 1 / -1; }
.dzp-statLabel {
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-tertiary);
  overflow-wrap: anywhere;
}
.dzp-statValue {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 6px;
  min-width: 0;
  font-size: 17px;
  line-height: 22px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.dzp-stat:not([data-wide='true']) .dzp-statValue > span:first-child {
  flex: 0 0 auto;
  white-space: nowrap;
}
/* A figure whose text is a sentence rather than a number keeps the row's
   baseline without pretending to be a figure. */
.dzp-stat[data-wide='true'] .dzp-statValue {
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  letter-spacing: 0.005em;
}
.dzp-statMeta {
  font-size: 11px;
  line-height: 16px;
  font-weight: 400;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ---- the range control ------------------------------------------------- */

/* The same segmented control the page's own bar uses: one glass track, and one
   pill painted behind the labels that travels rather than cross-fading, so a
   change of window reads as one object moving rather than as three buttons
   blinking in turn. */
.dzp-rangeTabs {
  position: relative;
  display: inline-grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  padding: 3px;
  border-radius: 11px;
  background: rgba(120, 120, 128, 0.16);
  box-shadow:
    inset 0 0 0 0.5px var(--dzp-glass-hair),
    inset 0 1px 2px rgba(0, 0, 0, 0.05);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  backdrop-filter: blur(14px) saturate(160%);
}
.dzp-rangeThumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--dzp-range-count, 3));
  border-radius: 8px;
  background-color: var(--dzp-glass-strong);
  background-image: var(--dzp-glass-sheen);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  backdrop-filter: blur(20px) saturate(180%);
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge),
    0 1px 2px rgba(0, 0, 0, 0.08);
  transform: translateX(calc(var(--dzp-range-index, 0) * 100%));
  transition: transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
  pointer-events: none;
}
.dzp-rangeTab {
  position: relative;
  z-index: 1;
  border: 0;
  padding: 4px 10px;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  letter-spacing: 0.005em;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    color 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.dzp-rangeTab:hover { color: var(--dsw-alias-label-primary); }
.dzp-rangeTab:active { transform: scale(0.96); transition: transform 0s; }
.dzp-rangeTab[aria-selected='true'] {
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
/* While the chosen window is still being read, its own tab carries the quiet
   mark that says the strip is waiting. It rides inside the pill, so the
   control's geometry never moves. */
.dzp-rangeTab[data-loading='true']::after {
  content: '';
  position: absolute;
  inset-inline: 8px;
  bottom: 2px;
  height: 2px;
  border-radius: 1px;
  background: var(--dsw-alias-label-tertiary);
  animation: dzp-tabwait 900ms var(--dzp-ease) infinite;
}

/* ---- reading a window --------------------------------------------------- */

/* The panel is the tabpanel: one window's answer, and the motion and copy that
   say while that answer is on its way. */
/* The window's figures are a surface of their own: the same material as the
   cards above, so the lower half of the page is drawn, not left on the page. */
.dzp-usagePanel {
  position: relative;
  min-width: 0;
  padding: 16px 18px;
  border-radius: 16px;
  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));
  background-image: var(--dzp-glass-sheen, none);
  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),
    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));
  outline: none;
}
/* The panel is focusable so its rows can be scrolled from the keyboard; the ring
   is drawn outside the material rather than over it. */
.dzp-usagePanel:focus-visible {
  outline: 3px solid rgba(10, 132, 255, 0.4);
  outline-offset: 2px;
}
/* The chosen window's content travels in from the side the selection moved
   towards, so a switch has a direction rather than only a destination. */
.dzp-usageSwap { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.dzp-usageSwap[data-direction='next'] { animation: dzp-swap-next var(--dzp-base) var(--dzp-ease-out) both; }
.dzp-usageSwap[data-direction='prev'] { animation: dzp-swap-prev var(--dzp-base) var(--dzp-ease-out) both; }
/* An unanswered read is reported at the top of its own surface, not in the
   control: the tab is the control, this is the status. The sweep runs on one
   composited layer and never moves the layout around it. */
.dzp-usageProgress {
  height: 2px;
  overflow: hidden;
  border-radius: 1px;
  background: var(--dsw-alias-interactive-bg-hover);
}
.dzp-usageProgress::before {
  content: '';
  display: block;
  width: 36%;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, transparent, var(--dsw-alias-label-primary-dimmed), transparent);
  animation: dzp-sweep 1.05s var(--dzp-ease) infinite;
}
.dzp-usageStatus {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  letter-spacing: 0.005em;
  color: var(--dsw-alias-label-tertiary);
}
/* A failed read says so where its figures would have rendered, and offers the
   one action that can change the outcome. */
.dzp-usageFailure {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.dzp-usageRetry {
  border: 0;
  padding: 2px 8px;
  border-radius: calc(var(--dsw-radius-sm) - 2px);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  letter-spacing: 0.005em;
  cursor: pointer;
  transition:
    background var(--dzp-base) var(--dzp-ease),
    color var(--dzp-base) var(--dzp-ease),
    transform var(--dzp-fast) var(--dzp-ease-out);
}
.dzp-usageRetry:hover { color: var(--dsw-alias-label-primary); }
.dzp-usageRetry:active { transform: scale(0.96); }
/* The answered surface settles in once, in the same frame its figures replace
   the loading placeholder. */
.dzp-usageSection {
  animation: dzp-resolve var(--dzp-base) var(--dzp-ease-out) backwards;
}
/* A heading and the span it covers share one baseline. */
.dzp-usageSectionHead {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

/* ---- signing in -------------------------------------------------------- */

.dzp-signInCard {
  gap: 16px;
  max-width: 440px;
  min-width: 0;
  padding: 20px;
  border-radius: 18px;
  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));
  background-image: var(--dzp-glass-sheen, none);
  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));
  box-shadow:
    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),
    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));
  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;
}
.dzp-pickers { gap: 10px; }
.dzp-pickerRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dzp-picker {
  flex: 0 1 220px;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  transition: background var(--dzp-fast) var(--dzp-ease), box-shadow var(--dzp-fast) var(--dzp-ease);
}
.dzp-picker:hover { background: var(--dsw-alias-interactive-bg-hover-solid); }
.dzp-picker:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-2), 0 0 0 4px var(--dsw-alias-label-primary-dimmed);
}
.dzp-signInActions { display: flex; align-items: center; gap: 8px; }
.dzp-authorize { gap: 10px; align-items: flex-start; }
.dzp-authorizeLink {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-link);
}

/* ---- focus ------------------------------------------------------------- */

/* Pointer users never see a ring; keyboard users always do. */
.dzp-rangeTab:focus-visible, .dzp-usageRetry:focus-visible,
.dzp-resetEntry:focus-visible, .dzp-resetBadge:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-2), 0 0 0 4px var(--dsw-alias-label-primary-dimmed);
}

/* ---- motion ------------------------------------------------------------ */

@keyframes dzp-rise {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes dzp-pop {
  0% { opacity: 0; transform: scale(0.9); }
  60% { opacity: 1; transform: scale(1.03); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes dzp-spin {
  to { transform: rotate(360deg); }
}
@keyframes dzp-breathe {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 0.6; }
}
/* A read that has not answered yet: a sweep across the top line, the waiting
   mark under the chosen tab, and the content that resolves into place. */
@keyframes dzp-sweep {
  from { transform: translateX(-100%); }
  to { transform: translateX(280%); }
}
@keyframes dzp-tabwait {
  0%, 100% { opacity: 0.2; transform: scaleX(0.4); }
  50% { opacity: 0.75; transform: scaleX(1); }
}
@keyframes dzp-swap-next {
  from { opacity: 0; transform: translateX(8px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes dzp-swap-prev {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes dzp-resolve {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Reduced motion keeps every state change and drops the travel: the same
   information, without the movement. */
@media (prefers-reduced-motion: reduce) {
  .dzp-page *, .dzp-page *::before, .dzp-page *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-property: background, background-color, color, box-shadow, opacity !important;
    transition-duration: 120ms !important;
  }
  .dzp-quotaBarFill { transition: none !important; }
  .dzp-rangeThumb { transition: none !important; }
  .dzp-quotaCard:active, .dzp-resetEntry:active, .dzp-resetBadge:active, .dzp-rangeTab:active,
  .dzp-usageRetry:active {
    transform: none !important;
  }
}

/* Reduced transparency: the material goes solid rather than losing its
   edges. */
@media (prefers-reduced-transparency: reduce) {
  .dzp-quotaCard, .dzp-hero, .dzp-signInCard, .dzp-usagePanel {
    background: var(--dsw-alias-bg-layer-1);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .dzp-shell::before { background: none; }
  .dzp-tabs {
    background: var(--dsw-alias-interactive-bg-hover-solid);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .dzp-tabsThumb, .dzp-rangeThumb {
    background: var(--dsw-alias-bg-layer-1);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .dzp-rangeTabs {
    background: var(--dsw-alias-interactive-bg-hover-solid);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

/* More contrast: define the edges the hairline was carrying. */
@media (prefers-contrast: more) {
  .dzp-quotaCard, .dzp-hero, .dzp-signInCard, .dzp-picker, .dzp-rangeTabs, .dzp-tabs, .dzp-usagePanel {
    box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l3);
  }
  .dzp-rangeThumb { box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l3); }
}


/* The two-view shell's own preference answers: the bar stops travelling and
   the view keeps only its fade. */
@media (prefers-reduced-motion: reduce) {
  .dzp-shell *, .dzp-shell *::before, .dzp-shell *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-property: color, background-color, box-shadow, opacity !important;
    transition-duration: 120ms !important;
  }
  .dzp-tabsThumb { transition: none !important; }
  .dzp-tab:active { transform: none !important; }
  .dzp-tabPanel { animation: dzp-be-fade 160ms linear both !important; }
}

/* ---- Composer input-bar quota chip and body-portaled detail popover ----- */
.dzp-chipTrigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));
  background: var(--dsw-alias-bg-layer-2, transparent);
  color: var(--dsw-alias-label-secondary, inherit);
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 130ms ease, border-color 130ms ease, color 130ms ease;
}
.dzp-chipTrigger:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1));
  color: var(--dsw-alias-label-primary, inherit);
}
.dzp-chipTrigger:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #0A84FF);
  outline-offset: 1px;
}
.dzp-chipDot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary, #0A84FF);
  flex: none;
}
.dzp-chipTrigger[data-tone='warning'] {
  color: var(--dsw-alias-state-warning-primary, #FF9500);
  border-color: rgba(255, 149, 0, 0.35);
}
.dzp-chipTrigger[data-tone='warning'] .dzp-chipDot {
  background: var(--dsw-alias-state-warning-primary, #FF9500);
}
.dzp-chipTrigger[data-tone='danger'] {
  color: var(--dsw-alias-state-error-primary, #FF3B30);
  border-color: rgba(255, 59, 48, 0.38);
}
.dzp-chipTrigger[data-tone='danger'] .dzp-chipDot {
  background: var(--dsw-alias-state-error-primary, #FF3B30);
}
.dzp-chipLabel { font-variant-numeric: tabular-nums; }
.dzp-chipResetTag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  border-radius: 999px;
  background: rgba(52, 199, 89, 0.16);
  color: var(--dsw-alias-state-success-primary, #34C759);
  font-size: 10.5px;
  font-weight: 600;
}
.dzp-popoverCard {
  position: fixed;
  z-index: 1200;
  width: 312px;
  max-width: calc(100vw - 24px);
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));
  background: var(--dsw-alias-bg-layer-2, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dzp-popoverHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dzp-popoverTitle { margin: 0; font-size: 13px; font-weight: 600; }
.dzp-popoverMeta { font-size: 11.5px; color: var(--dsw-alias-label-tertiary, #6b7280); }
.dzp-popoverBody { display: flex; flex-direction: column; gap: 8px; }
.dzp-popoverRow { display: flex; flex-direction: column; gap: 4px; }
.dzp-popoverRowHead { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.dzp-popoverRowName { font-size: 12px; color: var(--dsw-alias-label-secondary, #4b5563); }
.dzp-popoverRowValue { font-size: 12.5px; font-weight: 600; font-variant-numeric: tabular-nums; }
.dzp-popoverBar {
  height: 5px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-3, rgba(128, 128, 128, 0.16));
  overflow: hidden;
}
.dzp-popoverBarFill {
  height: 100%;
  width: 100%;
  border-radius: inherit;
  transform-origin: left center;
  transform: scaleX(var(--dzp-fill, 0));
}
.dzp-popoverSubMeta { font-size: 11px; color: var(--dsw-alias-label-tertiary, #6b7280); }
.dzp-popoverResetList {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
}
.dzp-popoverResetRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
}
.dzp-popoverExpired {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12.5px;
  color: var(--dsw-alias-state-error-primary, #FF3B30);
}
.dzp-popoverFooter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
}
.dzp-popoverLink {
  border: none;
  background: transparent;
  padding: 2px 0;
  color: var(--dsw-alias-brand-primary, #0A84FF);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.dzp-popoverLink:hover { text-decoration: underline; }

/* The switches' own preference answers: the card's arrival keeps only its
   fade, the knob and track settle quickly and linearly, the sweep becomes a
   pulsing dot, and the skeleton stands still. */
@media (prefers-reduced-motion: reduce) {
  .dzp-backendCard { animation: dzp-be-fade 160ms linear both !important; }
  .dzp-backendSwitchKnob, .dzp-backendSwitchTrack { transition: all 80ms linear !important; }
  .dzp-backendSpinner {
    background: var(--dzp-be-secondary);
    -webkit-mask: none;
    mask: none;
    animation: dzp-breathe 1.2s ease-in-out infinite !important;
  }
  .dzp-backendSkeletonIcon, .dzp-backendSkeletonBar, .dzp-backendSkeletonSwitch { animation: none; }
}

/* Reduced transparency: the material goes solid rather than losing its
   edges. */
@media (prefers-reduced-transparency: reduce) {
  .dzp-backendCard {
    background: rgba(255, 255, 255, 0.96);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
@media (prefers-reduced-transparency: reduce) {
  body[data-ds-dark-theme] .dzp-backendCard { background: rgba(28, 28, 30, 0.96); }
}

/* More contrast: give the material the edge the hairline was carrying. */
@media (prefers-contrast: more) {
  .dzp-backendCard { border-color: rgba(0, 0, 0, 0.6); }
}
@media (prefers-contrast: more) {
  body[data-ds-dark-theme] .dzp-backendCard { border-color: rgba(255, 255, 255, 0.7); }
}
`;
var styles = Object.freeze(
  Object.fromEntries(STYLE_CLASSES.map((name) => [name, `${PREFIX}${name}`]))
);
function shareScale(percent) {
  return { "--dzp-fill": String(Math.max(0, Math.min(100, percent ?? 0)) / 100) };
}
function staggerAt(index) {
  return { "--dzp-stagger": `${String(Math.min(index, 5) * 45)}ms` };
}

// src/client/BackendSettings.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var ROWS = [
  {
    key: "search",
    label: "backendSearch",
    hint: "backendSearchHint",
    tint: "#0A84FF",
    glyph: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { className: styles.backendIconGlyph, viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "7", cy: "7", r: "4.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10.4 10.4 13.6 13.6", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" })
    ] })
  },
  {
    key: "reader",
    label: "backendReader",
    hint: "backendReaderHint",
    tint: "#64D2FF",
    glyph: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { className: styles.backendIconGlyph, viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M9.1 2H5.2C4.5 2 4 2.5 4 3.2v9.6c0 .7.5 1.2 1.2 1.2h5.6c.7 0 1.2-.5 1.2-1.2V5.9L9.1 2z", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M9 2.3v2.9h3", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", strokeLinejoin: "round" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M6.2 8.4h3.6M6.2 10.6h2.6", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round" })
    ] })
  },
  {
    key: "zread",
    label: "backendZread",
    hint: "backendZreadHint",
    tint: "#BF5AF2",
    glyph: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { className: styles.backendIconGlyph, viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "4.2", cy: "4.1", r: "1.9", fill: "none", stroke: "currentColor", strokeWidth: "1.5" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "4.2", cy: "11.9", r: "1.9", fill: "none", stroke: "currentColor", strokeWidth: "1.5" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "11.8", cy: "4.1", r: "1.9", fill: "none", stroke: "currentColor", strokeWidth: "1.5" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.2 6V10", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M11.8 6c0 3-2.7 3.6-5 4.1-1.2.3-2.1 1-2.5 1.9", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })
    ] })
  },
  {
    key: "zhPrompt",
    label: "backendPromptLanguage",
    hint: "backendPromptLanguageHint",
    tint: "#8E8E93",
    glyph: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { className: styles.backendIconGlyph, viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.6 12.6 8 3.6 11.4 12.6", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M6 9.6H10", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })
    ] })
  },
  {
    key: "mcpToolLoading",
    label: "backendToolLoading",
    hint: "backendToolLoadingHint",
    tint: "#30D158",
    glyph: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { className: styles.backendIconGlyph, viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8.8 2.2 4.3 8.8h3.4l-.5 5 4.5-6.6H8.3l.5-5z", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round" }) })
  }
];
var SKELETON_SLOTS = [0, 1, 2, 3, 4];
var READINESS_KEYS = {
  "signed-out": "backendNotReadySignedOut",
  expired: "backendNotReadyExpired",
  "missing-credential": "backendNotReadyCredential",
  "manager-unavailable": "backendManagerUnavailable"
};
var SERVER_STATE_KEYS = {
  connected: "backendServerStateConnected",
  connecting: "backendServerStateConnecting",
  failed: "backendServerStateFailed",
  disabled: "backendServerStateDisabled",
  inactive: "backendServerStateInactive",
  "awaiting-credential": "backendServerStateAwaitingCredential",
  "awaiting-oauth": "backendServerStateAwaitingOauth",
  unavailable: "backendServerStateUnavailable"
};
function isSwitchChecked(key, snapshot, optimistic) {
  const value = optimistic[key] ?? snapshot?.settings[key];
  if (key === "mcpToolLoading") return value !== "eager";
  return value === true;
}
function BackendSettings(props) {
  const { t, load, save, loadConnectorStatus, store, onOpenAccount } = props;
  const [snapshot, setSnapshot] = (0, import_react.useState)();
  const [connector, setConnector] = (0, import_react.useState)();
  const [loadFailed, setLoadFailed] = (0, import_react.useState)(false);
  const [pending, setPending] = (0, import_react.useState)();
  const [failedKey, setFailedKey] = (0, import_react.useState)();
  const [optimistic, setOptimistic] = (0, import_react.useState)({});
  const refreshConnector = (0, import_react.useCallback)(() => {
    if (loadConnectorStatus === void 0) return;
    void loadConnectorStatus().then(
      (value) => {
        setConnector(value);
      },
      () => {
      }
    );
  }, [loadConnectorStatus]);
  (0, import_react.useEffect)(() => {
    let current = true;
    setLoadFailed(false);
    void load().then(
      (value) => {
        if (current) setSnapshot(value);
      },
      () => {
        if (current) setLoadFailed(true);
      }
    );
    if (loadConnectorStatus !== void 0) {
      void loadConnectorStatus().then(
        (value) => {
          if (current) setConnector(value);
        },
        () => {
        }
      );
    }
    return () => {
      current = false;
    };
  }, [load, loadConnectorStatus]);
  (0, import_react.useEffect)(() => {
    if (store === void 0 || loadConnectorStatus === void 0) return void 0;
    let previousState = store.getSnapshot().status.state;
    let settleTimer;
    const unsubscribe = store.subscribe(() => {
      const nextState = store.getSnapshot().status.state;
      if (nextState === previousState) return;
      previousState = nextState;
      refreshConnector();
      if (settleTimer !== void 0) clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        refreshConnector();
      }, 600);
    });
    return () => {
      if (settleTimer !== void 0) clearTimeout(settleTimer);
      unsubscribe();
    };
  }, [store, loadConnectorStatus, refreshConnector]);
  const toggle = (0, import_react.useCallback)(async (key) => {
    if (pending !== void 0 || snapshot === void 0 || !snapshot.writable) return;
    const nextValue = key === "mcpToolLoading" ? isSwitchChecked(key, snapshot, optimistic) ? "eager" : "on-demand" : !isSwitchChecked(key, snapshot, optimistic);
    setPending(key);
    setFailedKey(void 0);
    setOptimistic((prior) => ({ ...prior, [key]: nextValue }));
    try {
      setSnapshot(await save(key, nextValue));
      refreshConnector();
    } catch {
      setFailedKey(key);
    } finally {
      setPending(void 0);
      setOptimistic((prior) => {
        if (prior[key] === void 0) return prior;
        const rest = { ...prior };
        delete rest[key];
        return rest;
      });
    }
  }, [optimistic, pending, refreshConnector, save, snapshot]);
  const loading = snapshot === void 0 && !loadFailed;
  const frozen = snapshot !== void 0 && !snapshot.writable;
  const readiness = connector?.readiness;
  const readinessKey = readiness !== void 0 && readiness !== "ready" ? READINESS_KEYS[readiness] : void 0;
  const showAccountCta = onOpenAccount !== void 0 && (readiness === "signed-out" || readiness === "expired" || readiness === "missing-credential");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: styles.backendCard, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: styles.backendHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: styles.backendSubtitle, children: t("backendHint") }),
      readinessKey !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: styles.backendWarnRow, role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: styles.backendWarn, children: t(readinessKey) }),
        showAccountCta ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: styles.backendWarnAction, onClick: onOpenAccount, children: t("backendOpenAccount") }) : void 0
      ] }) : void 0
    ] }),
    loadFailed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: styles.backendLoadError, children: t("backendLoadFailed") }) : loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: styles.backendList, "aria-busy": "true", children: SKELETON_SLOTS.map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: styles.backendSkeletonRow, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendSkeletonIcon }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: styles.backendSkeletonText, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendSkeletonBar }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendSkeletonBar })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendSkeletonSwitch })
    ] }, slot)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: styles.backendList, children: ROWS.map((spec) => {
      const checked = isSwitchChecked(spec.key, snapshot, optimistic);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: styles.backendRowSlot, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            role: "switch",
            "aria-checked": checked,
            "aria-label": t(spec.label),
            "aria-disabled": pending === spec.key,
            className: styles.backendRow,
            disabled: frozen,
            onClick: () => {
              void toggle(spec.key);
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "span",
                {
                  className: styles.backendIcon,
                  style: { "--dzp-be-tint": spec.tint },
                  children: spec.glyph
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: styles.backendText, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendRowTitle, children: t(spec.label) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendRowDesc, children: t(spec.hint) })
              ] }),
              pending === spec.key ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendSpinner }) : void 0,
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendSwitchTrack, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendSwitchKnob }) })
            ]
          }
        ),
        failedKey === spec.key ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: styles.backendRowError, children: t("backendSaveFailed") }) : void 0
      ] }, spec.key);
    }) }),
    connector !== void 0 && connector.servers.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: styles.backendServerPanel, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { className: styles.backendServerHeading, children: t("backendConnectorsTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: styles.backendServerList, children: connector.servers.map((server) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: styles.backendServerRow, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendServerName, children: server.id }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: styles.backendServerPill, "data-state": server.state, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: styles.backendServerDot, "aria-hidden": "true" }),
          t(SERVER_STATE_KEYS[server.state])
        ] }),
        server.message === void 0 ? void 0 : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: styles.backendServerMsg, children: server.message })
      ] }, server.id)) })
    ] }) : void 0,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: styles.backendFootnote, children: t("backendFootnote") }),
    frozen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: styles.backendReadOnly, children: t("backendReadOnly") }) : void 0
  ] });
}

// src/client/ComposerQuotaChip.tsx
var import_react3 = require("react");
var import_react_dom = require("react-dom");
var import_client = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/quota.ts
var TOKEN_LIMIT_TYPES = /* @__PURE__ */ new Set(["TOKENS_LIMIT", "CREDIT_LIMIT"]);
var TOOL_LIMIT_TYPES = /* @__PURE__ */ new Set(["TIME_LIMIT"]);
function isSameLimitCategory(reported, queried) {
  if (reported === queried) return true;
  if (TOKEN_LIMIT_TYPES.has(queried)) return TOKEN_LIMIT_TYPES.has(reported);
  if (TOOL_LIMIT_TYPES.has(queried)) return TOOL_LIMIT_TYPES.has(reported);
  return false;
}
function findLimit(limits, type, unit, number) {
  return limits.find((limit) => isSameLimitCategory(limit.type, type) && limit.unit === unit && (number === void 0 || limit.number === number)) ?? null;
}
function fiveHourLimit(limits) {
  return findLimit(limits, "TOKENS_LIMIT", 3, 5);
}
function weeklyLimit(limits) {
  return findLimit(limits, "TOKENS_LIMIT", 6);
}
function toolLimit(limits) {
  return findLimit(limits, "TIME_LIMIT", 5, 1);
}
function remainingPercentage(limit) {
  if (limit === null || typeof limit.percentage !== "number" || !Number.isFinite(limit.percentage)) return null;
  return Math.max(0, Math.min(100, 100 - limit.percentage));
}
function isLimitFull(limit) {
  return remainingPercentage(limit) === 100;
}
function remainingText(locale, limit) {
  const remaining = remainingPercentage(limit);
  if (remaining === null) return "--";
  return `${new Intl.NumberFormat(locale, {
    maximumFractionDigits: remaining >= 10 ? 0 : 1
  }).format(remaining)}%`;
}
function resetTimeText(locale, value, style = "adaptive") {
  if (value === void 0 || !Number.isFinite(value)) return void 0;
  const at = new Date(value);
  if (Number.isNaN(at.getTime())) return void 0;
  if (style === "dateTime") {
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).format(at);
  }
  const now = /* @__PURE__ */ new Date();
  const isToday = at.getFullYear() === now.getFullYear() && at.getMonth() === now.getMonth() && at.getDate() === now.getDate();
  return isToday ? new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at) : new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(at);
}
var LIMIT_COLORS = {
  fiveHour: "var(--dsw-alias-brand-primary)",
  weekly: "var(--dsw-alias-state-business-primary)",
  tools: "var(--dsw-alias-state-success-primary)"
};

// src/client/quota-store.ts
var import_react2 = require("react");

// src/client/keys.ts
var HEX = "0123456789abcdef";
function randomKey() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let text = "";
  for (const byte of bytes) text += HEX[byte >> 4] + HEX[byte & 15];
  return text;
}

// src/client/reset.ts
var RESET_STATUS_POLL_MS = 5 * 6e4;
var RESET_OPPORTUNITY_MIN_RETRY_MS = 5 * 6e4;
var RESET_OPPORTUNITY_DEFAULT_COOLDOWN_MS = 10 * 6e4;
var RESET_OPPORTUNITY_TRANSIENT_RETRY_MS = 5 * 6e4;
var RESET_OPPORTUNITY_STABLE_COOLDOWN_MS = 10 * 6e4;
var EMPTY_RESET_STATE = Object.freeze({
  fiveHour: Object.freeze({ status: "idle", count: 0 }),
  week: Object.freeze({ status: "idle", count: 0 })
});
function liveOpportunities(opportunities, now) {
  return opportunities.filter((entry) => entry.expireAt > now).sort((left, right) => left.expireAt - right.expireAt);
}
function foldResetStatus(previous, status, kind, now) {
  if (status === void 0) return previous;
  const live = liveOpportunities(kind === "five_hour" ? status.fiveHour : status.week, now);
  const usedAt = kind === "five_hour" ? status.fiveHourUsedAt : status.weekUsedAt;
  const earliest = live[0];
  if (earliest !== void 0) {
    return {
      status: "available",
      count: live.length,
      expiresAt: earliest.expireAt,
      ...usedAt === void 0 ? {} : { usedAt },
      ...usedAt === void 0 ? {} : { acknowledgedAt: usedAt }
    };
  }
  if (previous.status === "processing") {
    if (usedAt !== void 0 && usedAt > (previous.usedAt ?? 0)) {
      return { status: "completed", count: 0, usedAt, acknowledgedAt: usedAt };
    }
    return previous;
  }
  if (usedAt !== void 0 && usedAt !== previous.acknowledgedAt) {
    return { status: "completed", count: 0, usedAt, acknowledgedAt: usedAt };
  }
  if (usedAt !== void 0) return { status: "completed", count: 0, usedAt, acknowledgedAt: usedAt };
  return { status: "idle", count: 0 };
}
function startManualReset(state, idempotencyKey) {
  return {
    ...state,
    status: "processing",
    idempotencyKey: state.idempotencyKey ?? idempotencyKey,
    ...state.error === void 0 ? {} : { error: void 0 }
  };
}
function failManualReset(state, error) {
  return { ...state, status: "available", error };
}
function canReset(state) {
  return state.status === "available" && state.count > 0;
}
function remainingSeconds(expiresAt, now) {
  if (expiresAt === void 0) return 0;
  return Math.max(0, Math.ceil((expiresAt - now) / 1e3));
}
function countdownText(totalSeconds, t) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor(totalSeconds % 86400 / 3600);
  const minutes = Math.floor(totalSeconds % 3600 / 60);
  const seconds = totalSeconds % 60;
  const values = { days, hours, minutes, seconds };
  if (days > 0) return hours > 0 ? t("resetCountdownDaysHours", values) : t("resetCountdownDaysOnly", values);
  if (hours > 0) return minutes > 0 ? t("resetCountdownHoursMinutes", values) : t("resetCountdownHoursOnly", values);
  return t("resetCountdownMinutesSeconds", values);
}

// src/client/quota-store.ts
var POLL_INTERVAL_MS = 1e3;
var VISIBILITY_REFRESH_GAP_MS = 5e3;
var OPPORTUNITY_POLL_INTERVAL_MS = 3e4;
var INITIAL_SNAPSHOT = {
  loaded: false,
  status: { state: "signed-out" },
  loginState: { state: "idle" },
  quota: void 0,
  boosterPack: null,
  mcpQuota: null,
  resets: EMPTY_RESET_STATE,
  resetting: false,
  refreshing: false,
  notice: void 0
};
function isHiddenDocument() {
  return typeof document !== "undefined" && document.hidden === true;
}
var PlanQuotaStore = class {
  transport;
  snapshot = INITIAL_SNAPSHOT;
  listeners = /* @__PURE__ */ new Set();
  pollSubscribers = 0;
  inflightRefresh;
  lastRefreshAt = 0;
  pollTimer;
  opportunityTimer;
  loginPollTimer;
  visibilityCleanup;
  initialLoaded = false;
  opportunityDueAt = 0;
  opportunityKey;
  opportunityRunning = false;
  constructor(transport) {
    this.transport = transport;
  }
  getSnapshot = () => this.snapshot;
  subscribe = (listener) => {
    this.listeners.add(listener);
    if (!this.initialLoaded) {
      this.initialLoaded = true;
      void this.bootstrap();
    }
    return () => {
      this.listeners.delete(listener);
    };
  };
  /** Increment active polling reference count; returns an idempotent release disposer. */
  retainPolling() {
    this.pollSubscribers += 1;
    this.attachVisibilityListener();
    this.reconcilePolling();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.pollSubscribers = Math.max(0, this.pollSubscribers - 1);
      this.reconcilePolling();
      if (this.pollSubscribers === 0) this.detachVisibilityListener();
    };
  }
  /** Expose active polling subscriber count for diagnostics and tests. */
  activePollSubscribers() {
    return this.pollSubscribers;
  }
  /** Returns true when timers are active (`activePollSubscribers > 0 && !document.hidden`). */
  isPollingActive() {
    return this.pollTimer !== void 0;
  }
  async bootstrap() {
    await Promise.all([
      this.refreshStatus().catch(() => {
      }),
      this.transport.loadLoginState().then((loginState) => {
        this.setState({ loginState });
      }).catch(() => {
      })
    ]);
    this.setState({ loaded: true });
    if (this.snapshot.loginState.state === "waiting") this.startLoginPolling();
    this.reconcilePolling();
  }
  async refreshStatus() {
    let nextStatus;
    if (this.transport.loadStatus !== void 0) {
      nextStatus = await this.transport.loadStatus();
    } else {
      const account = await this.transport.loadAccount();
      if (account === void 0) nextStatus = { state: "signed-out" };
      else if (account.jwtExpired) nextStatus = { state: "expired", account };
      else nextStatus = { state: "signed-in", account };
    }
    this.setState({ status: nextStatus, loaded: true });
    this.reconcilePolling();
    return nextStatus;
  }
  /** Deduplicated refresh of quota, boosterPack, mcpQuota, resets, and account status. */
  refresh = () => {
    if (this.inflightRefresh !== void 0) return this.inflightRefresh;
    const run = async () => {
      this.setState({ refreshing: true });
      try {
        const currentStatus = this.snapshot.status.state === "signed-out" && !this.snapshot.loaded ? await this.refreshStatus() : this.snapshot.status;
        if (currentStatus.state !== "signed-in") {
          this.lastRefreshAt = Date.now();
          return;
        }
        const [quotaSnapshot, resetStatus, boosterPack, mcpQuota] = await Promise.all([
          this.transport.loadQuota().catch(() => void 0),
          this.transport.loadResetStatus().catch(() => void 0),
          this.transport.loadBoosterPack === void 0 ? Promise.resolve(null) : this.transport.loadBoosterPack().catch(() => null),
          this.transport.loadMcpQuota === void 0 ? Promise.resolve(null) : this.transport.loadMcpQuota().catch(() => null)
        ]);
        const at = Date.now();
        this.lastRefreshAt = at;
        const prevResets = this.snapshot.resets;
        const fiveHour = foldResetStatus(prevResets.fiveHour, resetStatus, "five_hour", at);
        const week = foldResetStatus(prevResets.week, resetStatus, "week", at);
        let notice = this.snapshot.notice;
        if (prevResets.fiveHour.status !== "completed" && fiveHour.status === "completed") {
          notice = { kind: "five_hour", at };
        } else if (prevResets.week.status !== "completed" && week.status === "completed") {
          notice = { kind: "week", at };
        }
        this.setState({
          ...quotaSnapshot === void 0 ? {} : { quota: quotaSnapshot },
          boosterPack,
          mcpQuota,
          resets: { fiveHour, week },
          notice
        });
        if (resetStatus?.hasUnreadHistory === true) {
          await this.transport.markResetHistoryRead().catch(() => {
          });
        }
        if (this.transport.loadStatus !== void 0) {
          await this.refreshStatus().catch(() => {
          });
        }
      } finally {
        this.setState({ refreshing: false });
      }
    };
    const promise = run().finally(() => {
      if (this.inflightRefresh === promise) this.inflightRefresh = void 0;
    });
    this.inflightRefresh = promise;
    return promise;
  };
  async beginLogin(deployment, planKind) {
    this.setState({ loginState: { state: "waiting" } });
    this.startLoginPolling();
    try {
      await this.transport.beginLogin(deployment, planKind);
      const state = await this.transport.loadLoginState().catch(() => ({ state: "idle" }));
      this.setState({ loginState: state });
      if (state.state !== "waiting") this.stopLoginPolling();
      if (state.state === "signed-in") {
        await this.refreshStatus();
        await this.refresh();
      }
    } catch (error) {
      this.stopLoginPolling();
      const state = await this.transport.loadLoginState().catch(() => ({ state: "idle" }));
      const fallbackMessage = error instanceof Error && error.message.trim() !== "" ? error.message.trim() : "Sign-in failed";
      const nextState = state.state === "failed" ? state : { state: "failed", message: fallbackMessage };
      this.setState({ loginState: nextState });
      throw error;
    }
  }
  async cancelLogin() {
    await this.transport.cancelLogin();
    const state = await this.transport.loadLoginState().catch(() => ({ state: "idle" }));
    this.setState({ loginState: state });
    if (state.state !== "waiting") this.stopLoginPolling();
  }
  async refreshCredential() {
    if (this.transport.refreshCredential === void 0) return;
    await this.transport.refreshCredential();
    await this.refreshStatus();
    await this.refresh();
  }
  async logout() {
    await this.transport.logout();
    this.stopLoginPolling();
    this.lastRefreshAt = 0;
    this.opportunityDueAt = 0;
    this.opportunityKey = void 0;
    this.setState({
      loaded: true,
      status: { state: "signed-out" },
      loginState: { state: "idle" },
      quota: void 0,
      boosterPack: null,
      mcpQuota: null,
      notice: void 0
    });
    this.setResets(EMPTY_RESET_STATE);
    this.reconcilePolling();
  }
  setResets(resets) {
    this.setState({ resets });
  }
  async spendReset(kind, formatFailure) {
    const key = randomKey();
    const slot = kind === "five_hour" ? "fiveHour" : "week";
    this.setResets({
      ...this.snapshot.resets,
      [slot]: startManualReset(this.snapshot.resets[slot], key)
    });
    this.setState({ resetting: true });
    try {
      await this.transport.useReset(kind, key);
      await this.refresh();
    } catch (error) {
      const detail = error instanceof Error && error.message.trim() !== "" ? error.message.trim() : "";
      const message = formatFailure !== void 0 ? formatFailure(detail) : this.transport.onResetFailed !== void 0 ? this.transport.onResetFailed(detail) : detail;
      this.setResets({
        ...this.snapshot.resets,
        [slot]: failManualReset(this.snapshot.resets[slot], message)
      });
    } finally {
      this.setState({ resetting: false });
    }
  }
  dispose() {
    this.stopDataPolling();
    this.stopLoginPolling();
    this.detachVisibilityListener();
    this.listeners.clear();
  }
  setState(patch) {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of [...this.listeners]) listener();
  }
  startLoginPolling() {
    if (this.loginPollTimer !== void 0) return;
    const timer = setInterval(() => {
      void this.transport.loadLoginState().then((state) => {
        if (this.loginPollTimer !== timer) return;
        this.setState({ loginState: state });
        if (state.state !== "waiting") {
          this.stopLoginPolling();
          if (state.state === "signed-in") {
            void this.refreshStatus().then(() => this.refresh());
          }
        }
      }).catch(() => {
      });
    }, POLL_INTERVAL_MS);
    this.loginPollTimer = timer;
  }
  stopLoginPolling() {
    if (this.loginPollTimer === void 0) return;
    clearInterval(this.loginPollTimer);
    this.loginPollTimer = void 0;
  }
  reconcilePolling() {
    const shouldPoll = this.pollSubscribers > 0 && this.snapshot.status.state === "signed-in" && !isHiddenDocument();
    if (!shouldPoll) {
      this.stopDataPolling();
      return;
    }
    if (this.pollTimer === void 0) {
      if (Date.now() - this.lastRefreshAt >= VISIBILITY_REFRESH_GAP_MS || this.snapshot.quota === void 0) {
        void this.refresh();
      }
      this.pollTimer = setInterval(() => {
        if (!isHiddenDocument()) void this.refresh();
      }, RESET_STATUS_POLL_MS);
    }
    if (this.opportunityTimer === void 0) {
      this.opportunityTimer = setInterval(() => {
        if (isHiddenDocument()) return;
        this.pollResetOpportunity();
      }, OPPORTUNITY_POLL_INTERVAL_MS);
    }
  }
  stopDataPolling() {
    if (this.pollTimer !== void 0) {
      clearInterval(this.pollTimer);
      this.pollTimer = void 0;
    }
    if (this.opportunityTimer !== void 0) {
      clearInterval(this.opportunityTimer);
      this.opportunityTimer = void 0;
    }
  }
  pollResetOpportunity() {
    if (this.snapshot.status.state !== "signed-in") return;
    if (this.opportunityRunning || Date.now() < this.opportunityDueAt) return;
    this.opportunityRunning = true;
    const key = this.opportunityKey ?? randomKey();
    this.opportunityKey = key;
    void this.transport.requestResetOpportunity(key).then(
      (result) => {
        const nowMs = Date.now();
        if (result.granted) {
          this.opportunityKey = void 0;
          this.opportunityDueAt = nowMs + RESET_OPPORTUNITY_MIN_RETRY_MS;
          void this.refresh();
          return;
        }
        this.opportunityKey = void 0;
        this.opportunityDueAt = Math.max(result.nextTryAt, nowMs + RESET_OPPORTUNITY_MIN_RETRY_MS);
      },
      () => {
        this.opportunityDueAt = Date.now() + RESET_OPPORTUNITY_DEFAULT_COOLDOWN_MS;
      }
    ).finally(() => {
      this.opportunityRunning = false;
    });
  }
  attachVisibilityListener() {
    if (this.visibilityCleanup !== void 0 || typeof document === "undefined") return;
    const handler = () => {
      this.reconcilePolling();
    };
    document.addEventListener("visibilitychange", handler);
    this.visibilityCleanup = () => {
      document.removeEventListener("visibilitychange", handler);
      this.visibilityCleanup = void 0;
    };
  }
  detachVisibilityListener() {
    this.visibilityCleanup?.();
  }
};
function useSharedQuotaStore(store, active) {
  const snapshot = (0, import_react2.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
  (0, import_react2.useEffect)(() => {
    if (!active) return void 0;
    return store.retainPolling();
  }, [store, active]);
  return snapshot;
}

// src/client/ComposerQuotaChip.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var EMPTY_DIRECTORY = { current: null };
function isZhipuProvider(provider) {
  return provider === "zai" || provider === "zai-coding-cn";
}
function summarizeBuckets(quota, locale, t) {
  if (quota === void 0) return [];
  if (quota.startPlan !== void 0 && quota.startPlan.buckets.length > 0) {
    return quota.startPlan.buckets.map((bucket) => {
      const rem = bucket.percentage === void 0 ? null : Math.max(0, Math.min(100, 100 - bucket.percentage));
      const text = rem === null ? "--" : `${new Intl.NumberFormat(locale, { maximumFractionDigits: rem >= 10 ? 0 : 1 }).format(rem)}%`;
      return {
        id: bucket.bucketId,
        label: bucket.showName,
        percentageRemaining: rem,
        valueText: text,
        nextResetTime: bucket.periodEnd ?? bucket.expiresAt,
        color: LIMIT_COLORS.fiveHour
      };
    });
  }
  const rows = [];
  const five = fiveHourLimit(quota.limits);
  if (five !== null) {
    rows.push({
      id: "five-hour",
      label: t("quotaFiveHour"),
      percentageRemaining: remainingPercentage(five),
      valueText: remainingText(locale, five),
      nextResetTime: five.nextResetTime,
      color: LIMIT_COLORS.fiveHour
    });
  }
  const week = weeklyLimit(quota.limits);
  if (week !== null) {
    rows.push({
      id: "weekly",
      label: t("quotaWeekly"),
      percentageRemaining: remainingPercentage(week),
      valueText: remainingText(locale, week),
      nextResetTime: week.nextResetTime,
      color: LIMIT_COLORS.weekly
    });
  }
  const tools = toolLimit(quota.limits);
  if (tools !== null) {
    rows.push({
      id: "tools",
      label: t("quotaTools"),
      percentageRemaining: remainingPercentage(tools),
      valueText: remainingText(locale, tools),
      nextResetTime: tools.nextResetTime,
      color: LIMIT_COLORS.tools
    });
  }
  if (rows.length === 0 && quota.primary !== void 0) {
    rows.push({
      id: "primary",
      label: t("quotaFiveHour"),
      percentageRemaining: remainingPercentage(quota.primary),
      valueText: remainingText(locale, quota.primary),
      nextResetTime: quota.primary.nextResetTime,
      color: LIMIT_COLORS.fiveHour
    });
  }
  return rows;
}
function leadPercentage(quota) {
  if (quota === void 0) return null;
  const five = fiveHourLimit(quota.limits);
  if (five !== null) return remainingPercentage(five);
  const week = weeklyLimit(quota.limits);
  if (week !== null) return remainingPercentage(week);
  if (quota.primary !== void 0) return remainingPercentage(quota.primary);
  const firstStart = quota.startPlan?.buckets[0];
  if (firstStart?.percentage !== void 0) {
    return Math.max(0, Math.min(100, 100 - firstStart.percentage));
  }
  return null;
}
function ComposerQuotaChip(props) {
  const { t, store, directory, currentLocale, onOpenSettings } = props;
  const dirSnapshot = (0, import_react3.useSyncExternalStore)(
    (0, import_react3.useCallback)((listener) => directory?.subscribe(listener) ?? (() => {
    }), [directory]),
    (0, import_react3.useCallback)(() => directory?.getSnapshot() ?? EMPTY_DIRECTORY, [directory]),
    (0, import_react3.useCallback)(() => directory?.getSnapshot() ?? EMPTY_DIRECTORY, [directory])
  );
  const zhipuRoute = isZhipuProvider(dirSnapshot.current?.provider);
  const snap = useSharedQuotaStore(store, zhipuRoute);
  const [open, setOpen] = (0, import_react3.useState)(false);
  const [confirmKind, setConfirmKind] = (0, import_react3.useState)();
  const [coords, setCoords] = (0, import_react3.useState)({ right: 16, bottom: 72 });
  const [now, setNow] = (0, import_react3.useState)(() => Date.now());
  const triggerRef = (0, import_react3.useRef)(null);
  const popoverRef = (0, import_react3.useRef)(null);
  const hasAccount = snap.status.state === "signed-in" || snap.status.state === "expired";
  const visible = zhipuRoute && hasAccount;
  (0, import_react3.useEffect)(() => {
    if (!visible && open) {
      setOpen(false);
      setConfirmKind(void 0);
    }
  }, [visible, open]);
  const updateCoords = (0, import_react3.useCallback)(() => {
    const el = triggerRef.current;
    if (el === null || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const right = Math.max(12, window.innerWidth - rect.right);
    const bottom = Math.max(12, window.innerHeight - rect.top + 8);
    setCoords({ right, bottom });
  }, []);
  const closeAndReturnFocus = (0, import_react3.useCallback)((returnFocus) => {
    setOpen(false);
    setConfirmKind(void 0);
    if (returnFocus) triggerRef.current?.focus();
  }, []);
  (0, import_react3.useEffect)(() => {
    if (!open) return void 0;
    updateCoords();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeAndReturnFocus(true);
      }
    };
    const onPointerDown = (event) => {
      const target = event.target;
      if (target === null) return;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      closeAndReturnFocus(false);
    };
    const onResize = () => {
      updateCoords();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open, updateCoords, closeAndReturnFocus]);
  (0, import_react3.useEffect)(() => {
    if (!open) return void 0;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1e3);
    return () => {
      clearInterval(timer);
    };
  }, [open]);
  if (!visible) return null;
  const locale = currentLocale();
  const isExpired = snap.status.state === "expired";
  const pct = leadPercentage(snap.quota);
  const tone = isExpired ? "danger" : pct === null ? "normal" : pct <= 0 ? "danger" : pct <= 20 ? "warning" : "normal";
  const chipText = isExpired ? t("composerQuotaExpired") : pct === null ? "--" : `${new Intl.NumberFormat(locale, { maximumFractionDigits: pct >= 10 ? 0 : 1 }).format(pct)}%`;
  const resetEntries = [
    { kind: "five_hour", label: "resetDialogFiveHour", state: snap.resets.fiveHour },
    { kind: "week", label: "resetDialogWeek", state: snap.resets.week }
  ].filter((entry) => entry.state.status === "available" && entry.state.count > 0);
  const grantCount = resetEntries.reduce((sum, entry) => sum + entry.state.count, 0);
  const buckets = summarizeBuckets(snap.quota, locale, t);
  const showBooster = snap.boosterPack != null && snap.boosterPack.available;
  const errorMsg = snap.resets.fiveHour.error ?? snap.resets.week.error;
  const popover = open && typeof document !== "undefined" ? (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "div",
      {
        ref: popoverRef,
        role: "dialog",
        "aria-label": t("composerQuotaTooltip"),
        className: styles.popoverCard,
        style: { right: `${String(coords.right)}px`, bottom: `${String(coords.bottom)}px` },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverHead, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h4", { className: styles.popoverTitle, children: t("composerQuotaTooltip") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.popoverMeta, children: snap.refreshing ? t("composerLoading") : snap.quota === void 0 ? t("unavailable") : snap.quota.stale ? t("quotaStale") : t("quotaUpdatedAt", { time: resetTimeText(locale, snap.quota.fetchedAt, "dateTime") }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_client.Button,
              {
                variant: "ghost",
                size: "sm",
                "aria-label": t("refresh"),
                onClick: () => {
                  void store.refresh();
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_client.IconRefreshOutlineRegular, { size: 14 })
              }
            )
          ] }),
          isExpired && snap.status.state === "expired" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverExpired, role: "alert", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("planExpiredAlert") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              import_client.Button,
              {
                variant: "primary",
                size: "sm",
                onClick: () => {
                  const { deployment, planKind } = snap.status.account;
                  closeAndReturnFocus(false);
                  void store.beginLogin(deployment, planKind);
                  onOpenSettings();
                },
                children: t("planReSignIn")
              }
            )
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverBody, children: [
            buckets.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.popoverMeta, children: snap.refreshing ? t("composerLoading") : t("unavailable") }) : buckets.map((bucket) => {
              const resetLabel = resetTimeText(locale, bucket.nextResetTime, "dateTime");
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverRow, children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverRowHead, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.popoverRowName, children: bucket.label }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.popoverRowValue, children: bucket.valueText })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: styles.popoverBar, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "div",
                  {
                    className: styles.popoverBarFill,
                    style: { ...shareScale(bucket.percentageRemaining ?? void 0), backgroundColor: bucket.color }
                  }
                ) }),
                resetLabel === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.popoverSubMeta, children: resetLabel })
              ] }, bucket.id);
            }),
            !showBooster || snap.boosterPack == null ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverRow, children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverRowHead, children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.popoverRowName, children: t("quotaBoosterTitle") }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.popoverRowValue, children: snap.boosterPack.remainingPercentage !== void 0 ? `${snap.boosterPack.remainingPercentage.toFixed(snap.boosterPack.remainingPercentage >= 10 ? 0 : 1)}%` : String(snap.boosterPack.remaining ?? "--") })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: styles.popoverBar, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "div",
                {
                  className: styles.popoverBarFill,
                  style: { ...shareScale(snap.boosterPack.remainingPercentage), backgroundColor: LIMIT_COLORS.tools }
                }
              ) })
            ] }),
            resetEntries.length === 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: styles.popoverResetList, children: resetEntries.map((entry) => {
              const seconds = remainingSeconds(entry.state.expiresAt, now);
              const confirming = confirmKind === entry.kind;
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: styles.popoverResetRow, children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t(entry.label) }),
                  entry.state.expiresAt === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: styles.popoverSubMeta, children: t("resetExpiresIn", { time: countdownText(seconds, t) }) })
                ] }),
                confirming ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    import_client.Button,
                    {
                      variant: "primary",
                      size: "sm",
                      disabled: snap.resetting,
                      onClick: () => {
                        setConfirmKind(void 0);
                        void store.spendReset(entry.kind, (detail) => detail === "" ? t("resetFailed") : `${t("resetFailed")} ${detail}`);
                      },
                      children: t("composerConfirmReset")
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    import_client.Button,
                    {
                      variant: "ghost",
                      size: "sm",
                      onClick: () => {
                        setConfirmKind(void 0);
                      },
                      children: t("composerCancelReset")
                    }
                  )
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  import_client.Button,
                  {
                    variant: "outline",
                    size: "sm",
                    disabled: snap.resetting,
                    onClick: () => {
                      setConfirmKind(entry.kind);
                    },
                    children: t("reset")
                  }
                )
              ] }, entry.kind);
            }) }),
            errorMsg === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: styles.error, children: errorMsg })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: styles.popoverFooter, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              className: styles.popoverLink,
              onClick: () => {
                closeAndReturnFocus(false);
                onOpenSettings();
              },
              children: t("composerOpenSettings")
            }
          ) })
        ]
      }
    ),
    document.body
  ) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        ref: triggerRef,
        type: "button",
        className: styles.chipTrigger,
        "data-tone": tone,
        "aria-label": t("composerQuotaTooltip"),
        "aria-expanded": open,
        "aria-haspopup": "dialog",
        onClick: () => {
          setOpen((previous) => !previous);
          setConfirmKind(void 0);
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.chipDot, "aria-hidden": "true" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: styles.chipLabel, children: chipText }),
          grantCount > 0 && !isExpired ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: styles.chipResetTag, title: t("composerResetGrantBadge", { count: grantCount }), children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_client.IconSparkleRegular, { size: 10 }),
            grantCount
          ] }) : null
        ]
      }
    ),
    popover
  ] });
}

// src/client/PlanPanel.tsx
var import_react7 = require("react");
var import_client4 = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/QuotaSection.tsx
var import_react4 = require("react");
var import_client2 = require("@deepseek-ai/dsh-client-ui-primitives/client");
var import_jsx_runtime3 = require("react/jsx-runtime");
function formatStartPercent(locale, bucket) {
  if (bucket.percentage === void 0) return "--";
  const remaining = Math.max(0, Math.min(100, 100 - bucket.percentage));
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: remaining >= 10 ? 0 : 1 }).format(remaining)}%`;
}
function formatNumber(locale, value) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}
function cardsOf(quota) {
  if (quota === void 0) return [];
  const candidates = [
    { key: "fiveHour", label: "quotaFiveHour", limit: fiveHourLimit(quota.limits), color: LIMIT_COLORS.fiveHour, kind: "five_hour" },
    { key: "weekly", label: "quotaWeekly", limit: weeklyLimit(quota.limits), color: LIMIT_COLORS.weekly, kind: "week" },
    { key: "tools", label: "quotaTools", limit: toolLimit(quota.limits), color: LIMIT_COLORS.tools }
  ];
  return candidates.filter((card) => card.limit !== null);
}
function QuotaBar(props) {
  const { remaining, color } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: styles.quotaBar, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: styles.quotaBarFill, style: { ...shareScale(remaining), backgroundColor: color } }) });
}
function ResetAction(props) {
  const { t, kind, state, busy, onOpen } = props;
  if (state.status === "completed") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: styles.resetDone, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.IconCheckOutlineRegular, { size: 12 }),
      t("resetCompleted")
    ] });
  }
  if (state.status === "processing" && busy) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: styles.resetPending, role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.spinner, "aria-hidden": "true" }),
      t(kind === "five_hour" ? "resetProcessingFiveHour" : "resetProcessingWeek")
    ] });
  }
  if (!canReset(state)) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "button",
    {
      type: "button",
      className: styles.resetEntry,
      "aria-label": t(kind === "five_hour" ? "resetAriaFiveHour" : "resetAriaWeek"),
      onClick: onOpen,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.IconSparkleRegular, { size: 12 }),
        t("reset")
      ]
    }
  );
}
function QuotaCardView(props) {
  const { t, locale, card, state, busy, index, onOpenDialog } = props;
  const remaining = remainingPercentage(card.limit);
  const resetAt = resetTimeText(locale, card.limit.nextResetTime);
  const full = isLimitFull(card.limit);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCard, style: staggerAt(index), "data-full": full ? "true" : void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCardHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardLabel, children: t(card.label) }),
      card.kind === void 0 || state === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ResetAction, { t, kind: card.kind, state, busy, onOpen: onOpenDialog })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCardFigures, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardValue, children: remainingText(locale, card.limit) }),
      resetAt === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardReset, children: resetAt })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(QuotaBar, { remaining, color: card.color })
  ] });
}
function QuotaSection(props) {
  const { t, locale, quota, boosterPack, resets, resetting, onReset, onRefresh, now } = props;
  const [dialogOpen, setDialogOpen] = (0, import_react4.useState)(false);
  const cards = cardsOf(quota);
  const startBuckets = quota?.startPlan?.buckets ?? [];
  const showBooster = boosterPack != null && boosterPack.available;
  if (cards.length === 0 && startBuckets.length === 0 && !showBooster) return null;
  const granted = [
    { key: "five_hour", state: resets.fiveHour },
    { key: "week", state: resets.week }
  ].filter((entry) => entry.state.status === "available" && entry.state.count > 0);
  const grantCount = granted.reduce((total, entry) => total + entry.state.count, 0);
  const earliestExpiry = granted.reduce(
    (earliest, entry) => entry.state.expiresAt === void 0 ? earliest : earliest === void 0 ? entry.state.expiresAt : Math.min(earliest, entry.state.expiresAt),
    void 0
  );
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: styles.section, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.sectionHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.sectionTitleGroup, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { className: styles.sectionTitle, children: t("quotaTitle") }),
        grantCount === 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "button",
          {
            type: "button",
            className: styles.resetBadge,
            "aria-label": t("resetOpportunity", { count: grantCount }),
            onClick: () => {
              setDialogOpen(true);
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.IconSparkleRegular, { size: 12 }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("resetOpportunity", { count: grantCount }) }),
              earliestExpiry === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.resetBadgeCountdown, children: t("resetCountdown", { time: countdownText(remainingSeconds(earliestExpiry, now), t) }) })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.cardAction, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.sectionMeta, children: quota?.stale === true ? t("quotaStale") : t("quotaUpdatedAt", { time: resetTimeText(locale, quota?.fetchedAt, "dateTime") }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          import_client2.Button,
          {
            variant: "ghost",
            size: "sm",
            "aria-label": t("refresh"),
            title: t("refresh"),
            onClick: () => {
              onRefresh();
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.IconRefreshOutlineRegular, { size: 14 })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCards, children: [
      cards.map((card, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        QuotaCardView,
        {
          t,
          locale,
          card,
          state: card.kind === "five_hour" ? resets.fiveHour : card.kind === "week" ? resets.week : void 0,
          busy: resetting,
          index,
          onOpenDialog: () => {
            setDialogOpen(true);
          }
        },
        card.key
      )),
      startBuckets.map((bucket, index) => {
        const remaining = bucket.percentage === void 0 ? void 0 : Math.max(0, Math.min(100, 100 - bucket.percentage));
        const resetAt = resetTimeText(locale, bucket.periodEnd ?? bucket.expiresAt);
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCard, style: staggerAt(cards.length + index), children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCardHead, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardLabel, children: bucket.showName }),
            bucket.expiresAt === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.sectionMeta, children: t("quotaStartPlanExpires", { time: resetTimeText(locale, bucket.expiresAt, "dateTime") }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCardFigures, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardValue, children: formatStartPercent(locale, bucket) }),
            resetAt === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardReset, children: resetAt })
          ] }),
          bucket.remainingUnits !== void 0 && bucket.totalUnits !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: styles.sectionMeta, children: t("quotaStartPlanRemaining", {
            remaining: formatNumber(locale, bucket.remainingUnits),
            total: formatNumber(locale, bucket.totalUnits)
          }) }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(QuotaBar, { remaining, color: LIMIT_COLORS.fiveHour })
        ] }, bucket.bucketId);
      }),
      !showBooster || boosterPack == null ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCard, style: staggerAt(cards.length + startBuckets.length), children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCardHead, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardLabel, children: t("quotaBoosterTitle") }),
          boosterPack.packs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.sectionMeta, children: t("quotaBoosterCount", { count: boosterPack.packs.length }) }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.quotaCardFigures, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardValue, children: boosterPack.remainingPercentage === void 0 ? boosterPack.remaining === void 0 ? "--" : formatNumber(locale, boosterPack.remaining) : `${new Intl.NumberFormat(locale, { maximumFractionDigits: boosterPack.remainingPercentage >= 10 ? 0 : 1 }).format(boosterPack.remainingPercentage)}%` }),
          boosterPack.expiresAt === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.quotaCardReset, children: t("quotaBoosterExpires", { time: resetTimeText(locale, boosterPack.expiresAt) }) })
        ] }),
        boosterPack.remaining !== void 0 && boosterPack.total !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: styles.sectionMeta, children: t("quotaBoosterRemaining", {
          remaining: formatNumber(locale, boosterPack.remaining),
          total: formatNumber(locale, boosterPack.total)
        }) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(QuotaBar, { remaining: boosterPack.remainingPercentage, color: LIMIT_COLORS.tools })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      ResetDialog,
      {
        t,
        locale,
        open: dialogOpen,
        cards,
        resets,
        resetting,
        now,
        onClose: () => {
          setDialogOpen(false);
        },
        onReset
      }
    )
  ] });
}
function ResetDialog(props) {
  const { t, locale, open, cards, resets, resetting, now, onClose, onReset } = props;
  if (!open) return null;
  const rows = [
    { kind: "five_hour", label: "resetDialogFiveHour", labelLong: "resetProcessingFiveHour", state: resets.fiveHour },
    { kind: "week", label: "resetDialogWeek", labelLong: "resetProcessingWeek", state: resets.week }
  ].filter((row) => row.state.status === "available" || row.state.status === "processing" || row.state.status === "completed");
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.Modal, { open, onClose, title: t("resetDialogTitle"), closeLabel: t("planCancel"), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.dialogBody, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: styles.dialogSection, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h4", { className: styles.dialogSectionTitle, children: t("resetDialogRemaining") }),
      cards.map((card) => {
        const remaining = remainingPercentage(card.limit);
        const resetAt = resetTimeText(locale, card.limit.nextResetTime, "dateTime");
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.dialogUsageRow, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.dialogUsageLabel, children: t(card.label) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.dialogUsageValue, children: remainingText(locale, card.limit) }),
          resetAt === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.dialogUsageMeta, children: resetAt }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(QuotaBar, { remaining, color: card.color })
        ] }, card.key);
      })
    ] }),
    rows.length === 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: styles.dialogSection, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h4", { className: styles.dialogSectionTitle, children: t("resetDialogResettable") }),
      rows.map((row) => {
        const seconds = remainingSeconds(row.state.expiresAt, now);
        const processing = row.state.status === "processing" && resetting;
        const done = row.state.status === "completed";
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.dialogResetRow, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: styles.dialogResetInfo, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: styles.dialogResetLabel, children: [
              t(row.label),
              row.state.count > 1 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.countPill, children: t("resetItemCount", { count: row.state.count }) }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: styles.dialogResetMeta, children: done ? t("resetCompletedAt", {
              time: resetTimeText(locale, row.state.usedAt, "dateTime")
            }) : row.state.expiresAt === void 0 ? t("resetUnavailable") : t(row.state.count > 1 ? "resetExpiresInSoonest" : "resetExpiresIn", {
              time: countdownText(seconds, t)
            }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            import_client2.Button,
            {
              variant: done ? "outline" : "primary",
              size: "sm",
              disabled: done || processing,
              onClick: () => {
                onReset(row.kind);
              },
              children: done ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.IconCheckOutlineRegular, { size: 14 }),
                t("resetCompleted")
              ] }) : processing ? t(row.labelLong) : t("reset")
            }
          )
        ] }, row.kind);
      })
    ] })
  ] }) });
}

// src/client/PlanUsagePanel.tsx
var import_react5 = require("react");

// src/client/token-text.ts
function tokenText(value) {
  if (value < 1e3) return `${Math.round(value)}`;
  const thousands = value / 1e3;
  if (thousands < 1e3) return `${thousands < 10 ? thousands.toFixed(1) : Math.round(thousands)}K`;
  const millions = thousands / 1e3;
  if (millions < 1e3) return `${millions < 10 ? millions.toFixed(1) : Math.round(millions)}M`;
  return `${(millions / 1e3).toFixed(1)}B`;
}

// src/client/PlanUsagePanel.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var RANGES = ["7d", "30d", "all"];
var HOUR_MS = 36e5;
var SKELETON_ROWS = 3;
function shareText(tokens, total) {
  if (total <= 0) return "\u2014";
  return `${String(Math.round(tokens / total * 100))}%`;
}
function latestReported(series) {
  let latest;
  for (const value of series) {
    if (value > 0) latest = value;
  }
  return latest;
}
function decodeText(t, speed) {
  const reported = [
    { label: t("usageDecodePro"), value: latestReported(speed.proMax) },
    { label: t("usageDecodeLite"), value: latestReported(speed.lite) }
  ].filter((entry) => entry.value !== void 0);
  if (reported.length === 0) return void 0;
  return reported.map((entry) => `${entry.label} ${entry.value.toFixed(1)} tok/s`).join(" \xB7 ");
}
function Fact(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.factRow, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { className: styles.factLabel, children: props.label }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { className: styles.factValue, children: props.value })
  ] });
}
function Stat(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.stat, "data-wide": props.wide === true ? "true" : void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { className: styles.statLabel, children: props.label }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("dd", { className: styles.statValue, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: props.value }),
      props.meta === void 0 ? void 0 : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: styles.statMeta, children: props.meta })
    ] })
  ] });
}
function SkeletonRows(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_jsx_runtime4.Fragment, { children: Array.from({ length: SKELETON_ROWS }, (_, row) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("tr", { "aria-hidden": "true", children: Array.from({ length: props.columns }, (_2, column) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: styles.skeleton, "data-cell": "true", style: staggerAt(row) }) }, column)) }, row)) });
}
function PlanUsagePanel(props) {
  const { t, loadUsage, mcpQuota } = props;
  const [swap, setSwap] = (0, import_react5.useState)({
    range: "7d",
    direction: "none"
  });
  const [loads, setLoads] = (0, import_react5.useState)({});
  const [attempt, setAttempt] = (0, import_react5.useState)(0);
  const range = swap.range;
  const tabRefs = (0, import_react5.useRef)(/* @__PURE__ */ new Map());
  const baseId = (0, import_react5.useId)();
  const panelId = `${baseId}-panel`;
  const tabId = (candidate) => `${baseId}-tab-${candidate}`;
  const selectRange = (next) => {
    if (next === range) return;
    setSwap({
      range: next,
      direction: RANGES.indexOf(next) > RANGES.indexOf(range) ? "next" : "prev"
    });
  };
  (0, import_react5.useEffect)(() => {
    const controller = new AbortController();
    let current2 = true;
    setLoads((previous) => ({ ...previous, [range]: { phase: "loading" } }));
    loadUsage(range, controller.signal).then(
      (loaded) => {
        if (!current2) return;
        setLoads((previous) => ({
          ...previous,
          [range]: loaded === void 0 ? { phase: "failed" } : { phase: "ready", report: loaded }
        }));
      },
      () => {
        if (!current2) return;
        setLoads((previous) => ({ ...previous, [range]: { phase: "failed" } }));
      }
    );
    return () => {
      current2 = false;
      controller.abort();
    };
  }, [range, attempt, loadUsage]);
  const onTabKeyDown = (event, candidate) => {
    const index = RANGES.indexOf(candidate);
    let next;
    if (event.key === "ArrowRight") next = RANGES[(index + 1) % RANGES.length] ?? candidate;
    else if (event.key === "ArrowLeft") next = RANGES[(index - 1 + RANGES.length) % RANGES.length] ?? candidate;
    else if (event.key === "Home") next = RANGES[0] ?? candidate;
    else if (event.key === "End") next = RANGES[RANGES.length - 1] ?? candidate;
    else return;
    event.preventDefault();
    selectRange(next);
    tabRefs.current.get(next)?.focus();
  };
  const current = loads[range];
  const report = current?.phase === "ready" ? current.report : void 0;
  const loading = current === void 0 || current.phase === "loading";
  const failed = current?.phase === "failed";
  const activeDays = report === void 0 ? 0 : report.activity.days.filter((day) => day.tokens > 0).length;
  const empty = report !== void 0 && report.models.models.length === 0 && report.tools.tools.length === 0 && activeDays === 0 && report.credits.offPeakRate === void 0 && report.credits.totalCredits === void 0 && mcpQuota == null;
  const decode = report === void 0 ? void 0 : decodeText(t, report.decodeSpeed);
  const monthScoped = range === "all";
  const rangeLabel = { "7d": "range7d", "30d": "range30d", all: "rangeAll" };
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: styles.section, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.sectionHead, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h3", { className: styles.sectionTitle, children: t("usageTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "div",
        {
          className: styles.rangeTabs,
          role: "tablist",
          "aria-label": t("usageTitle"),
          style: {
            "--dzp-range-count": String(RANGES.length),
            "--dzp-range-index": String(Math.max(0, RANGES.indexOf(range)))
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: styles.rangeThumb, "aria-hidden": "true" }),
            RANGES.map((candidate) => {
              const selected = candidate === range;
              return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                "button",
                {
                  ref: (node) => {
                    if (node === null) tabRefs.current.delete(candidate);
                    else tabRefs.current.set(candidate, node);
                  },
                  id: tabId(candidate),
                  type: "button",
                  role: "tab",
                  className: styles.rangeTab,
                  "aria-selected": selected,
                  "aria-controls": panelId,
                  tabIndex: selected ? 0 : -1,
                  "data-loading": selected && loading ? "true" : void 0,
                  onClick: () => {
                    selectRange(candidate);
                  },
                  onKeyDown: (event) => {
                    onTabKeyDown(event, candidate);
                  },
                  children: t(rangeLabel[candidate])
                },
                candidate
              );
            })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      "div",
      {
        id: panelId,
        role: "tabpanel",
        "aria-labelledby": tabId(range),
        "aria-busy": loading || void 0,
        tabIndex: 0,
        className: styles.usagePanel,
        children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageSwap, "data-direction": swap.direction, children: [
          loading ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: styles.usageProgress, "aria-hidden": "true" }) : null,
          failed ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageFailure, role: "status", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: styles.warning, children: t("usageFailed") }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "button",
              {
                type: "button",
                className: styles.usageRetry,
                onClick: () => {
                  setAttempt((value) => value + 1);
                },
                children: t("refresh")
              }
            )
          ] }) : null,
          loading ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageBlock, role: "status", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: styles.usageStatus, children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: styles.spinner, "aria-hidden": "true" }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t("usageLoading") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("table", { className: styles.usageTable, children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("tr", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("usageModel") }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("usageTokens") }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("usageShare") })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("tbody", { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(SkeletonRows, { columns: 3 }) })
            ] })
          ] }) : null,
          report === void 0 ? null : empty ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: styles.emptyState, role: "status", children: t("usageEmpty") }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageSection, children: [
            report.models.models.length === 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageBlock, children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageSectionHead, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h4", { className: styles.dialogSectionTitle, children: t("usageModels") }),
                monthScoped ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: styles.sectionMeta, children: t("range30d") }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("table", { className: styles.usageTable, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("usageModel") }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("usageTokens") }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("usageShare") })
                ] }) }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("tbody", { children: report.models.models.map((model) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("td", { children: model.model }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("td", { children: tokenText(model.tokens) }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("td", { children: shareText(model.tokens, report.models.tokens) })
                ] }, model.model)) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: styles.usageTotal, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t("usageCalls") }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: String(report.models.calls) })
              ] })
            ] }),
            report.tools.tools.length === 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageBlock, children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageSectionHead, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h4", { className: styles.dialogSectionTitle, children: t("usageTools") }),
                monthScoped ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: styles.sectionMeta, children: t("range30d") }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("table", { className: styles.usageTable, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("toolName") }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("th", { children: t("toolCalls") })
                ] }) }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("tbody", { children: report.tools.tools.map((tool) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("td", { children: tool.tool }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("td", { children: String(tool.calls) })
                ] }, tool.tool)) })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageBlock, children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: styles.usageSectionHead, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h4", { className: styles.dialogSectionTitle, children: t("usageActivity") }) }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("dl", { className: styles.stats, children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Stat, { label: t("usageActiveDays"), value: String(activeDays) }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  Stat,
                  {
                    label: t("usagePeakDay"),
                    value: tokenText(report.activity.peakDayTokens),
                    meta: report.activity.peakDay
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  Stat,
                  {
                    label: t("usageStreak"),
                    value: `${String(report.activity.currentStreakDays)} / ${String(report.activity.longestStreakDays)}`
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  Stat,
                  {
                    label: t("usageUsageTime"),
                    value: `${(report.activity.totalUsageMs / HOUR_MS).toFixed(1)} h`
                  }
                ),
                report.credits.cacheHitRate === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  Stat,
                  {
                    label: monthScoped ? `${t("usageCacheHit")} (${t("range30d")})` : t("usageCacheHit"),
                    value: `${(report.credits.cacheHitRate * 100).toFixed(1)}%`
                  }
                ),
                report.credits.offPeakRate === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  Stat,
                  {
                    label: monthScoped ? `${t("usageOffPeakRate")} (${t("range30d")})` : t("usageOffPeakRate"),
                    value: `${(report.credits.offPeakRate * 100).toFixed(1)}%`
                  }
                ),
                report.credits.totalCredits === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  Stat,
                  {
                    label: monthScoped ? `${t("usageTotalCredits")} (${t("range30d")})` : t("usageTotalCredits"),
                    value: tokenText(report.credits.totalCredits)
                  }
                ),
                mcpQuota == null ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  Stat,
                  {
                    label: t("usageMcpQuota"),
                    value: mcpQuota.remainingPercentage !== void 0 ? `${mcpQuota.remainingPercentage.toFixed(mcpQuota.remainingPercentage >= 10 ? 0 : 1)}%` : String(mcpQuota.remaining ?? mcpQuota.total ?? "\u2014"),
                    meta: mcpQuota.total !== void 0 && mcpQuota.remaining !== void 0 ? t("usageMcpRemaining", { remaining: mcpQuota.remaining, total: mcpQuota.total }) : void 0
                  }
                ),
                decode === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Stat, { label: t("usageDecodeSpeed"), value: decode, wide: true })
              ] })
            ] }),
            report.subscriptions.length === 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: styles.usageBlock, children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: styles.usageSectionHead, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h4", { className: styles.dialogSectionTitle, children: t("subscription") }) }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dl", { className: styles.facts, children: report.subscriptions.map((subscription) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                Fact,
                {
                  label: subscription.productName,
                  value: [
                    subscription.renewTime === void 0 ? void 0 : t("subscriptionRenew", { time: subscription.renewTime }),
                    subscription.billingCycle === void 0 ? void 0 : t("subscriptionCycle", { cycle: subscription.billingCycle }),
                    subscription.autoRenew ? t("subscriptionAutoRenew") : void 0
                  ].filter((entry) => entry !== void 0).join(" \xB7 ")
                },
                subscription.productName
              )) })
            ] })
          ] })
        ] }, range)
      }
    )
  ] });
}

// src/client/SignInCard.tsx
var import_react6 = require("react");
var import_client3 = require("@deepseek-ai/dsh-client-ui-primitives/client");
var import_jsx_runtime5 = require("react/jsx-runtime");
function Picker(props) {
  const { t, label, value, options, onChange } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: styles.pickerRow, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: t(label) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      "select",
      {
        className: styles.picker,
        value,
        onChange: (event) => {
          onChange(event.currentTarget.value);
        },
        children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: option.value, children: t(option.label) }, option.value))
      }
    )
  ] });
}
function WaitingNotice(props) {
  const { t, authorizeUrl, onCancel } = props;
  const [copied, setCopied] = (0, import_react6.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: styles.authorize, role: "status", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: styles.status, children: authorizeUrl === void 0 ? t("planWaiting") : t("planAuthorizeHint") }),
    authorizeUrl === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: styles.spinner, "aria-hidden": "true" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("a", { className: styles.authorizeLink, href: authorizeUrl, target: "_blank", rel: "noreferrer", children: authorizeUrl }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: styles.signInActions, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          import_client3.Button,
          {
            variant: "outline",
            size: "sm",
            onClick: () => {
              void (0, import_client3.writeClipboard)(authorizeUrl).then(() => {
                setCopied(true);
              });
            },
            children: copied ? t("planCopied") : t("planCopy")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_client3.Button, { variant: "ghost", size: "sm", onClick: onCancel, children: t("planCancel") })
      ] })
    ] })
  ] });
}
function SignInCard(props) {
  const { t, loginState, deployment, planKind, onDeployment, onPlanKind, onSignIn, onCancel } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: styles.page, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: styles.signInCard, children: loginState.state === "waiting" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    WaitingNotice,
    {
      t,
      ...loginState.authorizeUrl === void 0 ? {} : { authorizeUrl: loginState.authorizeUrl },
      onCancel
    }
  ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: styles.pickers, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        Picker,
        {
          t,
          label: "planDeployment",
          value: deployment,
          options: [
            { value: "zai", label: "planDeploymentZai" },
            { value: "bigmodel", label: "planDeploymentBigmodel" }
          ],
          onChange: (value) => {
            onDeployment(value);
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        Picker,
        {
          t,
          label: "planKind",
          value: planKind,
          options: [
            { value: "individual-coding-plan", label: "planKindIndividual" },
            { value: "team-coding-plan", label: "planKindTeam" },
            { value: "start-plan", label: "planKindStart" }
          ],
          onChange: (value) => {
            onPlanKind(value);
          }
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: styles.note, children: t("planSignInHint") }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: styles.signInActions, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_client3.Button, { variant: "primary", size: "md", onClick: onSignIn, children: t("planSignIn") }) })
  ] }) }) });
}

// src/client/PlanPanel.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
var COMPLETION_NOTICE_MS = 8e3;
var SKELETON_ROWS2 = 3;
function FactRow(props) {
  const { label, value, stale = false } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.heroRow, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("dt", { className: styles.heroLabel, children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("dd", { className: `${styles.heroValue}${stale ? ` ${styles.heroValueStale}` : ""}`, children: value })
  ] });
}
function PlanPanel(props) {
  const { t, loadUsage, currentLocale } = props;
  const latestProps = (0, import_react7.useRef)(props);
  latestProps.current = props;
  const fallbackStore = (0, import_react7.useMemo)(() => new PlanQuotaStore({
    loadAccount: () => latestProps.current.loadAccount(),
    loadStatus: latestProps.current.loadStatus === void 0 ? void 0 : () => latestProps.current.loadStatus(),
    beginLogin: (d, k) => latestProps.current.beginLogin(d, k),
    loadLoginState: () => latestProps.current.loadLoginState(),
    cancelLogin: () => latestProps.current.cancelLogin(),
    logout: () => latestProps.current.logout(),
    refreshCredential: latestProps.current.refreshCredential === void 0 ? void 0 : () => latestProps.current.refreshCredential(),
    loadQuota: () => latestProps.current.loadQuota(),
    loadBoosterPack: latestProps.current.loadBoosterPack === void 0 ? void 0 : () => latestProps.current.loadBoosterPack(),
    loadMcpQuota: latestProps.current.loadMcpQuota === void 0 ? void 0 : () => latestProps.current.loadMcpQuota(),
    loadResetStatus: () => latestProps.current.loadResetStatus(),
    useReset: (kind, key) => latestProps.current.useReset(kind, key),
    requestResetOpportunity: (key) => latestProps.current.requestResetOpportunity(key),
    markResetHistoryRead: () => latestProps.current.markResetHistoryRead()
  }), []);
  (0, import_react7.useEffect)(() => {
    return () => {
      if (props.store === void 0) fallbackStore.dispose();
    };
  }, [props.store, fallbackStore]);
  const activeStore = props.store ?? fallbackStore;
  const state = useSharedQuotaStore(activeStore, true);
  const [deployment, setDeployment] = (0, import_react7.useState)("zai");
  const [planKind, setPlanKind] = (0, import_react7.useState)("individual-coding-plan");
  const [refreshingCred, setRefreshingCred] = (0, import_react7.useState)(false);
  const [credFeedback, setCredFeedback] = (0, import_react7.useState)();
  const [now, setNow] = (0, import_react7.useState)(() => Date.now());
  const { loaded, status, loginState, quota, boosterPack, mcpQuota, resets, resetting, notice } = state;
  const account = status.state === "signed-out" ? void 0 : status.account;
  const expired = status.state === "expired";
  const countingDown = resets.fiveHour.expiresAt !== void 0 || resets.week.expiresAt !== void 0;
  (0, import_react7.useEffect)(() => {
    if (!countingDown) return;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1e3);
    return () => {
      clearInterval(timer);
    };
  }, [countingDown]);
  const signIn = () => {
    void activeStore.beginLogin(deployment, planKind).catch((error) => {
      console.warn("zhipu-plan: sign-in rejected:", error);
    });
  };
  const reSignIn = (targetDeployment, targetPlanKind) => {
    setDeployment(targetDeployment);
    setPlanKind(targetPlanKind);
    void activeStore.beginLogin(targetDeployment, targetPlanKind).catch((error) => {
      console.warn("zhipu-plan: re-sign-in rejected:", error);
    });
  };
  const onRefreshCredential = () => {
    if (props.refreshCredential === void 0 || refreshingCred) return;
    setRefreshingCred(true);
    setCredFeedback(void 0);
    activeStore.refreshCredential().then(
      () => {
        setCredFeedback({ ok: true, text: t("planRefreshDone") });
      },
      (error) => {
        const reason = error instanceof Error && error.message.trim() !== "" ? error.message.trim() : "unknown";
        setCredFeedback({ ok: false, text: t("planRefreshFailed", { reason }) });
      }
    ).finally(() => {
      setRefreshingCred(false);
    });
  };
  if (!loaded) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.page, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: styles.status, role: "status", children: t("planPending") }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: styles.hero, "aria-hidden": "true", children: Array.from({ length: 2 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.skeletonRow, children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: styles.skeleton, "data-wide": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: styles.skeleton })
      ] }, index)) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: styles.quotaCards, "aria-hidden": "true", children: Array.from({ length: SKELETON_ROWS2 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.quotaCard, style: staggerAt(index), children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: styles.skeleton, "data-wide": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: styles.skeleton, "data-figure": "true" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: styles.skeleton })
      ] }, index)) })
    ] });
  }
  const locale = currentLocale();
  const errorText = resets.fiveHour.error ?? resets.week.error;
  if (account === void 0 || loginState.state === "waiting" || loginState.state === "failed") {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.page, children: [
      loginState.state === "failed" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: styles.error, role: "status", children: loginState.message }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        SignInCard,
        {
          t,
          loginState: loginState.state === "failed" ? { state: "idle" } : loginState,
          deployment,
          planKind,
          onDeployment: setDeployment,
          onPlanKind: setPlanKind,
          onSignIn: signIn,
          onCancel: () => {
            void activeStore.cancelLogin();
          }
        }
      )
    ] });
  }
  const completedNotice = notice === void 0 || Date.now() - notice.at > COMPLETION_NOTICE_MS ? void 0 : notice.kind;
  const teamScope = account.organizationName !== void 0 || account.organizationId !== void 0 ? `${account.organizationName ?? account.organizationId}${account.projectName ?? account.projectId ? ` / ${account.projectName ?? account.projectId}` : ""}` : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.page, children: [
    !expired ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.error, role: "alert", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: t("planExpiredAlert") }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        import_client4.Button,
        {
          variant: "primary",
          size: "sm",
          onClick: () => {
            reSignIn(account.deployment, account.planKind);
          },
          children: t("planReSignIn")
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: styles.hero, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("dl", { className: styles.heroFacts, children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(FactRow, { label: t("planAccount"), value: account.accountLabel }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          FactRow,
          {
            label: t("planDeployment"),
            value: t(account.deployment === "zai" ? "planDeploymentZai" : "planDeploymentBigmodel")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(FactRow, { label: t("planKind"), value: t(planKindKey(account.planKind)) }),
        teamScope === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(FactRow, { label: t("planTeamScope"), value: teamScope }),
        account.jwtExpiresAt === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          FactRow,
          {
            label: t("planTokenExpiry"),
            stale: expired || account.jwtExpired,
            value: expired || account.jwtExpired ? t("planTokenExpired") : resetTimeText(locale, account.jwtExpiresAt, "dateTime")
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.heroFooter, children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: styles.heroMeta, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: styles.heroMetaItem, children: t("localNote") }) }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: styles.heroActions, children: [
          account.planKind !== "team-coding-plan" || props.refreshCredential === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            import_client4.Button,
            {
              variant: "outline",
              size: "sm",
              disabled: refreshingCred,
              onClick: onRefreshCredential,
              children: refreshingCred ? t("planRefreshingCredential") : t("planRefreshCredential")
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            import_client4.Button,
            {
              variant: "outline",
              size: "sm",
              onClick: () => {
                void activeStore.logout();
              },
              children: t("planSignOut")
            }
          )
        ] })
      ] })
    ] }),
    credFeedback === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: credFeedback.ok ? styles.notice : styles.error, role: "status", children: credFeedback.text }),
    expired ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        QuotaSection,
        {
          t,
          locale,
          quota,
          boosterPack,
          resets,
          resetting,
          onReset: (kind) => {
            void activeStore.spendReset(kind, (detail) => detail === "" ? t("resetFailed") : `${t("resetFailed")} ${detail}`);
          },
          onRefresh: () => {
            void activeStore.refresh();
          },
          now
        }
      ),
      completedNotice === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: styles.notice, role: "status", children: t(completedNotice === "five_hour" ? "resetDoneFiveHour" : "resetDoneWeek") }),
      errorText === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: styles.error, role: "status", children: errorText }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(PlanUsagePanel, { t, loadUsage, mcpQuota })
    ] })
  ] });
}
function planKindKey(kind) {
  if (kind === "team-coding-plan") return "planKindTeam";
  if (kind === "start-plan") return "planKindStart";
  return "planKindIndividual";
}

// src/client/SettingsTabs.tsx
var import_react8 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
function SettingsTabs(props) {
  const { t, tabs, render } = props;
  const tabsId = (0, import_react8.useId)();
  const buttons = (0, import_react8.useRef)([]);
  const [activeId, setActiveId] = (0, import_react8.useState)();
  const [visited, setVisited] = (0, import_react8.useState)(() => /* @__PURE__ */ new Set());
  const active = tabs.find((tab) => tab.id === activeId)?.id ?? tabs[0]?.id;
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.id === active));
  (0, import_react8.useEffect)(() => {
    if (active === void 0) return;
    setVisited((prior) => prior.has(active) ? prior : new Set(prior).add(active));
  }, [active]);
  const onKeyDown = (event, index) => {
    const last = tabs.length - 1;
    let next;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === void 0) return;
    event.preventDefault();
    setActiveId(tabs[next]?.id);
    buttons.current[next]?.focus();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("section", { className: styles.panel, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: styles.shell, children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
      "div",
      {
        className: styles.tabs,
        role: "tablist",
        "aria-label": t("nav"),
        style: {
          "--dzp-tab-count": String(tabs.length),
          "--dzp-tab-index": String(activeIndex)
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: styles.tabsThumb, "aria-hidden": "true" }),
          tabs.map((tab, index) => {
            const selected = tab.id === active;
            return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "button",
              {
                ref: (node) => {
                  buttons.current[index] = node;
                },
                type: "button",
                role: "tab",
                id: `${tabsId}-tab-${tab.id}`,
                "aria-selected": selected,
                "aria-controls": `${tabsId}-panel-${tab.id}`,
                tabIndex: selected ? 0 : -1,
                className: styles.tab,
                onClick: () => {
                  setActiveId(tab.id);
                },
                onKeyDown: (event) => {
                  onKeyDown(event, index);
                },
                children: t(tab.label)
              },
              tab.id
            );
          })
        ]
      }
    ),
    tabs.filter((tab) => tab.id === active || visited.has(tab.id)).map((tab) => {
      const selected = tab.id === active;
      return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "div",
        {
          id: `${tabsId}-panel-${tab.id}`,
          className: styles.tabPanel,
          role: "tabpanel",
          "aria-labelledby": `${tabsId}-tab-${tab.id}`,
          hidden: !selected,
          children: render(tab.id, (nextId) => {
            setActiveId(nextId);
          })
        },
        tab.id
      );
    })
  ] }) });
}

// src/client/locales.ts
var zh = {
  nav: "\u667A\u8C31\u5957\u9910",
  tabWeb: "\u8054\u7F51\u80FD\u529B",
  tabAccount: "\u5957\u9910\u8D26\u6237",
  planPending: "\u6B63\u5728\u8BFB\u53D6\u5957\u9910\u72B6\u6001\u2026",
  planAccount: "\u8D26\u53F7",
  planDeployment: "\u6388\u6743\u90E8\u7F72",
  planDeploymentZai: "Z.ai\uFF08\u56FD\u9645\u533A\uFF09",
  planDeploymentBigmodel: "BigModel\uFF08\u4E2D\u56FD\u5927\u9646\uFF09",
  planKind: "\u5957\u9910\u7C7B\u578B",
  planKindIndividual: "\u4E2A\u4EBA\u7F16\u7801\u5957\u9910",
  planKindTeam: "Team \u7F16\u7801\u5957\u9910",
  planKindStart: "Start Plan",
  planRefreshCredential: "\u5237\u65B0\u51ED\u636E",
  planRefreshingCredential: "\u6B63\u5728\u5237\u65B0\u2026",
  planRefreshDone: "\u56E2\u961F\u51ED\u636E\u5DF2\u5237\u65B0",
  planRefreshFailed: "\u51ED\u636E\u5237\u65B0\u5931\u8D25\uFF1A{reason}",
  planTeamScope: "\u56E2\u961F\u4F5C\u7528\u57DF",
  planExpiredAlert: "\u767B\u5F55\u51ED\u8BC1\u5DF2\u8FC7\u671F\u6216\u88AB\u64A4\u9500\uFF0C\u6A21\u578B\u8DEF\u7531\u4E0E MCP \u5DE5\u5177\u5DF2\u6682\u505C\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  planReSignIn: "\u91CD\u65B0\u767B\u5F55",
  planTokenExpiry: "\u767B\u5F55\u6709\u6548\u671F\u81F3",
  planTokenExpired: "\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55",
  planSignIn: "\u767B\u5F55\u667A\u8C31\u5957\u9910",
  planSignInHint: "\u767B\u5F55\u540E\u4F1A\u5199\u5165\u5957\u9910\u51ED\u636E\uFF0CGLM \u6A21\u578B\u968F\u5373\u53EF\u5728\u300C\u6A21\u578B\u300D\u8BBE\u7F6E\u4E2D\u9009\u7528\u3002",
  planWaiting: "\u6B63\u5728\u7B49\u5F85\u6388\u6743\u5B8C\u6210\u2026",
  planAuthorizeHint: "\u8BF7\u5728\u6D4F\u89C8\u5668\u4E2D\u5B8C\u6210\u6388\u6743\uFF1B\u82E5\u9875\u9762\u672A\u6253\u5F00\uFF0C\u53EF\u590D\u5236\u4EE5\u4E0B\u5730\u5740\uFF1A",
  planCopy: "\u590D\u5236\u6388\u6743\u5730\u5740",
  planCopied: "\u5DF2\u590D\u5236",
  planCancel: "\u53D6\u6D88",
  planSignOut: "\u9000\u51FA\u767B\u5F55",
  quotaTitle: "\u5269\u4F59\u989D\u5EA6",
  quotaFiveHour: "5 \u5C0F\u65F6\u5269\u4F59",
  quotaWeekly: "\u6BCF\u5468\u5269\u4F59",
  quotaTools: "\u5DE5\u5177\u8C03\u7528",
  quotaUpdatedAt: "\u66F4\u65B0\u4E8E {time}",
  quotaStartPlanRemaining: "\u5269\u4F59 {remaining} / {total}",
  quotaStartPlanExpires: "\u5230\u671F {time}",
  quotaBoosterTitle: "\u52A0\u6CB9\u5305\u4F59\u91CF",
  quotaBoosterRemaining: "\u5269\u4F59 {remaining} / {total}",
  quotaBoosterExpires: "\u5230\u671F {time}",
  quotaBoosterCount: "{count} \u4E2A\u53EF\u7528\u52A0\u6CB9\u5305",
  quotaStale: "\u4E0A\u6B21\u83B7\u53D6\u7684\u6570\u636E",
  refresh: "\u5237\u65B0",
  unavailable: "\u2014",
  reset: "\u91CD\u7F6E",
  resetAriaFiveHour: "\u91CD\u7F6E 5 \u5C0F\u65F6\u989D\u5EA6",
  resetAriaWeek: "\u91CD\u7F6E\u5468\u989D\u5EA6",
  resetCompleted: "\u5DF2\u91CD\u7F6E",
  resetCompletedAt: "{time} \u5DF2\u91CD\u7F6E",
  resetDialogTitle: "\u53EF\u91CD\u7F6E\u989D\u5EA6",
  resetDialogRemaining: "\u5269\u4F59\u7528\u91CF",
  resetDialogResettable: "\u53EF\u91CD\u7F6E\u989D\u5EA6",
  resetDialogFiveHour: "5 \u5C0F\u65F6\u989D\u5EA6\u91CD\u7F6E",
  resetDialogWeek: "\u5468\u989D\u5EA6\u91CD\u7F6E",
  resetExpiresIn: "{time}\u540E\u8FC7\u671F",
  resetExpiresInSoonest: "\u6700\u5FEB {time}\u540E\u8FC7\u671F",
  resetItemCount: "{count} \u6B21",
  resetOpportunity: "{count} \u6B21\u91CD\u7F6E\u989D\u5EA6",
  resetCountdown: "\u5269\u4F59 {time}",
  resetCountdownDaysHours: "{days} \u5929 {hours} \u5C0F\u65F6",
  resetCountdownDaysOnly: "{days} \u5929",
  resetCountdownHoursMinutes: "{hours} \u5C0F\u65F6 {minutes} \u5206",
  resetCountdownHoursOnly: "{hours} \u5C0F\u65F6",
  resetCountdownMinutesSeconds: "{minutes} \u5206 {seconds} \u79D2",
  resetProcessing: "\u6B63\u5728\u91CD\u7F6E\u2026",
  resetProcessingFiveHour: "\u6B63\u5728\u91CD\u7F6E 5 \u5C0F\u65F6\u989D\u5EA6\u2026",
  resetProcessingWeek: "\u6B63\u5728\u91CD\u7F6E\u672C\u5468\u989D\u5EA6\u2026",
  resetFailed: "\u91CD\u7F6E\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5",
  resetDoneFiveHour: "5 \u5C0F\u65F6\u989D\u5EA6\u5DF2\u91CD\u7F6E",
  resetDoneWeek: "\u5468\u989D\u5EA6\u5DF2\u91CD\u7F6E",
  resetUnavailable: "\u6682\u65E0\u53EF\u7528\u91CD\u7F6E\u989D\u5EA6",
  usageTitle: "\u7528\u91CF\u8D8B\u52BF",
  range7d: "\u6700\u8FD1 7 \u5929",
  range30d: "\u6700\u8FD1 30 \u5929",
  rangeAll: "\u5168\u90E8\u65F6\u95F4",
  usageLoading: "\u6B63\u5728\u8BFB\u53D6\u670D\u52A1\u7AEF\u7528\u91CF\u2026",
  usageFailed: "\u670D\u52A1\u7AEF\u7528\u91CF\u8BFB\u53D6\u5931\u8D25\uFF0C\u53EF\u7A0D\u540E\u91CD\u8BD5\u3002",
  usageEmpty: "\u8BE5\u8303\u56F4\u5185\u6CA1\u6709\u670D\u52A1\u7AEF\u7528\u91CF\u8BB0\u5F55\u3002",
  usageModels: "\u6309\u6A21\u578B",
  usageModel: "\u6A21\u578B",
  usageTokens: "Tokens",
  usageShare: "\u5360\u6BD4",
  usageCalls: "\u8C03\u7528\u6B21\u6570",
  usageTools: "\u6309\u5DE5\u5177",
  usageActivity: "\u6D3B\u8DC3\u5EA6",
  toolName: "\u5DE5\u5177",
  toolCalls: "\u8C03\u7528",
  usageActiveDays: "\u6D3B\u8DC3\u5929\u6570",
  usagePeakDay: "\u5CF0\u503C\u5355\u65E5",
  usageStreak: "\u8FDE\u7EED\u5929\u6570",
  usageUsageTime: "\u7D2F\u8BA1\u7528\u65F6",
  usageCacheHit: "\u7F13\u5B58\u547D\u4E2D\u7387",
  usageOffPeakRate: "\u95F2\u65F6\u7528\u91CF\u5360\u6BD4",
  usageTotalCredits: "\u7D2F\u8BA1\u6D88\u8017\u79EF\u5206",
  usageMcpQuota: "\u5B98\u65B9 MCP \u989D\u5EA6",
  usageMcpRemaining: "\u5269\u4F59 {remaining} / {total}",
  usageDecodeSpeed: "\u89E3\u7801\u901F\u5EA6",
  usageDecodePro: "Pro/Max",
  usageDecodeLite: "Lite",
  subscription: "\u8BA2\u9605",
  subscriptionRenew: "\u4E0B\u6B21\u7EED\u8D39\uFF1A{time}",
  subscriptionCycle: "\u8BA1\u8D39\u5468\u671F\uFF1A{cycle}",
  subscriptionAutoRenew: "\u81EA\u52A8\u7EED\u8D39",
  localNote: "\u989D\u5EA6\u4E0E\u7528\u91CF\u5747\u6765\u81EA\u667A\u8C31\u670D\u52A1\u7AEF\u3002",
  backendHint: "\u5728\u5185\u7F6E\u8054\u7F51\u5DE5\u5177\u4E4B\u5916\u9644\u52A0\u7684\u667A\u8C31\u5DE5\u5177\uFF1B\u590D\u7528\u672C\u63D2\u4EF6\u767B\u5F55\u7684\u5957\u9910\u51ED\u636E\uFF0C\u65E0\u9700\u5355\u72EC\u914D\u7F6E Key\u3002",
  backendSearch: "\u667A\u8C31\u8054\u7F51\u641C\u7D22",
  backendSearchHint: "\u542F\u7528\u539F\u751F MCP \u670D\u52A1\u5668 zhipu-web-search\uFF0C\u63D0\u4F9B\u667A\u8C31\u8054\u7F51\u641C\u7D22\u80FD\u529B\u3002",
  backendReader: "\u667A\u8C31\u7F51\u9875\u8BFB\u53D6",
  backendReaderHint: "\u542F\u7528\u539F\u751F MCP \u670D\u52A1\u5668 zhipu-web-reader\uFF0C\u8BFB\u53D6\u6307\u5B9A\u7F51\u9875\u6B63\u6587\u3002",
  backendZread: "GitHub \u4ED3\u5E93\u5DE5\u5177",
  backendZreadHint: "\u542F\u7528\u539F\u751F MCP \u670D\u52A1\u5668 zhipu-zread\uFF0C\u68C0\u7D22\u5E76\u9605\u8BFB\u516C\u5F00 GitHub \u4ED3\u5E93\u3002",
  backendPromptLanguage: "\u667A\u8C31\u5DE5\u5177\u63D0\u793A\u8BED\u8A00",
  backendPromptLanguageHint: "\u5F00\u542F\u540E\u5DE5\u5177\u8BF4\u660E\u4E0E\u63D0\u793A\u6BB5\u843D\u4F7F\u7528\u4E2D\u6587\uFF0C\u5173\u95ED\u65F6\u4F7F\u7528\u82F1\u6587\u3002",
  backendToolLoading: "MCP \u5DE5\u5177\u6309\u9700\u52A0\u8F7D",
  backendToolLoadingHint: "\u5F00\u542F\u540E\u6309\u9700\u52A0\u8F7D MCP \u5DE5\u5177\u5B9A\u4E49\u4EE5\u51CF\u5C11\u4E0A\u4E0B\u6587\u5360\u7528\uFF1B\u5173\u95ED\u65F6\u9884\u8F7D\u5168\u90E8\u5DE5\u5177\u3002",
  backendFootnote: "\u5185\u7F6E web_search / web_fetch \u4FDD\u6301\u4E0D\u53D8\uFF1B\u4EE5\u4E0A\u901A\u8FC7 DSH \u539F\u751F MCP \u7BA1\u7406\u5668\u6302\u8F7D\u4E3A\u9644\u52A0\u80FD\u529B\uFF0C\u5F00\u5173\u5373\u65F6\u751F\u6548\u3002",
  backendReadOnly: "\u5F53\u524D\u914D\u7F6E\u4E3A\u53EA\u8BFB\uFF0C\u5F00\u5173\u6682\u4E0D\u53EF\u4FEE\u6539\u3002",
  backendNotReady: "\u5C1A\u672A\u767B\u5F55\u667A\u8C31\u5957\u9910\uFF0C\u5DE5\u5177\u6682\u4E0D\u53EF\u7528",
  backendNotReadySignedOut: "\u5F53\u524D\u672A\u767B\u5F55\u667A\u8C31\u5957\u9910\uFF0C\u667A\u8C31 MCP \u670D\u52A1\u5668\u5C1A\u672A\u6FC0\u6D3B\u3002",
  backendNotReadyExpired: "\u667A\u8C31\u767B\u5F55\u51ED\u8BC1\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u540E\u542F\u7528 MCP \u670D\u52A1\u5668\u3002",
  backendNotReadyCredential: "\u6682\u672A\u89E3\u6790\u5230\u5957\u9910\u5BC6\u94A5\uFF0C\u8BF7\u5728\u5957\u9910\u8D26\u6237\u9875\u5237\u65B0\u51ED\u636E\u3002",
  backendManagerUnavailable: "\u5F53\u524D\u5BBF\u4E3B\u672A\u6302\u8F7D\u539F\u751F MCP \u7BA1\u7406\u5668\uFF0C\u667A\u8C31 MCP \u5DE5\u5177\u6682\u4E0D\u53EF\u7528\u3002",
  backendOpenAccount: "\u524D\u5F80\u5957\u9910\u8D26\u6237",
  backendConnectorsTitle: "\u539F\u751F MCP \u670D\u52A1\u5668\u72B6\u6001",
  backendServerStateConnected: "\u5DF2\u8FDE\u63A5",
  backendServerStateConnecting: "\u8FDE\u63A5\u4E2D",
  backendServerStateFailed: "\u8FDE\u63A5\u5931\u8D25",
  backendServerStateDisabled: "\u5DF2\u5173\u95ED",
  backendServerStateInactive: "\u672A\u5C31\u7EEA",
  backendServerStateAwaitingCredential: "\u7B49\u5F85\u51ED\u636E",
  backendServerStateAwaitingOauth: "\u7B49\u5F85\u6388\u6743",
  backendServerStateUnavailable: "\u5BBF\u4E3B\u672A\u6302\u8F7D",
  backendLoadFailed: "\u8054\u7F51\u80FD\u529B\u8BBE\u7F6E\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u5237\u65B0\u91CD\u8BD5\u3002",
  backendSaveFailed: "\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  composerQuotaExpired: "\u9700\u91CD\u767B",
  composerQuotaTooltip: "\u667A\u8C31\u5957\u9910\u5269\u4F59\u989D\u5EA6",
  composerResetGrantBadge: "{count} \u6B21\u53EF\u91CD\u7F6E",
  composerConfirmReset: "\u786E\u8BA4\u91CD\u7F6E",
  composerCancelReset: "\u53D6\u6D88",
  composerOpenSettings: "\u6253\u5F00\u667A\u8C31\u5957\u9910\u8BBE\u7F6E",
  composerLoading: "\u6B63\u5728\u540C\u6B65\u989D\u5EA6\u2026"
};
var en = {
  nav: "Zhipu plan",
  tabWeb: "Web capabilities",
  tabAccount: "Plan account",
  planPending: "Reading the plan\u2026",
  planAccount: "Account",
  planDeployment: "Deployment",
  planDeploymentZai: "Z.ai (international)",
  planDeploymentBigmodel: "BigModel (mainland China)",
  planKind: "Plan",
  planKindIndividual: "Individual coding plan",
  planKindTeam: "Team coding plan",
  planKindStart: "Start Plan",
  planRefreshCredential: "Refresh credential",
  planRefreshingCredential: "Refreshing\u2026",
  planRefreshDone: "Team credential refreshed",
  planRefreshFailed: "Credential refresh failed: {reason}",
  planTeamScope: "Team scope",
  planExpiredAlert: "Your sign-in expired or was revoked; model routes and MCP tools are paused until you sign in again.",
  planReSignIn: "Re-sign in",
  planTokenExpiry: "Signed in until",
  planTokenExpired: "Expired; sign in again",
  planSignIn: "Sign in to the Zhipu plan",
  planSignInHint: "Signing in stores the plan credential; the GLM models then appear in Models settings.",
  planWaiting: "Waiting for the authorization to finish\u2026",
  planAuthorizeHint: "Finish the authorization in your browser; if no page opened, copy this address:",
  planCopy: "Copy the address",
  planCopied: "Copied",
  planCancel: "Cancel",
  planSignOut: "Sign out",
  quotaTitle: "Quota remaining",
  quotaFiveHour: "5-hour remaining",
  quotaWeekly: "Weekly remaining",
  quotaTools: "Tool calls",
  quotaUpdatedAt: "Updated {time}",
  quotaStartPlanRemaining: "Remaining {remaining} / {total}",
  quotaStartPlanExpires: "Expires {time}",
  quotaBoosterTitle: "Booster pack",
  quotaBoosterRemaining: "Remaining {remaining} / {total}",
  quotaBoosterExpires: "Expires {time}",
  quotaBoosterCount: "{count} active pack(s)",
  quotaStale: "Last known data",
  refresh: "Refresh",
  unavailable: "\u2014",
  reset: "Reset",
  resetAriaFiveHour: "Reset the 5-hour quota",
  resetAriaWeek: "Reset the weekly quota",
  resetCompleted: "Reset",
  resetCompletedAt: "Reset {time}",
  resetDialogTitle: "Resettable quota",
  resetDialogRemaining: "Remaining usage",
  resetDialogResettable: "Resettable quota",
  resetDialogFiveHour: "5-hour quota reset",
  resetDialogWeek: "Weekly quota reset",
  resetExpiresIn: "Expires in {time}",
  resetExpiresInSoonest: "Soonest expires in {time}",
  resetItemCount: "{count} available",
  resetOpportunity: "{count} quota resets",
  resetCountdown: "{time} left",
  resetCountdownDaysHours: "{days}d {hours}h",
  resetCountdownDaysOnly: "{days}d",
  resetCountdownHoursMinutes: "{hours}h {minutes}m",
  resetCountdownHoursOnly: "{hours}h",
  resetCountdownMinutesSeconds: "{minutes}m {seconds}s",
  resetProcessing: "Resetting\u2026",
  resetProcessingFiveHour: "Resetting the 5-hour quota\u2026",
  resetProcessingWeek: "Resetting the weekly quota\u2026",
  resetFailed: "Reset failed; try again",
  resetDoneFiveHour: "The 5-hour quota was reset",
  resetDoneWeek: "The weekly quota was reset",
  resetUnavailable: "No reset is available",
  usageTitle: "Usage trends",
  range7d: "Last 7 days",
  range30d: "Last 30 days",
  rangeAll: "All time",
  usageLoading: "Reading server-side usage\u2026",
  usageFailed: "Server-side usage could not be read; try again later.",
  usageEmpty: "No server-side usage in this window.",
  usageModels: "By model",
  usageModel: "Model",
  usageTokens: "Tokens",
  usageShare: "Share",
  usageCalls: "Calls",
  usageTools: "By tool",
  usageActivity: "Activity",
  toolName: "Tool",
  toolCalls: "Calls",
  usageActiveDays: "Active days",
  usagePeakDay: "Peak day",
  usageStreak: "Streak",
  usageUsageTime: "Time spent",
  usageCacheHit: "Cache hit rate",
  usageOffPeakRate: "Off-peak share",
  usageTotalCredits: "Total credits",
  usageMcpQuota: "Official MCP quota",
  usageMcpRemaining: "{remaining} / {total} left",
  usageDecodeSpeed: "Decode speed",
  usageDecodePro: "Pro/Max",
  usageDecodeLite: "Lite",
  subscription: "Subscription",
  subscriptionRenew: "Next renewal: {time}",
  subscriptionCycle: "Billing cycle: {cycle}",
  subscriptionAutoRenew: "Auto-renews",
  localNote: "Quota and usage come from the Zhipu servers.",
  backendHint: "Additional Zhipu tools layered beside the built-in web tools; they reuse the plan credential this plugin signs in with \u2014 no separate key.",
  backendSearch: "Zhipu web search",
  backendSearchHint: "Enable native MCP server zhipu-web-search for Zhipu web search.",
  backendReader: "Zhipu web reader",
  backendReaderHint: "Enable native MCP server zhipu-web-reader to read webpage content.",
  backendZread: "GitHub repository tools",
  backendZreadHint: "Enable native MCP server zhipu-zread for exploring public GitHub repos.",
  backendPromptLanguage: "Zhipu tool language",
  backendPromptLanguageHint: "On: tool descriptions and prompt sections in Chinese; off: English.",
  backendToolLoading: "On-demand MCP tool loading",
  backendToolLoadingHint: "On: load MCP tool schemas on demand to save context; off: preload tools eagerly.",
  backendFootnote: "Built-in web_search / web_fetch stay untouched; these mount via the native DSH MCP manager and apply immediately.",
  backendReadOnly: "The settings are read-only right now; the switches cannot be changed.",
  backendNotReady: "Not signed in to the Zhipu plan yet; these tools cannot run",
  backendNotReadySignedOut: "Not signed in to a Zhipu plan yet; these MCP servers remain inactive.",
  backendNotReadyExpired: "Your Zhipu sign-in has expired; sign in again to re-enable MCP servers.",
  backendNotReadyCredential: "No plan credential resolved; refresh or sign in on the Account tab.",
  backendManagerUnavailable: "Native MCP manager is unavailable in this host; Zhipu MCP tools stay inactive.",
  backendOpenAccount: "Open Account",
  backendConnectorsTitle: "Native MCP Server Status",
  backendServerStateConnected: "Connected",
  backendServerStateConnecting: "Connecting",
  backendServerStateFailed: "Failed",
  backendServerStateDisabled: "Disabled",
  backendServerStateInactive: "Inactive",
  backendServerStateAwaitingCredential: "Awaiting credential",
  backendServerStateAwaitingOauth: "Awaiting auth",
  backendServerStateUnavailable: "Unavailable",
  backendLoadFailed: "Could not read the web capability settings; refresh and try again.",
  backendSaveFailed: "Saving the setting failed; try again.",
  composerQuotaExpired: "Re-auth",
  composerQuotaTooltip: "Zhipu plan quota remaining",
  composerResetGrantBadge: "{count} reset",
  composerConfirmReset: "Confirm reset",
  composerCancelReset: "Cancel",
  composerOpenSettings: "Open Zhipu Plan Settings",
  composerLoading: "Syncing quota\u2026"
};

// src/client/index.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
var NS = "settings.zhipuPlan";
var inject = ["slots", "locale", "remote", "remote.settings"];
var TABS = [
  { id: "web", label: "tabWeb" },
  { id: "account", label: "tabAccount" }
];
var SETTINGS_NAMESPACE = "zhipu-plan";
function settingsNamespace(ctx) {
  const namespace = ctx.get("remote.settings");
  if (namespace === void 0) {
    throw new Error("dsh-zhipu-plan: the settings Remote namespace is not mounted");
  }
  return namespace;
}
function backendSnapshot(namespace, writable) {
  const value = namespace.value ?? {};
  return {
    writable,
    settings: {
      search: value.search !== false,
      reader: value.reader !== false,
      zread: value.zread === true,
      zhPrompt: value.zhPrompt === true,
      mcpToolLoading: value.mcpToolLoading === "eager" ? "eager" : "on-demand"
    }
  };
}
async function loadBackendSettings(ctx) {
  const view = unwrap("settings/describe", await settingsNamespace(ctx).describe());
  const namespace = view.namespaces.find((candidate) => candidate.ns === SETTINGS_NAMESPACE);
  return namespace === void 0 ? void 0 : backendSnapshot(namespace, view.writable);
}
async function saveBackendSetting(ctx, key, value) {
  const remote = settingsNamespace(ctx);
  const view = unwrap("settings/describe", await remote.describe());
  const namespace = view.namespaces.find((candidate) => candidate.ns === SETTINGS_NAMESPACE);
  if (namespace === void 0) {
    throw new Error("dsh-zhipu-plan: the zhipu-plan settings namespace is unavailable");
  }
  const response = await remote.mutate(SETTINGS_NAMESPACE, [{ op: "set", path: [key], value }], namespace.revision);
  return backendSnapshot(unwrap("settings/mutate", response), view.writable);
}
function planNamespace(ctx) {
  const namespace = ctx.get("remote.zhipuPlan");
  if (namespace === void 0) {
    throw new Error("dsh-zhipu-plan: the zhipuPlan Remote namespace is not mounted");
  }
  return namespace;
}
function unwrap(endpoint, result) {
  if (!result.ok) throw new Error(`${endpoint} rejected: ${result.error.message}`);
  return result.value;
}
function openZhipuPlanSettings(ctx) {
  const registry = ctx.slots;
  const store = registry.entries?.("sidebar.settings")?.[0]?.store;
  if (typeof store !== "object" || store === null) return;
  store.create?.()?.actions?.openSection?.("zhipu-plan");
}
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-zhipu-plan: copy dictionaries");
  ctx.effect(async () => {
    const dispose = await ctx.remote.$mount(typert_remote_client_default);
    return () => dispose();
  }, "dsh-zhipu-plan: remote namespace");
  const t = ctx.locale.bind(NS);
  const backendOperations = {
    load: () => loadBackendSettings(ctx),
    save: (key, value) => saveBackendSetting(ctx, key, value),
    loadConnectorStatus: async () => {
      const result = await planNamespace(ctx).connectorStatus();
      return result.ok ? result.value : void 0;
    }
  };
  const planOperations = {
    loadAccount: async () => {
      const status = unwrap("zhipuPlan/status", await planNamespace(ctx).status());
      return status.state === "signed-in" ? status.account : void 0;
    },
    loadStatus: async () => unwrap("zhipuPlan/status", await planNamespace(ctx).status()),
    beginLogin: async (deployment, planKind) => {
      unwrap("zhipuPlan/beginLogin", await planNamespace(ctx).beginLogin(deployment, planKind));
    },
    loadLoginState: async () => unwrap("zhipuPlan/loginState", await planNamespace(ctx).loginState()),
    cancelLogin: async () => {
      unwrap("zhipuPlan/cancelLogin", await planNamespace(ctx).cancelLogin());
    },
    logout: async () => {
      unwrap("zhipuPlan/logout", await planNamespace(ctx).logout());
    },
    refreshCredential: async () => {
      unwrap("zhipuPlan/refreshCredential", await planNamespace(ctx).refreshCredential());
    },
    loadQuota: async () => {
      const result = await planNamespace(ctx).quota();
      return result.ok ? result.value : void 0;
    },
    loadBoosterPack: async () => {
      const result = await planNamespace(ctx).boosterPack();
      return result.ok ? result.value : null;
    },
    loadMcpQuota: async () => {
      const result = await planNamespace(ctx).mcpQuota();
      return result.ok ? result.value : null;
    },
    loadUsage: async (range, signal) => {
      const result = await planNamespace(ctx).usage(
        range,
        Intl.DateTimeFormat().resolvedOptions().timeZone,
        signal
      );
      return result.ok ? result.value : void 0;
    },
    loadResetStatus: async () => {
      const result = await planNamespace(ctx).resetStatus();
      return result.ok ? result.value : void 0;
    },
    useReset: async (kind, idempotencyKey) => {
      unwrap("zhipuPlan/useReset", await planNamespace(ctx).useReset(kind, idempotencyKey));
    },
    requestResetOpportunity: async (idempotencyKey) => {
      return unwrap("zhipuPlan/requestResetOpportunity", await planNamespace(ctx).requestResetOpportunity(idempotencyKey));
    },
    markResetHistoryRead: async () => {
      unwrap("zhipuPlan/markResetHistoryRead", await planNamespace(ctx).markResetHistoryRead());
    },
    // Dates and numbers follow the language the shell is showing, which is the
    // same one the dictionaries were picked for. The locale service publishes
    // an immutable snapshot whose `active` member is the current locale id.
    currentLocale: () => ctx.locale.getLocale().active
  };
  const sharedStore = new PlanQuotaStore({
    ...planOperations,
    onResetFailed: (detail) => t("resetFailed", { detail })
  });
  ctx.effect(() => () => sharedStore.dispose(), "dsh-zhipu-plan: shared quota store");
  const injected = () => ({
    plan: planOperations,
    store: sharedStore,
    backend: backendOperations
  });
  ctx.slots.inject("settings.section", () => ctx.slots.register({
    name: "settings.section",
    id: "zhipu-plan",
    order: 20,
    label: () => t("nav"),
    locale: NS,
    inject: injected
  }, function ZhipuPlanSection(props) {
    const t2 = props.t;
    return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      SettingsTabs,
      {
        t: t2,
        tabs: TABS,
        render: (id, selectTab) => id === "web" ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          BackendSettings,
          {
            ...props.backend,
            store: props.store,
            onOpenAccount: () => {
              selectTab("account");
            },
            t: props.t
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(PlanPanel, { ...props.plan, store: props.store, t: props.t })
      }
    );
  }));
  ctx.inject(["slots", "modelDirectories"], (scope) => {
    const models = scope.modelDirectories;
    scope.slots.inject("conversation.input.right", () => scope.slots.register({
      name: "conversation.input.right",
      id: "zhipu-plan-quota",
      order: 95,
      locale: NS,
      inject: (sessionId) => {
        let directory;
        try {
          directory = typeof sessionId === "string" && sessionId.length > 0 ? models?.directoryFor(sessionId)?.store : void 0;
        } catch {
          directory = void 0;
        }
        return {
          store: sharedStore,
          directory,
          currentLocale: planOperations.currentLocale,
          onOpenSettings: () => openZhipuPlanSettings(scope)
        };
      }
    }, ComposerQuotaChip));
  });
}

return module.exports; }, meta: () => ({ stylesheets: { 'src/client/styles.ts': { text: () => "\n\n.dzp-page {\n  --dzp-ease: cubic-bezier(0.2, 0.9, 0.2, 1);\n  --dzp-ease-out: cubic-bezier(0.16, 1, 0.3, 1);\n  --dzp-fast: 130ms;\n  --dzp-base: 220ms;\n  --dzp-settle: 520ms;\n}\n\n/* The settings column scrolls with no top padding of its own, so the page keeps\n   the air the shell's ambient field needs. Without it the field's rounded\n   corners are cut by the scroll container, and the bar reads as clipped. */\n.dzp-panel { display: block; min-width: 0; padding: 16px 0 6px; }\n\n/* ---- the two views: the ambient field and the bar ----------------------- */\n\n/* The capability switches and the account are separate subjects, so they are\n   chosen rather than stacked: one view is on screen at a time and the bar says\n   which. What makes the surface read as glass is the field behind it — a wide,\n   soft tint the cards' own backdrops refract. The field carries light only,\n   never a surface, so nothing translucent is stacked on something translucent. */\n.dzp-page, .dzp-shell {\n  --dzp-glass: rgba(255, 255, 255, 0.58);\n  --dzp-glass-strong: rgba(255, 255, 255, 0.8);\n  --dzp-glass-edge: rgba(255, 255, 255, 0.72);\n  --dzp-glass-hair: rgba(0, 0, 0, 0.07);\n  --dzp-glass-sheen: linear-gradient(168deg, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0) 46%);\n  --dzp-glass-blur: blur(26px) saturate(180%);\n  --dzp-glass-shadow:\n    0 1px 1px rgba(0, 0, 0, 0.03),\n    0 10px 28px -10px rgba(0, 0, 0, 0.14),\n    0 28px 56px -28px rgba(0, 0, 0, 0.2);\n}\nbody[data-ds-dark-theme] .dzp-page, body[data-ds-dark-theme] .dzp-shell {\n    --dzp-glass: rgba(28, 28, 30, 0.52);\n    --dzp-glass-strong: rgba(58, 58, 60, 0.72);\n    --dzp-glass-edge: rgba(255, 255, 255, 0.12);\n    --dzp-glass-hair: rgba(255, 255, 255, 0.1);\n    --dzp-glass-sheen: linear-gradient(168deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0) 46%);\n  --dzp-glass-shadow:\n    0 1px 1px rgba(0, 0, 0, 0.24),\n    0 12px 32px -12px rgba(0, 0, 0, 0.5),\n    0 32px 64px -32px rgba(0, 0, 0, 0.6);\n}\n.dzp-shell {\n  position: relative;\n  isolation: isolate;\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-width: 0;\n}\n.dzp-shell::before {\n  content: '';\n  position: absolute;\n  inset: -12px -14px -14px;\n  z-index: -1;\n  border-radius: 26px;\n  background:\n    radial-gradient(70% 50% at 14% 4%, rgba(10, 132, 255, 0.26), rgba(10, 132, 255, 0) 66%),\n    radial-gradient(58% 42% at 98% 2%, rgba(191, 90, 242, 0.24), rgba(191, 90, 242, 0) 68%),\n    radial-gradient(86% 58% at 56% 112%, rgba(100, 210, 255, 0.22), rgba(100, 210, 255, 0) 70%);\n  pointer-events: none;\n}\nbody[data-ds-dark-theme] .dzp-shell::before {\n  background:\n    radial-gradient(70% 50% at 14% 4%, rgba(10, 132, 255, 0.3), rgba(10, 132, 255, 0) 66%),\n    radial-gradient(58% 42% at 98% 2%, rgba(191, 90, 242, 0.28), rgba(191, 90, 242, 0) 68%),\n    radial-gradient(86% 58% at 56% 112%, rgba(100, 210, 255, 0.2), rgba(100, 210, 255, 0) 70%);\n}\n\n/* The bar: one glass track, one pill painted behind the labels. The pill is a\n   single element that travels, so a selection reads as one object moving\n   rather than as two backgrounds cross-fading. */\n.dzp-tabs {\n  position: relative;\n  display: grid;\n  grid-auto-flow: column;\n  grid-auto-columns: 1fr;\n  padding: 3px;\n  border-radius: 13px;\n  background: rgba(120, 120, 128, 0.16);\n  box-shadow:\n    inset 0 0 0 0.5px var(--dzp-glass-hair),\n    inset 0 1px 2px rgba(0, 0, 0, 0.05);\n  -webkit-backdrop-filter: blur(14px) saturate(160%);\n  backdrop-filter: blur(14px) saturate(160%);\n}\n.dzp-tabsThumb {\n  position: absolute;\n  top: 3px;\n  bottom: 3px;\n  left: 3px;\n  width: calc((100% - 6px) / var(--dzp-tab-count, 2));\n  border-radius: 10px;\n  background-color: var(--dzp-glass-strong);\n  background-image: var(--dzp-glass-sheen);\n  -webkit-backdrop-filter: blur(20px) saturate(180%);\n  backdrop-filter: blur(20px) saturate(180%);\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge),\n    0 1px 2px rgba(0, 0, 0, 0.08),\n    0 4px 12px -4px rgba(0, 0, 0, 0.16);\n  transform: translateX(calc(var(--dzp-tab-index, 0) * 100%));\n  transition: transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1);\n  pointer-events: none;\n}\n.dzp-tab {\n  position: relative;\n  z-index: 1;\n  min-height: 30px;\n  padding: 5px 12px;\n  border: 0;\n  border-radius: 10px;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  font: inherit;\n  font-size: 13px;\n  line-height: 20px;\n  font-weight: 500;\n  letter-spacing: -0.005em;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n  transition:\n    color 220ms cubic-bezier(0.2, 0.8, 0.2, 1),\n    transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);\n}\n.dzp-tab:hover { color: var(--dsw-alias-label-primary); }\n/* The press is answered on the way down, not on the way up. */\n.dzp-tab:active { transform: scale(0.97); transition: transform 0s; }\n.dzp-tab[aria-selected='true'] {\n  color: var(--dsw-alias-label-primary);\n  font-weight: 600;\n}\n.dzp-tab:focus-visible {\n  outline: 3px solid rgba(10, 132, 255, 0.4);\n  outline-offset: 2px;\n}\n/* The view settles in from the value already on screen: a short lift, never a\n   fade from black, so a switch reads as content arriving rather than loading. */\n.dzp-tabPanel {\n  min-width: 0;\n  animation: dzp-tab-in 340ms cubic-bezier(0.2, 0.8, 0.2, 1) both;\n}\n.dzp-tabPanel[hidden] { display: none; }\n@keyframes dzp-tab-in {\n  from { opacity: 0; transform: translateY(8px) scale(0.994); }\n  to { opacity: 1; transform: translateY(0) scale(1); }\n}\n\n.dzp-page, .dzp-dialogBody, .dzp-dialogSection, .dzp-signInCard,\n.dzp-pickers, .dzp-facts, .dzp-usageSection, .dzp-usageBlock, .dzp-authorize,\n.dzp-hero, .dzp-heroFacts, .dzp-quotaSection { display: flex; flex-direction: column; }\n.dzp-page { gap: 22px; min-width: 0; }\n.dzp-dialogBody { gap: 20px; }\n.dzp-dialogSection { gap: 10px; }\n/* The window's groups are one surface with a hairline between them, not a stack\n   of cards: the material groups the figures, and the rule only marks where one\n   group ends and the next begins. */\n.dzp-usageSection { gap: 0; }\n.dzp-usageSection > * { padding-top: 16px; }\n.dzp-usageSection > *:first-child { padding-top: 0; }\n.dzp-usageSection > * + * { border-top: 0.5px solid var(--dsw-alias-border-l1); }\n.dzp-usageBlock { gap: 8px; }\n.dzp-facts { gap: 0; margin: 0; padding: 0; }\n.dzp-heroFacts { gap: 0; margin: 0; }\n\n/* ---- feedback ---------------------------------------------------------- */\n\n.dzp-status, .dzp-note, .dzp-warning, .dzp-error, .dzp-notice {\n  margin: 0;\n  font-size: 13px;\n  line-height: 20px;\n  letter-spacing: 0.005em;\n  color: var(--dsw-alias-label-tertiary);\n}\n.dzp-note { font-size: 12px; line-height: 18px; }\n.dzp-warning { color: var(--dsw-alias-state-warn-label); }\n.dzp-error { color: var(--dsw-alias-state-error-secondary); }\n/* The one line that reports something the user caused; it arrives, then stays. */\n.dzp-notice {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--dsw-alias-state-success-primary);\n  font-weight: 500;\n  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;\n}\n/* A waiting state says so with motion, so an unchanged screen is not read as a\n   hung one. */\n.dzp-spinner {\n  display: inline-block;\n  width: 12px;\n  height: 12px;\n  border-radius: 50%;\n  border: 1.5px solid var(--dsw-alias-interactive-bg-hover-solid);\n  border-top-color: var(--dsw-alias-label-tertiary);\n  animation: dzp-spin 720ms linear infinite;\n}\n\n/* A surface that has been asked for but has not answered yet is stood in for by\n   a block of its own shape. The sweep runs on the compositor: it says \"still\n   coming\" without moving the layout around it. */\n.dzp-skeleton {\n  display: block;\n  width: 96px;\n  height: 12px;\n  border-radius: 4px;\n  background: var(--dsw-alias-interactive-bg-hover-solid);\n  opacity: 0.5;\n  animation: dzp-breathe 1.6s var(--dzp-ease) infinite;\n}\n.dzp-skeleton[data-wide='true'] { width: 132px; }\n.dzp-skeleton[data-figure='true'] { width: 64px; height: 20px; border-radius: 6px; }\n.dzp-skeletonRow { display: flex; align-items: center; gap: 14px; padding: 3px 0; }\n.dzp-skeletonRow .dzp-skeleton:first-child { width: 88px; height: 10px; }\n/* Inside a table cell the block fills the column it is standing in for. */\n.dzp-skeleton[data-cell='true'] { width: 100%; max-width: 160px; }\ntable td .dzp-skeleton { margin-left: auto; }\ntable td:first-child .dzp-skeleton { margin-left: 0; }\n\n/* \"Nothing here\" is a fact about the window, said once, in the middle of the\n   surface the data would have filled. */\n.dzp-emptyState {\n  margin: 0;\n  padding: 28px 0;\n  text-align: center;\n  font-size: 13px;\n  line-height: 20px;\n  letter-spacing: 0.005em;\n  color: var(--dsw-alias-label-tertiary);\n  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;\n}\n\n/* ---- the account block ------------------------------------------------- */\n\n/* One raised surface for everything about the account. The material is what\n   groups it; no rule is needed around the rows inside. */\n.dzp-hero {\n  gap: 16px;\n  padding: 18px 20px 20px;\n  border-radius: 18px;\n  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));\n  background-image: var(--dzp-glass-sheen, none);\n  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),\n    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));\n  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;\n}\n.dzp-heroRow {\n  display: flex;\n  align-items: baseline;\n  gap: 14px;\n  min-width: 0;\n  padding: 3px 0;\n}\n.dzp-heroLabel {\n  flex: 0 0 88px;\n  font-size: 12px;\n  line-height: 18px;\n  letter-spacing: 0.01em;\n  color: var(--dsw-alias-label-tertiary);\n}\n.dzp-heroValue {\n  margin: 0;\n  min-width: 0;\n  font-size: 14px;\n  line-height: 20px;\n  font-weight: 500;\n  letter-spacing: -0.005em;\n  color: var(--dsw-alias-label-primary);\n  overflow-wrap: anywhere;\n}\n/* An expired credential is the one account fact worth flagging in colour. */\n.dzp-heroValueStale { color: var(--dsw-alias-state-warn-label); }\n.dzp-heroFooter {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 0;\n}\n.dzp-heroMeta {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.02em;\n  color: var(--dsw-alias-label-tertiary);\n}\n.dzp-heroMetaItem { display: inline-flex; align-items: center; gap: 6px; }\n.dzp-heroMetaItem + .dzp-heroMetaItem::before {\n  content: '';\n  width: 3px;\n  height: 3px;\n  border-radius: 50%;\n  background: currentColor;\n  opacity: 0.5;\n}\n.dzp-heroActions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin-left: auto;\n  flex: 0 0 auto;\n}\n\n/* ---- the section head -------------------------------------------------- */\n\n.dzp-section { display: flex; flex-direction: column; gap: 12px; min-width: 0; }\n.dzp-sectionHead {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n.dzp-sectionTitle {\n  margin: 0;\n  font-size: 15px;\n  line-height: 22px;\n  font-weight: 600;\n  letter-spacing: -0.01em;\n  color: var(--dsw-alias-label-primary);\n}\n/* A title and the pill that belongs to it read as one group at the head. */\n.dzp-sectionTitleGroup {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n  flex-wrap: wrap;\n}\n.dzp-sectionMeta {\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.02em;\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n}\n/* One glyph-sized action, sized for the pointer rather than for the text. */\n.dzp-cardAction { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; flex: 0 0 auto; }\n\n/* On a narrow surface the head stacks: the title keeps its own line and the\n   timestamp and refresh control sit under it, right-aligned. */\n@media (max-width: 560px) {\n  .dzp-sectionHead { row-gap: 6px; }\n  .dzp-sectionTitleGroup { flex: 1 0 100%; }\n}\n\n/* ---- the quota cards --------------------------------------------------- */\n\n.dzp-quotaSection { gap: 12px; }\n.dzp-quotaCards {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(172px, 1fr));\n  gap: 10px;\n  min-width: 0;\n}\n.dzp-quotaCard {\n  position: relative;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 14px;\n  border-radius: 16px;\n  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));\n  background-image: var(--dzp-glass-sheen, none);\n  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),\n    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));\n  transition:\n    background-color var(--dzp-fast) var(--dzp-ease),\n    box-shadow var(--dzp-fast) var(--dzp-ease),\n    transform var(--dzp-fast) var(--dzp-ease-out);\n  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;\n  animation-delay: var(--dzp-stagger, 0ms);\n}\n.dzp-quotaCard:hover {\n  background-color: var(--dzp-glass-strong, rgba(255, 255, 255, 0.8));\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),\n    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));\n}\n.dzp-quotaCard:active { transform: scale(0.996); }\n.dzp-quotaCardHead {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 18px;\n  min-width: 0;\n}\n.dzp-quotaCardLabel {\n  font-size: 12px;\n  line-height: 18px;\n  letter-spacing: 0.01em;\n  color: var(--dsw-alias-label-secondary);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.dzp-quotaCardFigures {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  min-width: 0;\n}\n/* The figure is the focal point: large, tight, and on the tabular grid so it\n   cannot jitter as the number changes. */\n.dzp-quotaCardValue {\n  font-size: 26px;\n  line-height: 30px;\n  font-weight: 600;\n  letter-spacing: -0.02em;\n  color: var(--dsw-alias-label-primary);\n  font-variant-numeric: tabular-nums;\n}\n.dzp-quotaCardReset {\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.01em;\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n/* The bar is painted once at full width and scaled to the remaining share, so a\n   new snapshot animates on the compositor instead of re-laying out, and the\n   change reads as the value moving rather than as a redraw. A bucket below a\n   tenth keeps a sliver of colour, so \"nearly spent\" still reads as a bar rather\n   than as an empty track. */\n.dzp-quotaBar {\n  height: 5px;\n  border-radius: 999px;\n  overflow: hidden;\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n.dzp-quotaBarFill {\n  width: 100%;\n  height: 100%;\n  min-width: 4px;\n  border-radius: inherit;\n  transform-origin: 0 50%;\n  transform: scaleX(var(--dzp-fill, 0));\n  transition: transform var(--dzp-settle) var(--dzp-ease), background-color var(--dzp-base) linear;\n  will-change: transform;\n}\n\n/* ---- the reset affordances --------------------------------------------- */\n\n/* The one control here that spends something, so it reads as a control: a pill,\n   a fill, and a press that lands on the pointer. */\n.dzp-resetEntry, .dzp-resetBadge {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  height: 22px;\n  padding: 0 9px;\n  border: 0;\n  border-radius: 999px;\n  background: var(--dsw-alias-state-success-tertiary);\n  color: var(--dsw-alias-state-success-primary);\n  font: inherit;\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.01em;\n  font-weight: 500;\n  cursor: pointer;\n  white-space: nowrap;\n  transition:\n    background var(--dzp-fast) var(--dzp-ease),\n    transform var(--dzp-fast) var(--dzp-ease-out);\n}\n.dzp-resetEntry:hover, .dzp-resetBadge:hover { background: var(--dsw-alias-interactive-bg-hover-accent); }\n.dzp-resetEntry:active, .dzp-resetBadge:active { transform: scale(0.94); }\n.dzp-resetBadge { height: 24px; padding: 0 10px; font-size: 12px; }\n.dzp-resetBadgeCountdown {\n  margin-left: 2px;\n  font-variant-numeric: tabular-nums;\n  opacity: 0.75;\n}\n/* A reset in flight is reported with the spinner rather than a bare word. */\n.dzp-resetPending {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.01em;\n  color: var(--dsw-alias-label-tertiary);\n}\n.dzp-resetDone {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.01em;\n  color: var(--dsw-alias-state-success-primary);\n  animation: dzp-pop var(--dzp-base) var(--dzp-ease-out) both;\n}\n\n/* ---- the reset dialog -------------------------------------------------- */\n\n.dzp-dialogSectionTitle {\n  margin: 0;\n  font-size: 11px;\n  line-height: 16px;\n  font-weight: 600;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  color: var(--dsw-alias-label-tertiary);\n}\n/* Rows are separated by a hairline between neighbours rather than by a box\n   each, which is what makes a list read as one surface. */\n.dzp-dialogUsageRow {\n  display: grid;\n  grid-template-columns: minmax(96px, 1fr) 64px minmax(96px, auto);\n  align-items: center;\n  gap: 6px 12px;\n  min-height: 46px;\n  padding: 10px 2px;\n}\n.dzp-dialogUsageRow + .dzp-dialogUsageRow { border-top: 0.5px solid var(--dsw-alias-border-l1); }\n.dzp-dialogUsageRow .dzp-quotaBar { grid-column: 1 / -1; }\n.dzp-dialogUsageLabel {\n  font-size: 13px;\n  line-height: 18px;\n  letter-spacing: 0.005em;\n  color: var(--dsw-alias-label-primary);\n}\n.dzp-dialogUsageValue {\n  font-size: 14px;\n  line-height: 18px;\n  font-weight: 500;\n  text-align: right;\n  color: var(--dsw-alias-label-primary);\n  font-variant-numeric: tabular-nums;\n}\n.dzp-dialogUsageMeta {\n  font-size: 11px;\n  line-height: 16px;\n  text-align: right;\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n}\n.dzp-dialogResetRow {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 12px 2px;\n}\n.dzp-dialogResetRow + .dzp-dialogResetRow { border-top: 0.5px solid var(--dsw-alias-border-l1); }\n.dzp-dialogResetInfo { display: flex; flex-direction: column; gap: 3px; min-width: 0; }\n.dzp-dialogResetLabel {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 13px;\n  line-height: 18px;\n  font-weight: 500;\n  letter-spacing: -0.005em;\n  color: var(--dsw-alias-label-primary);\n}\n.dzp-dialogResetMeta {\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.01em;\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n}\n.dzp-countPill {\n  display: inline-flex;\n  align-items: center;\n  height: 18px;\n  padding: 0 7px;\n  border-radius: 999px;\n  background: var(--dsw-alias-state-success-tertiary);\n  color: var(--dsw-alias-state-success-primary);\n  font-size: 11px;\n  font-weight: 500;\n}\n\n/* ---- the runtime capability switches ---------------------------------- */\n\n/* One translucent material for the whole card: what groups the rows is the\n   surface itself, so nothing inside carries a background of its own. The\n   hairline, the top-edge light, and the layered shadow are what make the\n   material read as raised rather than drawn. */\n.dzp-backendCard {\n  --dzp-be-bg: rgba(255, 255, 255, 0.62);\n  --dzp-be-edge: rgba(0, 0, 0, 0.06);\n  --dzp-be-topline: rgba(255, 255, 255, 0.5);\n  --dzp-be-label: rgba(0, 0, 0, 0.9);\n  --dzp-be-secondary: rgba(0, 0, 0, 0.6);\n  --dzp-be-tertiary: rgba(0, 0, 0, 0.38);\n  --dzp-be-hair: rgba(0, 0, 0, 0.08);\n  --dzp-be-press: rgba(120, 120, 128, 0.12);\n  --dzp-be-skeleton: rgba(120, 120, 128, 0.22);\n  --dzp-be-track: rgba(120, 120, 128, 0.32);\n  --dzp-be-on: #34C759;\n  --dzp-be-warn: #B25F00;\n  --dzp-be-error: #FF453A;\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  padding: 16px;\n  border: 1px solid var(--dzp-glass-hair, var(--dzp-be-edge));\n  border-radius: 18px;\n  background-color: var(--dzp-glass, var(--dzp-be-bg));\n  background-image: var(--dzp-glass-sheen, none);\n  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(20px) saturate(180%));\n  backdrop-filter: var(--dzp-glass-blur, blur(20px) saturate(180%));\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge, var(--dzp-be-topline)),\n    var(--dzp-glass-shadow, 0 8px 24px rgba(0, 0, 0, 0.08));\n  animation: dzp-be-in 320ms cubic-bezier(0.2, 0.8, 0.2, 1) both;\n}\nbody[data-ds-dark-theme] .dzp-backendCard {\n    --dzp-be-bg: rgba(28, 28, 30, 0.62);\n    --dzp-be-edge: rgba(255, 255, 255, 0.08);\n    --dzp-be-topline: rgba(255, 255, 255, 0.08);\n    --dzp-be-label: rgba(255, 255, 255, 0.92);\n    --dzp-be-secondary: rgba(255, 255, 255, 0.6);\n    --dzp-be-tertiary: rgba(255, 255, 255, 0.38);\n    --dzp-be-hair: rgba(255, 255, 255, 0.14);\n    --dzp-be-skeleton: rgba(120, 120, 128, 0.32);\n    --dzp-be-on: #30D158;\n  --dzp-be-warn: #FF9F0A;\n  box-shadow: inset 0 1px 0 var(--dzp-be-topline), 0 8px 24px rgba(0, 0, 0, 0.32);\n}\n\n.dzp-backendHead { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 2px 2px 13px; }\n.dzp-backendSubtitle {\n  margin: 0;\n  font-size: 12.5px;\n  line-height: 17px;\n  letter-spacing: -0.005em;\n  color: var(--dzp-be-secondary);\n}\n/* The tools run on the plan credential; without it the switches still flip\n   but nothing answers. */\n.dzp-backendWarn {\n  margin: 3px 0 0;\n  font-size: 12.5px;\n  line-height: 17px;\n  color: var(--dzp-be-warn);\n}\n.dzp-backendWarnRow {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  margin-top: 6px;\n  padding: 8px 10px;\n  border-radius: 9px;\n  background: rgba(255, 149, 0, 0.12);\n  border: 1px solid rgba(255, 149, 0, 0.25);\n}\n.dzp-backendWarnAction {\n  flex: none;\n  padding: 4px 10px;\n  border-radius: 999px;\n  border: 1px solid currentColor;\n  background: transparent;\n  color: var(--dzp-be-warn);\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 16px;\n  cursor: pointer;\n}\n.dzp-backendWarnAction:hover { background: rgba(255, 149, 0, 0.16); }\n\n.dzp-backendList { display: flex; flex-direction: column; min-width: 0; }\n.dzp-backendRowSlot { position: relative; display: flex; flex-direction: column; min-width: 0; }\n/* A hairline between neighbours that starts beside the text, not at the\n   card's edge; the icon column reads as part of the row above it. */\n.dzp-backendRowSlot + .dzp-backendRowSlot::after {\n  content: '';\n  position: absolute;\n  top: 0;\n  left: 40px;\n  right: 0;\n  height: 1px;\n  background: var(--dzp-be-hair);\n}\n\n/* The row is the switch: one button across the whole width, keyboard\n   toggleable, with the track as its rightmost element. */\n.dzp-backendRow {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  min-height: 48px;\n  padding: 8px 2px;\n  border: 0;\n  border-radius: 10px;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n  transition: background-color 220ms cubic-bezier(0.2, 0.8, 0.2, 1);\n}\n/* Press feedback lands on pointer-down and fades out on release: the\n   transition belongs to the resting state only. */\n.dzp-backendRow:active { background-color: var(--dzp-be-press); transition: none; }\n.dzp-backendRow:disabled { opacity: 0.45; cursor: not-allowed; }\n.dzp-backendRow:focus-visible {\n  outline: 3px solid rgba(10, 132, 255, 0.4);\n  outline-offset: 2px;\n}\n/* Stays ours: containment against host skins (for example dsh-liquid-glass,\n   which restyles every [role='switch'] as a switch track — a solid accent\n   fill, a capsule radius, and its own inset light). The row carries the switch\n   role for its semantics, but the track is the span at its end; the row itself\n   is a hit area on the card's surface, so it must not borrow that material.\n   The declaration is important on purpose: the skin's own\n   [role='switch'][aria-checked='true'] outranks a single class, and only the\n   important bit keeps the row transparent whatever the injection order. */\n.dzp-backendRow[role='switch'],\n.dzp-backendRow[role='switch']:hover,\n.dzp-backendRow[role='switch'][aria-checked='true'],\n.dzp-backendRow[role='switch'][aria-checked='false'] {\n  background-color: transparent !important;\n  background-image: none !important;\n  box-shadow: none !important;\n  border-radius: 10px !important;\n}\n/* The press tint is the one background the row owns; it still lands, and it\n   still lands on pointer-down. */\n.dzp-backendRow[role='switch']:active {\n  background-color: var(--dzp-be-press) !important;\n  transition: none;\n}\n\n/* Icon tile: a solid system tint with a white stroke glyph. */\n.dzp-backendIcon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: 0 0 auto;\n  width: 28px;\n  height: 28px;\n  border-radius: 7px;\n  background: var(--dzp-be-tint, #0A84FF);\n  color: #fff;\n}\n.dzp-backendIconGlyph { display: block; width: 16px; height: 16px; }\n\n.dzp-backendText { display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; min-width: 0; }\n.dzp-backendRowTitle {\n  font-size: 14px;\n  line-height: 18px;\n  font-weight: 600;\n  letter-spacing: -0.01em;\n  color: var(--dzp-be-label);\n}\n.dzp-backendRowDesc {\n  font-size: 12.5px;\n  line-height: 1.35;\n  color: var(--dzp-be-secondary);\n}\n\n/* A write in flight: a 14px conic sweep beside the track, while the track\n   holds the optimistically flipped value. */\n.dzp-backendSpinner {\n  flex: 0 0 auto;\n  width: 14px;\n  height: 14px;\n  border-radius: 50%;\n  background: conic-gradient(from 0deg, rgba(120, 120, 128, 0), var(--dzp-be-secondary));\n  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));\n  mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));\n  animation: dzp-spin 800ms linear infinite;\n}\n\n/* The switch: a 51x31 track and a 27px knob that settles without\n   overshooting. */\n.dzp-backendSwitchTrack {\n  position: relative;\n  flex: 0 0 auto;\n  width: 51px;\n  height: 31px;\n  border-radius: 999px;\n  background: var(--dzp-be-track);\n  transition:\n    width 120ms cubic-bezier(0.2, 0.8, 0.2, 1),\n    background-color 200ms ease-out;\n}\n.dzp-backendRow[aria-checked='true'] .dzp-backendSwitchTrack { background: var(--dzp-be-on); }\n.dzp-backendSwitchKnob {\n  position: absolute;\n  top: 2px;\n  left: 2px;\n  width: 27px;\n  height: 27px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);\n  transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);\n}\n.dzp-backendRow[aria-checked='true'] .dzp-backendSwitchKnob { transform: translateX(20px); }\n/* The iOS stretch: while the row is held the track widens and the knob grows\n   a touch; both answer within 120ms. */\n.dzp-backendRow:active .dzp-backendSwitchTrack { width: 55px; }\n.dzp-backendRow:active .dzp-backendSwitchKnob {\n  transform: scale(1.06);\n  transition: transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1);\n}\n.dzp-backendRow:active[aria-checked='true'] .dzp-backendSwitchKnob { transform: translateX(20px) scale(1.06); }\n\n/* A refused write is the row's own fact, said under the row it belongs to. */\n.dzp-backendRowError {\n  margin: 0;\n  padding: 0 2px 8px 40px;\n  font-size: 12px;\n  line-height: 16px;\n  color: var(--dzp-be-error);\n  animation: dzp-be-fade 160ms ease-out both;\n}\n.dzp-backendLoadError {\n  margin: 0;\n  padding: 0 2px 4px;\n  font-size: 12.5px;\n  line-height: 17px;\n  color: var(--dzp-be-error);\n  animation: dzp-be-fade 160ms ease-out both;\n}\n\n.dzp-backendServerPanel {\n  margin-top: 12px;\n  padding-top: 10px;\n  border-top: 1px solid var(--dzp-be-hair);\n}\n.dzp-backendServerHeading {\n  margin: 0 0 6px;\n  padding: 0 2px;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 16px;\n  color: var(--dzp-be-secondary);\n}\n.dzp-backendServerList {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.dzp-backendServerRow {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  padding: 5px 4px;\n  font-size: 12.5px;\n  line-height: 17px;\n}\n.dzp-backendServerName {\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\n  font-size: 12px;\n  color: var(--dzp-be-primary);\n}\n.dzp-backendServerPill {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  margin-left: auto;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 11.5px;\n  line-height: 15px;\n  background: var(--dzp-be-hover);\n  color: var(--dzp-be-secondary);\n}\n.dzp-backendServerDot {\n  width: 6px;\n  height: 6px;\n  border-radius: 999px;\n  background: currentColor;\n}\n.dzp-backendServerPill[data-state='connected'] { color: var(--dzp-be-on); background: rgba(52, 199, 89, 0.14); }\n.dzp-backendServerPill[data-state='connecting'] { color: #0A84FF; background: rgba(10, 132, 255, 0.14); }\n.dzp-backendServerPill[data-state='failed'] { color: var(--dzp-be-error); background: rgba(255, 59, 48, 0.14); }\n.dzp-backendServerPill[data-state='awaiting-credential'],\n.dzp-backendServerPill[data-state='awaiting-oauth'] { color: var(--dzp-be-warn); background: rgba(255, 149, 0, 0.14); }\n.dzp-backendServerMsg {\n  width: 100%;\n  margin: 0;\n  font-size: 11.5px;\n  line-height: 15px;\n  color: var(--dzp-be-error);\n}\n\n.dzp-backendFootnote {\n  margin: 10px 0 0;\n  padding: 0 2px;\n  font-size: 12px;\n  line-height: 16px;\n  color: var(--dzp-be-tertiary);\n}\n.dzp-backendReadOnly {\n  margin: 4px 0 0;\n  padding: 0 2px;\n  font-size: 12px;\n  line-height: 16px;\n  color: var(--dzp-be-secondary);\n}\n\n/* The stand-in rows while the snapshot is still on its way. */\n.dzp-backendSkeletonRow {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-height: 48px;\n  padding: 8px 2px;\n}\n.dzp-backendSkeletonIcon {\n  flex: 0 0 auto;\n  width: 28px;\n  height: 28px;\n  border-radius: 7px;\n  background: var(--dzp-be-skeleton);\n  animation: dzp-breathe 1.6s ease-in-out infinite;\n}\n.dzp-backendSkeletonText { display: flex; flex-direction: column; gap: 5px; flex: 1 1 auto; min-width: 0; }\n.dzp-backendSkeletonBar {\n  display: block;\n  height: 12px;\n  width: 46%;\n  border-radius: 4px;\n  background: var(--dzp-be-skeleton);\n  animation: dzp-breathe 1.6s ease-in-out infinite;\n}\n.dzp-backendSkeletonBar + .dzp-backendSkeletonBar { width: 30%; }\n.dzp-backendSkeletonSwitch {\n  flex: 0 0 auto;\n  width: 51px;\n  height: 31px;\n  border-radius: 999px;\n  background: var(--dzp-be-skeleton);\n  animation: dzp-breathe 1.6s ease-in-out infinite;\n}\n\n/* The card arrives once: rising into place with the settling curve. */\n@keyframes dzp-be-in {\n  from { opacity: 0; transform: translateY(8px); }\n  to { opacity: 1; transform: translateY(0); }\n}\n@keyframes dzp-be-fade {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}\n\n/* ---- labelled facts and the usage tables ------------------------------- */\n\n.dzp-factRow {\n  display: flex;\n  align-items: baseline;\n  gap: 14px;\n  min-width: 0;\n  padding: 7px 0;\n}\n.dzp-factRow + .dzp-factRow { border-top: 0.5px solid var(--dsw-alias-border-l1); }\n.dzp-factLabel {\n  flex: 0 0 42%;\n  max-width: 220px;\n  font-size: 13px;\n  line-height: 18px;\n  letter-spacing: 0.005em;\n  color: var(--dsw-alias-label-tertiary);\n}\n.dzp-factValue {\n  margin: 0;\n  min-width: 0;\n  flex: 1 1 auto;\n  font-size: 13px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-primary);\n  font-variant-numeric: tabular-nums;\n  overflow-wrap: anywhere;\n}\n\n.dzp-usageTable { width: 100%; border-collapse: collapse; font-size: 13px; }\n.dzp-usageTable th, .dzp-usageTable td {\n  padding: 8px 10px;\n  text-align: left;\n  border-bottom: 0.5px solid var(--dsw-alias-border-l1);\n}\n.dzp-usageTable thead th {\n  padding-top: 4px;\n  padding-bottom: 6px;\n  border-bottom-color: var(--dsw-alias-border-l2);\n  font-size: 11px;\n  line-height: 16px;\n  font-weight: 600;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  color: var(--dsw-alias-label-tertiary);\n}\n.dzp-usageTable tbody tr { transition: background var(--dzp-fast) var(--dzp-ease); }\n.dzp-usageTable tbody tr:hover { background: var(--dsw-alias-interactive-bg-hover); }\n.dzp-usageTable tbody tr:last-child td { border-bottom: 0; }\n.dzp-usageTable td { color: var(--dsw-alias-label-primary); }\n.dzp-usageTable td:not(:first-child), .dzp-usageTable th:not(:first-child) {\n  text-align: right;\n  font-variant-numeric: tabular-nums;\n}\n/* Inside the card the table shares the card's content column: its first and last\n   cells are flush with the text above it, so the figures read as the card's own\n   rows rather than as a table dropped into it. */\n.dzp-usageTable th:first-child, .dzp-usageTable td:first-child { padding-left: 0; }\n.dzp-usageTable th:last-child, .dzp-usageTable td:last-child { padding-right: 0; }\n/* The models table's total is a line under its rows, not a row among them. */\n.dzp-usageTotal {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 12px;\n  margin: 0;\n  font-size: 12px;\n  line-height: 18px;\n  letter-spacing: 0.005em;\n  color: var(--dsw-alias-label-primary);\n  font-variant-numeric: tabular-nums;\n}\n.dzp-usageTotal > span:first-child { color: var(--dsw-alias-label-tertiary); }\n\n/* ---- the activity figures ---------------------------------------------- */\n\n/* The activity numbers are a grid of labelled figures rather than a list of\n   label/value rows: each is a number first, so each gets its own column and its\n   own size, and the eye compares them down the column. */\n.dzp-stats {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(118px, 1fr));\n  gap: 14px 12px;\n  margin: 0;\n}\n.dzp-stat { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n.dzp-stat[data-wide='true'] { grid-column: 1 / -1; }\n.dzp-statLabel {\n  font-size: 11px;\n  line-height: 16px;\n  letter-spacing: 0.02em;\n  color: var(--dsw-alias-label-tertiary);\n  overflow-wrap: anywhere;\n}\n.dzp-statValue {\n  margin: 0;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 2px 6px;\n  min-width: 0;\n  font-size: 17px;\n  line-height: 22px;\n  font-weight: 600;\n  letter-spacing: -0.01em;\n  color: var(--dsw-alias-label-primary);\n  font-variant-numeric: tabular-nums;\n  overflow-wrap: anywhere;\n}\n.dzp-stat:not([data-wide='true']) .dzp-statValue > span:first-child {\n  flex: 0 0 auto;\n  white-space: nowrap;\n}\n/* A figure whose text is a sentence rather than a number keeps the row's\n   baseline without pretending to be a figure. */\n.dzp-stat[data-wide='true'] .dzp-statValue {\n  font-size: 13px;\n  line-height: 18px;\n  font-weight: 500;\n  letter-spacing: 0.005em;\n}\n.dzp-statMeta {\n  font-size: 11px;\n  line-height: 16px;\n  font-weight: 400;\n  letter-spacing: 0.01em;\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n\n/* ---- the range control ------------------------------------------------- */\n\n/* The same segmented control the page's own bar uses: one glass track, and one\n   pill painted behind the labels that travels rather than cross-fading, so a\n   change of window reads as one object moving rather than as three buttons\n   blinking in turn. */\n.dzp-rangeTabs {\n  position: relative;\n  display: inline-grid;\n  grid-auto-flow: column;\n  grid-auto-columns: 1fr;\n  padding: 3px;\n  border-radius: 11px;\n  background: rgba(120, 120, 128, 0.16);\n  box-shadow:\n    inset 0 0 0 0.5px var(--dzp-glass-hair),\n    inset 0 1px 2px rgba(0, 0, 0, 0.05);\n  -webkit-backdrop-filter: blur(14px) saturate(160%);\n  backdrop-filter: blur(14px) saturate(160%);\n}\n.dzp-rangeThumb {\n  position: absolute;\n  top: 3px;\n  bottom: 3px;\n  left: 3px;\n  width: calc((100% - 6px) / var(--dzp-range-count, 3));\n  border-radius: 8px;\n  background-color: var(--dzp-glass-strong);\n  background-image: var(--dzp-glass-sheen);\n  -webkit-backdrop-filter: blur(20px) saturate(180%);\n  backdrop-filter: blur(20px) saturate(180%);\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge),\n    0 1px 2px rgba(0, 0, 0, 0.08);\n  transform: translateX(calc(var(--dzp-range-index, 0) * 100%));\n  transition: transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1);\n  pointer-events: none;\n}\n.dzp-rangeTab {\n  position: relative;\n  z-index: 1;\n  border: 0;\n  padding: 4px 10px;\n  border-radius: 8px;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  font: inherit;\n  font-size: 12px;\n  line-height: 18px;\n  letter-spacing: 0.005em;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n  transition:\n    color 220ms cubic-bezier(0.2, 0.8, 0.2, 1),\n    transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1);\n}\n.dzp-rangeTab:hover { color: var(--dsw-alias-label-primary); }\n.dzp-rangeTab:active { transform: scale(0.96); transition: transform 0s; }\n.dzp-rangeTab[aria-selected='true'] {\n  color: var(--dsw-alias-label-primary);\n  font-weight: 600;\n}\n/* While the chosen window is still being read, its own tab carries the quiet\n   mark that says the strip is waiting. It rides inside the pill, so the\n   control's geometry never moves. */\n.dzp-rangeTab[data-loading='true']::after {\n  content: '';\n  position: absolute;\n  inset-inline: 8px;\n  bottom: 2px;\n  height: 2px;\n  border-radius: 1px;\n  background: var(--dsw-alias-label-tertiary);\n  animation: dzp-tabwait 900ms var(--dzp-ease) infinite;\n}\n\n/* ---- reading a window --------------------------------------------------- */\n\n/* The panel is the tabpanel: one window's answer, and the motion and copy that\n   say while that answer is on its way. */\n/* The window's figures are a surface of their own: the same material as the\n   cards above, so the lower half of the page is drawn, not left on the page. */\n.dzp-usagePanel {\n  position: relative;\n  min-width: 0;\n  padding: 16px 18px;\n  border-radius: 16px;\n  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));\n  background-image: var(--dzp-glass-sheen, none);\n  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),\n    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));\n  outline: none;\n}\n/* The panel is focusable so its rows can be scrolled from the keyboard; the ring\n   is drawn outside the material rather than over it. */\n.dzp-usagePanel:focus-visible {\n  outline: 3px solid rgba(10, 132, 255, 0.4);\n  outline-offset: 2px;\n}\n/* The chosen window's content travels in from the side the selection moved\n   towards, so a switch has a direction rather than only a destination. */\n.dzp-usageSwap { display: flex; flex-direction: column; gap: 10px; min-width: 0; }\n.dzp-usageSwap[data-direction='next'] { animation: dzp-swap-next var(--dzp-base) var(--dzp-ease-out) both; }\n.dzp-usageSwap[data-direction='prev'] { animation: dzp-swap-prev var(--dzp-base) var(--dzp-ease-out) both; }\n/* An unanswered read is reported at the top of its own surface, not in the\n   control: the tab is the control, this is the status. The sweep runs on one\n   composited layer and never moves the layout around it. */\n.dzp-usageProgress {\n  height: 2px;\n  overflow: hidden;\n  border-radius: 1px;\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n.dzp-usageProgress::before {\n  content: '';\n  display: block;\n  width: 36%;\n  height: 100%;\n  border-radius: inherit;\n  background: linear-gradient(90deg, transparent, var(--dsw-alias-label-primary-dimmed), transparent);\n  animation: dzp-sweep 1.05s var(--dzp-ease) infinite;\n}\n.dzp-usageStatus {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin: 0;\n  font-size: 12px;\n  line-height: 18px;\n  letter-spacing: 0.005em;\n  color: var(--dsw-alias-label-tertiary);\n}\n/* A failed read says so where its figures would have rendered, and offers the\n   one action that can change the outcome. */\n.dzp-usageFailure {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.dzp-usageRetry {\n  border: 0;\n  padding: 2px 8px;\n  border-radius: calc(var(--dsw-radius-sm) - 2px);\n  background: var(--dsw-alias-interactive-bg-hover);\n  color: var(--dsw-alias-label-secondary);\n  font: inherit;\n  font-size: 12px;\n  line-height: 18px;\n  letter-spacing: 0.005em;\n  cursor: pointer;\n  transition:\n    background var(--dzp-base) var(--dzp-ease),\n    color var(--dzp-base) var(--dzp-ease),\n    transform var(--dzp-fast) var(--dzp-ease-out);\n}\n.dzp-usageRetry:hover { color: var(--dsw-alias-label-primary); }\n.dzp-usageRetry:active { transform: scale(0.96); }\n/* The answered surface settles in once, in the same frame its figures replace\n   the loading placeholder. */\n.dzp-usageSection {\n  animation: dzp-resolve var(--dzp-base) var(--dzp-ease-out) backwards;\n}\n/* A heading and the span it covers share one baseline. */\n.dzp-usageSectionHead {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  min-width: 0;\n  flex-wrap: wrap;\n}\n\n/* ---- signing in -------------------------------------------------------- */\n\n.dzp-signInCard {\n  gap: 16px;\n  max-width: 440px;\n  min-width: 0;\n  padding: 20px;\n  border-radius: 18px;\n  background-color: var(--dzp-glass, rgba(255, 255, 255, 0.58));\n  background-image: var(--dzp-glass-sheen, none);\n  -webkit-backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  backdrop-filter: var(--dzp-glass-blur, blur(26px) saturate(180%));\n  box-shadow:\n    inset 0 0.5px 0 var(--dzp-glass-edge, rgba(255, 255, 255, 0.72)),\n    var(--dzp-glass-shadow, 0 8px 24px -10px rgba(0, 0, 0, 0.14));\n  animation: dzp-rise var(--dzp-base) var(--dzp-ease-out) both;\n}\n.dzp-pickers { gap: 10px; }\n.dzp-pickerRow {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  font-size: 13px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-secondary);\n}\n.dzp-picker {\n  flex: 0 1 220px;\n  min-width: 0;\n  height: 30px;\n  padding: 0 8px;\n  border: 0;\n  border-radius: var(--dsw-radius-sm);\n  background: var(--dsw-alias-interactive-bg-hover);\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  transition: background var(--dzp-fast) var(--dzp-ease), box-shadow var(--dzp-fast) var(--dzp-ease);\n}\n.dzp-picker:hover { background: var(--dsw-alias-interactive-bg-hover-solid); }\n.dzp-picker:focus-visible {\n  outline: none;\n  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-2), 0 0 0 4px var(--dsw-alias-label-primary-dimmed);\n}\n.dzp-signInActions { display: flex; align-items: center; gap: 8px; }\n.dzp-authorize { gap: 10px; align-items: flex-start; }\n.dzp-authorizeLink {\n  max-width: 100%;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 13px;\n  line-height: 18px;\n  color: var(--dsw-alias-link);\n}\n\n/* ---- focus ------------------------------------------------------------- */\n\n/* Pointer users never see a ring; keyboard users always do. */\n.dzp-rangeTab:focus-visible, .dzp-usageRetry:focus-visible,\n.dzp-resetEntry:focus-visible, .dzp-resetBadge:focus-visible {\n  outline: none;\n  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-2), 0 0 0 4px var(--dsw-alias-label-primary-dimmed);\n}\n\n/* ---- motion ------------------------------------------------------------ */\n\n@keyframes dzp-rise {\n  from { opacity: 0; transform: translateY(6px); }\n  to { opacity: 1; transform: translateY(0); }\n}\n@keyframes dzp-pop {\n  0% { opacity: 0; transform: scale(0.9); }\n  60% { opacity: 1; transform: scale(1.03); }\n  100% { opacity: 1; transform: scale(1); }\n}\n@keyframes dzp-spin {\n  to { transform: rotate(360deg); }\n}\n@keyframes dzp-breathe {\n  0%, 100% { opacity: 0.35; }\n  50% { opacity: 0.6; }\n}\n/* A read that has not answered yet: a sweep across the top line, the waiting\n   mark under the chosen tab, and the content that resolves into place. */\n@keyframes dzp-sweep {\n  from { transform: translateX(-100%); }\n  to { transform: translateX(280%); }\n}\n@keyframes dzp-tabwait {\n  0%, 100% { opacity: 0.2; transform: scaleX(0.4); }\n  50% { opacity: 0.75; transform: scaleX(1); }\n}\n@keyframes dzp-swap-next {\n  from { opacity: 0; transform: translateX(8px); }\n  to { opacity: 1; transform: translateX(0); }\n}\n@keyframes dzp-swap-prev {\n  from { opacity: 0; transform: translateX(-8px); }\n  to { opacity: 1; transform: translateX(0); }\n}\n@keyframes dzp-resolve {\n  from { opacity: 0; transform: translateY(4px); }\n  to { opacity: 1; transform: translateY(0); }\n}\n\n/* Reduced motion keeps every state change and drops the travel: the same\n   information, without the movement. */\n@media (prefers-reduced-motion: reduce) {\n  .dzp-page *, .dzp-page *::before, .dzp-page *::after {\n    animation-duration: 1ms !important;\n    animation-iteration-count: 1 !important;\n    transition-property: background, background-color, color, box-shadow, opacity !important;\n    transition-duration: 120ms !important;\n  }\n  .dzp-quotaBarFill { transition: none !important; }\n  .dzp-rangeThumb { transition: none !important; }\n  .dzp-quotaCard:active, .dzp-resetEntry:active, .dzp-resetBadge:active, .dzp-rangeTab:active,\n  .dzp-usageRetry:active {\n    transform: none !important;\n  }\n}\n\n/* Reduced transparency: the material goes solid rather than losing its\n   edges. */\n@media (prefers-reduced-transparency: reduce) {\n  .dzp-quotaCard, .dzp-hero, .dzp-signInCard, .dzp-usagePanel {\n    background: var(--dsw-alias-bg-layer-1);\n    -webkit-backdrop-filter: none;\n    backdrop-filter: none;\n  }\n  .dzp-shell::before { background: none; }\n  .dzp-tabs {\n    background: var(--dsw-alias-interactive-bg-hover-solid);\n    -webkit-backdrop-filter: none;\n    backdrop-filter: none;\n  }\n  .dzp-tabsThumb, .dzp-rangeThumb {\n    background: var(--dsw-alias-bg-layer-1);\n    -webkit-backdrop-filter: none;\n    backdrop-filter: none;\n  }\n  .dzp-rangeTabs {\n    background: var(--dsw-alias-interactive-bg-hover-solid);\n    -webkit-backdrop-filter: none;\n    backdrop-filter: none;\n  }\n}\n\n/* More contrast: define the edges the hairline was carrying. */\n@media (prefers-contrast: more) {\n  .dzp-quotaCard, .dzp-hero, .dzp-signInCard, .dzp-picker, .dzp-rangeTabs, .dzp-tabs, .dzp-usagePanel {\n    box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l3);\n  }\n  .dzp-rangeThumb { box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l3); }\n}\n\n\n/* The two-view shell's own preference answers: the bar stops travelling and\n   the view keeps only its fade. */\n@media (prefers-reduced-motion: reduce) {\n  .dzp-shell *, .dzp-shell *::before, .dzp-shell *::after {\n    animation-duration: 1ms !important;\n    animation-iteration-count: 1 !important;\n    transition-property: color, background-color, box-shadow, opacity !important;\n    transition-duration: 120ms !important;\n  }\n  .dzp-tabsThumb { transition: none !important; }\n  .dzp-tab:active { transform: none !important; }\n  .dzp-tabPanel { animation: dzp-be-fade 160ms linear both !important; }\n}\n\n/* ---- Composer input-bar quota chip and body-portaled detail popover ----- */\n.dzp-chipTrigger {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  height: 28px;\n  padding: 0 9px;\n  border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));\n  background: var(--dsw-alias-bg-layer-2, transparent);\n  color: var(--dsw-alias-label-secondary, inherit);\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 16px;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: background-color 130ms ease, border-color 130ms ease, color 130ms ease;\n}\n.dzp-chipTrigger:hover {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1));\n  color: var(--dsw-alias-label-primary, inherit);\n}\n.dzp-chipTrigger:focus-visible {\n  outline: 2px solid var(--dsw-alias-brand-primary, #0A84FF);\n  outline-offset: 1px;\n}\n.dzp-chipDot {\n  width: 6px;\n  height: 6px;\n  border-radius: 999px;\n  background: var(--dsw-alias-brand-primary, #0A84FF);\n  flex: none;\n}\n.dzp-chipTrigger[data-tone='warning'] {\n  color: var(--dsw-alias-state-warning-primary, #FF9500);\n  border-color: rgba(255, 149, 0, 0.35);\n}\n.dzp-chipTrigger[data-tone='warning'] .dzp-chipDot {\n  background: var(--dsw-alias-state-warning-primary, #FF9500);\n}\n.dzp-chipTrigger[data-tone='danger'] {\n  color: var(--dsw-alias-state-error-primary, #FF3B30);\n  border-color: rgba(255, 59, 48, 0.38);\n}\n.dzp-chipTrigger[data-tone='danger'] .dzp-chipDot {\n  background: var(--dsw-alias-state-error-primary, #FF3B30);\n}\n.dzp-chipLabel { font-variant-numeric: tabular-nums; }\n.dzp-chipResetTag {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 15px;\n  height: 15px;\n  padding: 0 4px;\n  border-radius: 999px;\n  background: rgba(52, 199, 89, 0.16);\n  color: var(--dsw-alias-state-success-primary, #34C759);\n  font-size: 10.5px;\n  font-weight: 600;\n}\n.dzp-popoverCard {\n  position: fixed;\n  z-index: 1200;\n  width: 312px;\n  max-width: calc(100vw - 24px);\n  padding: 12px 14px;\n  border-radius: 12px;\n  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));\n  background: var(--dsw-alias-bg-layer-2, #ffffff);\n  color: var(--dsw-alias-label-primary, #111827);\n  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.dzp-popoverHead {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n.dzp-popoverTitle { margin: 0; font-size: 13px; font-weight: 600; }\n.dzp-popoverMeta { font-size: 11.5px; color: var(--dsw-alias-label-tertiary, #6b7280); }\n.dzp-popoverBody { display: flex; flex-direction: column; gap: 8px; }\n.dzp-popoverRow { display: flex; flex-direction: column; gap: 4px; }\n.dzp-popoverRowHead { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }\n.dzp-popoverRowName { font-size: 12px; color: var(--dsw-alias-label-secondary, #4b5563); }\n.dzp-popoverRowValue { font-size: 12.5px; font-weight: 600; font-variant-numeric: tabular-nums; }\n.dzp-popoverBar {\n  height: 5px;\n  border-radius: 999px;\n  background: var(--dsw-alias-bg-layer-3, rgba(128, 128, 128, 0.16));\n  overflow: hidden;\n}\n.dzp-popoverBarFill {\n  height: 100%;\n  width: 100%;\n  border-radius: inherit;\n  transform-origin: left center;\n  transform: scaleX(var(--dzp-fill, 0));\n}\n.dzp-popoverSubMeta { font-size: 11px; color: var(--dsw-alias-label-tertiary, #6b7280); }\n.dzp-popoverResetList {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding-top: 6px;\n  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));\n}\n.dzp-popoverResetRow {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  font-size: 12px;\n}\n.dzp-popoverExpired {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  font-size: 12.5px;\n  color: var(--dsw-alias-state-error-primary, #FF3B30);\n}\n.dzp-popoverFooter {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding-top: 8px;\n  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));\n}\n.dzp-popoverLink {\n  border: none;\n  background: transparent;\n  padding: 2px 0;\n  color: var(--dsw-alias-brand-primary, #0A84FF);\n  font-size: 12px;\n  font-weight: 500;\n  cursor: pointer;\n}\n.dzp-popoverLink:hover { text-decoration: underline; }\n\n/* The switches' own preference answers: the card's arrival keeps only its\n   fade, the knob and track settle quickly and linearly, the sweep becomes a\n   pulsing dot, and the skeleton stands still. */\n@media (prefers-reduced-motion: reduce) {\n  .dzp-backendCard { animation: dzp-be-fade 160ms linear both !important; }\n  .dzp-backendSwitchKnob, .dzp-backendSwitchTrack { transition: all 80ms linear !important; }\n  .dzp-backendSpinner {\n    background: var(--dzp-be-secondary);\n    -webkit-mask: none;\n    mask: none;\n    animation: dzp-breathe 1.2s ease-in-out infinite !important;\n  }\n  .dzp-backendSkeletonIcon, .dzp-backendSkeletonBar, .dzp-backendSkeletonSwitch { animation: none; }\n}\n\n/* Reduced transparency: the material goes solid rather than losing its\n   edges. */\n@media (prefers-reduced-transparency: reduce) {\n  .dzp-backendCard {\n    background: rgba(255, 255, 255, 0.96);\n    -webkit-backdrop-filter: none;\n    backdrop-filter: none;\n  }\n}\n@media (prefers-reduced-transparency: reduce) {\n  body[data-ds-dark-theme] .dzp-backendCard { background: rgba(28, 28, 30, 0.96); }\n}\n\n/* More contrast: give the material the edge the hairline was carrying. */\n@media (prefers-contrast: more) {\n  .dzp-backendCard { border-color: rgba(0, 0, 0, 0.6); }\n}\n@media (prefers-contrast: more) {\n  body[data-ds-dark-theme] .dzp-backendCard { border-color: rgba(255, 255, 255, 0.7); }\n}\n" } } }) });
