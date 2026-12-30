'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard,
  Bot,
  ClipboardList,
  TrendingUp,
  BookOpen,
  CalendarDays,
  ScanLine,
  Split,
  Table2,
  KeyRound,
  Database,
  Zap,
  Users,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Activity,
  Gauge,
  ScrollText,
  ListChecks,
  SlidersHorizontal,
  Building2,
  UserRound,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { env } from '@/lib/env'
import { useAuthStore, selectUser } from '@/store/auth'
import { Separator } from '@/components/ui/separator'
import { createOpsLinks, type OpsLinks } from '@/api/ops'
import { getSetupChecklist } from '@/api/setup'
import { useToast } from '@/hooks/useToast'

interface NavItem {
  label:     string
  href:      string
  icon:      React.ElementType
  role?:     string
  external?: boolean
}

interface NavGroup {
  title:  string
  items:  NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard',  href: '/dashboard',         icon: LayoutDashboard },
      { label: 'Setup',      href: '/dashboard#setup',   icon: ListChecks },
      { label: 'Profile',    href: '/profile',           icon: UserRound },
    ],
  },
  {
    title: 'Trading',
    items: [
      { label: 'Bots',             href: '/bots',             icon: Bot },
      { label: 'Accounts',         href: '/trading-accounts', icon: Building2 },
      { label: 'Orders',           href: '/orders',           icon: ClipboardList },
      { label: 'Trades',           href: '/trades',           icon: TrendingUp },
    ],
  },
  {
    title: 'Market',
    items: [
      { label: 'Instruments', href: '/instruments', icon: BookOpen },
      { label: 'Holidays', href: '/market/holidays', icon: CalendarDays },
      { label: 'Corporate actions', href: '/corporate-actions', icon: Split },
      { label: 'Screener',    href: '/screener',    icon: ScanLine },
    ],
  },
  {
    title: 'Strategies',
    items: [
      { label: 'Strategies',  href: '/strategies',  icon: Zap },
    ],
  },
  {
    title: 'Admin',
    items: [
      { label: 'Cockpit', href: '/cockpit', icon: SlidersHorizontal, role: 'admin' },
      { label: 'Users',       href: '/users',       icon: Users,       role: 'admin' },
      { label: 'Roles',       href: '/roles',       icon: ShieldCheck, role: 'admin' },
      { label: 'Index files', href: '/market/indices', icon: Table2, role: 'admin' },
      { label: 'Analytics token', href: '/admin/analytics-token', icon: KeyRound, role: 'admin' },
      { label: 'API requests', href: '/admin/api-requests', icon: ScrollText, role: 'admin' },
      { label: 'Session', href: '/admin/session', icon: Activity, role: 'admin' },
      { label: 'Explain day', href: '/admin/explain-day', icon: ScanLine, role: 'admin' },
      { label: 'Failed jobs', href: '/admin/failed-jobs', icon: Gauge, role: 'admin' },
      { label: 'All accounts', href: '/admin/accounts', icon: Building2, role: 'admin' },
      ...(env.adminerUrl
        ? [{ label: 'Adminer', href: env.adminerUrl, icon: Database, role: 'admin', external: true }]
        : []),
    ],
  },
]

interface SidebarProps {
  collapsed:     boolean
  onToggle:      () => void
  mobileOpen?:   boolean
  onMobileClose?: () => void
}

const MONITOR_ITEMS: { label: string; tool: keyof OpsLinks; icon: React.ElementType }[] = [
  { label: 'Horizon', tool: 'horizon', icon: Gauge },
  { label: 'Log viewer', tool: 'log_viewer', icon: ScrollText },
]

