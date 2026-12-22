interface Env {
  ROOMS: DurableObjectNamespace<import('./room').TeamRoom>
  METER: DurableObjectNamespace<import('./room').Meter>
  ENTRY_LIMIT: RateLimit
  JOIN_LIMIT: RateLimit
  NETWORK_LIMIT: RateLimit
  KEY_LIMIT: RateLimit
  VISIT_LIMIT: RateLimit
  FEEDBACK_LIMIT: RateLimit
  NUMBERS: D1Database
  /** Websites allowed to call this, separated by commas. */
  SITE_ORIGINS: string
  /** AI plans a day across all rooms. Each one costs real money. */
  AI_PLANS_PER_DAY: string
  /** Optional secret. Without it, plans come from the team's own agents. */
  ANTHROPIC_API_KEY?: string
}

declare namespace Cloudflare {
  interface GlobalProps { mainModule: typeof import('./index') }
  // what `env` from cloudflare:workers holds
  interface Env extends globalThis.Env {}
}
