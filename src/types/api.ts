/** Standard API response envelope from cyphertrade-api */
export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data:    T
  meta?:   PaginationMeta
}

export interface PaginationMeta {
  current_page:  number
  last_page:     number
  per_page:      number
  total:         number
  from:          number | null
  to:            number | null
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginPayload {
  email:    string
  password: string
}

export interface AuthUser {
  id:         number
  name:       string
  email:      string
  roles:      string[]
  permissions: string[]
  mobile?:    string | null
  telegram_linked?: boolean
  created_at: string
}

export interface LoginResponse {
  token: string
  user:  AuthUser
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardData {
  active_bots:        number
  active_terminals:   number
  oauth_required:     boolean
  morning_oauth_alert: boolean
  token_expires_at:   string | null
  today_trades:       number
  today_pnl:          number
  filled_orders:      number
  market_status:      'open' | 'closed' | 'holiday'
  market_status_label: string
  last_sync_at:       string | null
  pending_after_cutoff: number
  failed_jobs_today:  number
  last_failed_job:    string | null
  last_failed_at:     string | null
  square_off: {
    status: 'pending' | 'clear' | 'ok' | 'failed'
    total: number
    closed_success: number
    closed_failed: number
    ran_at: string | null
  } | null
  entries_blocked: boolean
  entries_blocked_reason: string | null
  capital: Array<{ id: number; name: string; active: boolean; committed: number; max: number }>
  funds: Array<{
    account_id: number
    account_name: string
    available: number | null
    still_needed: number | null
    shortfall: number | null
    checked_at: string | null
    error: string | null
    stale: boolean
  }>
  day_strip: { signals: number; pending: number; open: number; rejected: number; failed_jobs: number }
  session_trades: SessionTrade[]
  recent_activity: Array<{
    kind: 'trade' | 'order'
    id: number
    trade_id?: number | null
    symbol: string | null
    label: string | null
    pnl: number | null
    at: string | null
  }>
  sync_alerts: Array<{ name: string; last_success_at: string | null; stale: boolean }>
}

export interface SessionTrade {
  trade_id: number
  instrument_key: string | null
  trading_symbol: string | null
  name: string | null
  signal: string | null
  status_label: string | null
  entry_filled: boolean
  entry_trigger_price: number | null
  entry_price: number | null
  current_price: number | null
  entry_basis: number | null
  filled_quantity: number
  fees: number
  pnl_realized: boolean
  pnl: number | null
}

// ─── Bots ────────────────────────────────────────────────────────────────────

export type BotStatus = 0 | 1

export interface Bot {
  id:                  number
  name:                string
  status:              BotStatus
  strategy_id:         number | string | null
  account_id:          number | null
  locks_strategy_and_account?: boolean
  per_trade_limit:     number
  max_investment_limit: number
  strategy: {
    id:   number
    name: string
    code: string
  } | null
  account: {
    id:           number
    account_name: string
    app_name:     string
  } | null
  user_id?: number
  owner?: {
    id: number
    name: string
    email: string
  } | null
  created_at: string
  updated_at: string
}

// ─── Trading Accounts ─────────────────────────────────────────────────────────

export type AccountStatus = 'active' | 'inactive' | 'token_expired'

export interface BrokerAppUrls {
  redirect_url: string
  postback_url: string
  notifier_webhook_url: string
}

export interface TradingAccountFundSnapshot {
  available: number | null
  still_needed: number | null
  shortfall: number | null
  checked_at: string | null
  error: string | null
}

export interface TradingAccount {
  id:               number
  user_id?:         number
  owner?:           { id: number; name: string; email: string } | null
  account_name:     string
  app_name:         string
  asset_class:      string | null
  status:           string
  auth_status:      string
  is_terminal_on:   boolean
  sandbox_enabled?: boolean
  has_sandbox_token?: boolean
  broker_urls?:     BrokerAppUrls | null
  fund?:            TradingAccountFundSnapshot | null
  expiry_time:      string | null
  last_verified_at: string | null
  created_at:       string
  updated_at:       string
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'open' | 'filled' | 'cancelled' | 'rejected' | 'expired'
export type OrderSide   = 'BUY' | 'SELL'
export type OrderType   = 'MARKET' | 'LIMIT' | 'SL' | 'SL-M'

export interface OrderTradeSummary {
  trade_id:       number
  signal:         string | null
  status:         string | null
  status_label:   string | null
  strategy_name:  string | null
  bot?: { id: number; name: string } | null
  account?: { id: number; account_name: string } | null
  owner?: { id: number; name: string; email: string } | null
}

export interface TradingApiRequestLog {
  id: number
  endpoint: string
  rate_limit_group: string | null
  status: number | null
  status_label: string | null
  status_code: number | null
  message: string | null
  request_params?: Record<string, unknown> | null
  response?: Record<string, unknown> | null
  account: { id: number; account_name: string } | null
  created_at: string | null
}

export interface ActivityLogOrder {
  id: number
  order_stage_label: string | null
  order_type_label: string | null
  transaction_type_label: string | null
  exit_reason_label: string | null
  status_label: string | null
  quantity: number
  price: number | null
  trigger_price: number | null
}

export interface ActivityLog {
  id:         number
  trade_id:   number | null
  order_id:   number | null
  activity:   string | null
  activity_label?: string | null
  message:    string | null
  order?:     ActivityLogOrder | null
  created_at: string | null
}

export interface Order {
  id:                 number
  trade_id:           number | null
  instrument_id:      number | null
  order_stage:        string | number | null
  order_stage_label?: string | null
  transaction_type:   string | null
  transaction_type_label?: string | null
  order_type:         string | number | null
  order_type_label?:  string | null
  order_product:      string | null
  order_product_label?: string | null
  validity:           string | number | null
  validity_label?:    string | null
  status:             string | number | null
  status_label?:      string | null
  status_note?:       string | null
  exit_reason:        string | number | null
  exit_reason_label?: string | null
  quantity:           number
  price:              number | null
  trigger_price:      number | null
  executed_price:     number | null
  fees:               number | null
  broker_order_id:    string | null
  order_date:         string | null
  executed_timestamp: string | null
  instrument: {
    id:             number
    name:           string
    trading_symbol: string
  } | null
  trade?: OrderTradeSummary | null
  created_at: string
  updated_at: string
}

// ─── Trades ──────────────────────────────────────────────────────────────────

export type TradeStatus   = 'active' | 'completed' | 'cancelled' | 'failed'
export type TradeSignal   = 'BUY' | 'SELL'
export type TradeExitType = 'target' | 'stoploss' | 'manual' | 'eod' | 'expired'

export interface Trade {
  trade_id:          number
  signal:            string | null
  strategy_name:     string | null
  status:            string | null
  quantity:          number
  entry_target:      number
  stop_loss:         number
  rr_ratio:          number | null
  pnl:               number | null
  current_price:     number | null
  created_at:        string | null
  trade_start_time:  string | null
  trade_expiry_time: string | null
  bot_id:            number | null
  account_id:        number | null
  instrument_id:     number | null
  status_label:      string | null
  attention:         string | null
  bot: {
    id:   number
    name: string
  } | null
  account?: {
    id: number
    account_name: string
  } | null
  owner?: {
    id: number
    name: string
    email: string
  } | null
  instrument: {
    id:             number
    name:           string
    trading_symbol: string
  } | null
  orders?: Order[]
}

// ─── Instruments ─────────────────────────────────────────────────────────────

export interface Instrument {
  id:              number
  name:            string
  trading_symbol:  string
  instrument_key:  string
  exchange:        string
  isin:            string | null
  instrument_type: string
  lot_size:        number
  tick_size:       number
  status:          number
  indexes?:        string[]
  market_data?: {
    open:               number
    high:               number
    low:                number
    close:              number
    last_price:         number
    volume:             number
    net_change:         number
    equity_margin_rate: number
    last_trade_time:    string | null
    tick_at?:           string | null
    updated_at?:        string | null
  } | null
  updated_at: string
}

// ─── Live Market Data ─────────────────────────────────────────────────────────

export interface LiveMarketTick {
  instrument_key:      string
  trading_symbol:      string
  name:                string
  exchange:            string
  last_price:          number
  open:                number
  high:                number
  low:                 number
  close:               number
  average_price:       number
  net_change:          number
  change_percent:      number
  market_trend:        'bullish' | 'bearish' | 'neutral'
  lower_circuit_limit: number
  upper_circuit_limit: number
  volume:              number
  last_trade_time:     string | null
  tick_at:             string | null
  updated_at:          string
}

// ─── Strategies ──────────────────────────────────────────────────────────────

export interface Strategy {
  id:                number
  code:              string
  name:              string
  description:       string | null
  rr_ratio:          string | null
  stop_loss_percent: number | null
  timeframe:         string | null
  status:            string | null
}

// ─── Users ────────────────────────────────────────────────────────────────────

export interface User {
  id:         number
  name:       string
  email:      string
  mobile:     string | null
  telegram_linked: boolean
  telegram_linked_at: string | null
  roles:      string[]
  is_active:  boolean
  created_at: string
}

export interface TelegramLink {
  url: string | null
  expires_at: string
}

export type TelegramTestMessageType =
  | 'test'
  | 'morning_digest'
  | 'trade_initiated'
  | 'order_placed'
  | 'order_rejected'
  | 'square_off_failed'
  | 'ops_alert'
  | 'custom'

export interface TelegramTestResult {
  type: TelegramTestMessageType
  text: string
}

// ─── Roles & Permissions ──────────────────────────────────────────────────────

export interface Role {
  id:          number
  name:        string
  guard_name:  string
  permissions: string[]
  users_count: number
  created_at:  string
}

export interface Permission {
  id:         number
  name:       string
  guard_name: string
  group:      string
}

// ─── Corporate actions ────────────────────────────────────────────────────────

export type CorporateActionType = 'dividend' | 'bonus' | 'split' | 'rights' | 'other'

export interface CorporateAction {
  id: number
  isin: string
  trading_symbol: string | null
  instrument_name: string | null
  type: CorporateActionType
  type_label: string
  is_structural: boolean
  ex_date: string
  amount: number | null
  ratio: string | null
  candles_invalidated_at: string | null
  instrument: {
    id: number
    name: string
    trading_symbol: string
    instrument_key: string
  } | null
}