export function Sidebar({ collapsed, onToggle, mobileOpen = false, onMobileClose }: SidebarProps) {
  const compact = collapsed && !mobileOpen
  const pathname = usePathname()
  const user     = useAuthStore(selectUser)
  const roles    = user?.roles ?? []
  const { toast } = useToast()
  const [opening, setOpening] = useState<keyof OpsLinks | null>(null)
  const isAdmin = roles.includes('admin')
  const { data: setup } = useQuery({
    queryKey: ['setup-checklist'],
    queryFn: getSetupChecklist,
    staleTime: 60_000,
    enabled: Boolean(user),
  })
  const setupRemaining = setup?.remaining ?? 0

  async function openMonitor(tool: keyof OpsLinks) {
    setOpening(tool)
    try {
      const links = await createOpsLinks()
      window.location.assign(links[tool])
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not open the tool',
        description: err instanceof Error ? err.message : 'Request failed.',
      })
      setOpening(null)
    }
  }

  return (
    <aside
      className={cn(
        'flex-col h-full bg-sidebar border-r border-sidebar-border',
        'fixed inset-y-0 left-0 z-50 md:static md:z-auto',
        'transition-all duration-300 ease-out',
        mobileOpen ? 'flex' : 'hidden md:flex',
        collapsed && !mobileOpen ? 'w-56 md:w-14' : 'w-56',
      )}
    >
      {/* Brand */}
      <div
        className={cn(
          'flex items-center h-14 border-b border-sidebar-border shrink-0',
          compact ? 'justify-center px-0' : 'px-4 gap-2',
        )}
      >
        <Activity className="h-5 w-5 text-primary shrink-0" />
        {!compact && (
          <span className="text-sm font-bold tracking-tight text-foreground">
            CypherTrade
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.role || roles.includes(item.role),
          )
          if (visibleItems.length === 0) return null

          return (
            <div key={group.title} className="space-y-0.5">
              {!compact && (
                <p className="px-2 pb-1 text-2xs font-semibold uppercase tracking-widest text-sidebar-foreground/50">
                  {group.title}
                </p>
              )}
              {compact && <Separator className="bg-sidebar-border mx-1 mb-1" />}
              {visibleItems.map((item) => {
                const Icon      = item.icon
                const isSetup   = item.href === '/dashboard#setup'
                const isActive  = !isSetup && (pathname === item.href || pathname.startsWith(`${item.href}/`))

                const className = cn(
                  'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors',
                  'focus-ring',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                  compact && 'justify-center px-0 py-2 w-full',
                )
                const title = compact
                  ? (isSetup && setupRemaining > 0 ? `Setup, ${setupRemaining} open` : item.label)
                  : undefined
                const content = (
                  <>
                    <Icon className="h-4 w-4 shrink-0" />
                    {!compact && <span className="truncate">{item.label}</span>}
                    {isSetup && setupRemaining > 0 && !compact && (
                      <span className="ml-auto rounded-full bg-warning/15 px-1.5 text-[10px] font-medium text-warning">
                        {setupRemaining}
                      </span>
                    )}
                  </>
                )

                if (item.external) {
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => onMobileClose?.()}
                      title={title}
                      className={className}
                    >
                      {content}
                    </a>
                  )
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                      onClick={() => {
                      onMobileClose?.()
                      if (isSetup && pathname === '/dashboard') {
                        window.location.hash = 'setup'
                      }
                    }}
                    title={title}
                    className={className}
                  >
                    {content}
                  </Link>
                )
              })}
            </div>
          )
        })}

        {isAdmin && (
          <div className="space-y-0.5">
            {!compact && (
              <p className="px-2 pb-1 text-2xs font-semibold uppercase tracking-widest text-sidebar-foreground/50">
                Monitor
              </p>
            )}
            {compact && <Separator className="bg-sidebar-border mx-1 mb-1" />}
            {MONITOR_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.tool}
                  type="button"
                  title={compact ? item.label : undefined}
                  disabled={opening !== null}
                  onClick={() => {
                    onMobileClose?.()
                    void openMonitor(item.tool)
                  }}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors w-full text-left',
                    'focus-ring text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    'disabled:opacity-60',
                    compact && 'justify-center px-0 py-2',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!compact && <span className="truncate">{item.label}</span>}
                </button>
              )
            })}
          </div>
        )}
      </nav>

      {/* Collapse toggle */}
      <div className="hidden shrink-0 border-t border-sidebar-border p-2 md:block">
        <button
          onClick={onToggle}
          className={cn(
            'flex items-center justify-center w-full rounded-md p-1.5 text-sidebar-foreground/60',
            'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors',
            'focus-ring',
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  )
}
