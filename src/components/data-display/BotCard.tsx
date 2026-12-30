import Link from 'next/link'
import { Pencil, Bot, Wallet, TrendingUp, Pause, Play } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/useToast'
import { useAuth } from '@/hooks/useAuth'
import * as botsApi from '@/api/bots'
import type { Bot as BotType } from '@/types/api'

interface BotCardProps {
  bot: BotType
}

export function BotCard({ bot }: BotCardProps) {
  const isActive = bot.status === 1
  const statusLabel = isActive ? 'active' : 'paused'
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const { user } = useAuth()
  const isOwner = user?.id === bot.user_id

  const toggle = useMutation({
    mutationFn: () => {
      if (isActive && !window.confirm(`Pause ${bot.name}? New entries stop. Open positions still monitor until square-off.`)) {
        return Promise.reject(new Error('cancelled'))
      }
      return isActive ? botsApi.pause(bot.id) : botsApi.resume(bot.id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bots'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast({
        title: isActive ? 'Bot paused' : 'Bot resumed',
        description: isActive
          ? 'New entries and initiate trades are stopped. Open positions still monitor until square-off.'
          : 'Initiate and entry crons will run again for this bot.',
      })
    },
    onError: (err: Error) => {
      if (err.message === 'cancelled') return
      toast({
        variant: 'destructive',
        title: isActive ? 'Could not pause bot' : 'Could not resume bot',
        description: err.message || 'Could not update bot status.',
      })
    },
  })

  const remove = useMutation({
    mutationFn: () => botsApi.destroy(bot.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bots'] })
      toast({ title: 'Bot deleted' })
    },
    onError: (err: Error) => {
      toast({
        variant: 'destructive',
        title: 'Could not delete bot',
        description: err.message || 'Pause the bot and keep bots that already have trades.',
      })
    },
  })

  return (
    <Card className="group flex flex-col transition-all duration-200 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Bot className="h-4.5 w-4.5 text-primary" size={18} />
            </div>
            <CardTitle className="truncate text-sm font-semibold text-foreground">
              {bot.name}
            </CardTitle>
          </div>
          <StatusBadge status={statusLabel} className="shrink-0" />
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 pb-4">
        <div className="flex items-center gap-2 text-xs">
          <TrendingUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="text-muted-foreground">Strategy</span>
          <span className="ml-auto font-medium text-foreground truncate max-w-[140px]">
            {bot.strategy?.name ?? <span className="text-muted-foreground italic">None</span>}
          </span>
        </div>

        {user?.roles.includes('admin') && bot.owner && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Owner</span>
            <span className="ml-auto font-medium text-foreground truncate max-w-[140px]">
              {bot.owner.name}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs">
          <Wallet className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="text-muted-foreground">Account</span>
          <span className="ml-auto font-medium text-foreground truncate max-w-[140px]">
            {bot.account?.account_name ?? <span className="text-muted-foreground italic">None</span>}
          </span>
        </div>

        <div className="h-px bg-border" />

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-md bg-muted/30 px-3 py-2">
            <p className="text-[10px] text-muted-foreground leading-none mb-1">Per Trade</p>
            <p className="text-xs font-semibold text-foreground">
              ₹{Number(bot.per_trade_limit).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-md bg-muted/30 px-3 py-2">
            <p className="text-[10px] text-muted-foreground leading-none mb-1">Max Invest</p>
            <p className="text-xs font-semibold text-foreground">
              ₹{Number(bot.max_investment_limit).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </CardContent>

      <CardFooter className="mt-auto pt-0 flex gap-2">
        <Button
          type="button"
          variant={isActive ? 'destructive' : 'default'}
          size="sm"
          className="flex-1 gap-1.5 text-xs"
          loading={toggle.isPending}
          onClick={() => toggle.mutate()}
        >
          {isActive ? <Pause size={13} /> : <Play size={13} />}
          {isActive ? 'Pause' : 'Resume'}
        </Button>
        {isOwner && (
          <Link href={`/bots/${bot.id}/edit`} className="flex-1">
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5 text-xs transition-colors group-hover:border-primary/50 group-hover:text-primary"
            >
              <Pencil size={13} />
              Edit
            </Button>
          </Link>
        )}
        {isOwner && !isActive && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs"
            loading={remove.isPending}
            onClick={() => {
              if (window.confirm(`Delete ${bot.name}? This only works if the bot has no trades.`)) {
                remove.mutate()
              }
            }}
          >
            Delete
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

export function BotCardSkeleton() {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 pb-4">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/4" />
        <div className="h-px bg-border" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-10 rounded-md" />
          <Skeleton className="h-10 rounded-md" />
        </div>
      </CardContent>
      <CardFooter className="pt-0">
        <Skeleton className="h-8 w-full rounded-md" />
      </CardFooter>
    </Card>
  )
}
