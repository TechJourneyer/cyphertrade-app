'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageShell } from '@/components/layout/PageShell';
import { useAuth } from '@/hooks/useAuth';
import { useTradingAccount } from '@/hooks/useTradingAccount';
import { useToast } from '@/hooks/useToast';
import * as botsApi from '@/api/bots';
import * as strategiesApi from '@/api/strategies';
import type { Bot as BotType, Strategy } from '@/types/api';
import { BrokerAppUrlsPanel } from '@/components/trading/AccountBrokerPanel';

const SELECT_CLASS =
  'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';

export default function EditBotPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const botId = parseInt(params.id, 10);
  const { hasHydrated, user } = useAuth();
  const { accounts, isLoading: accountsLoading } = useTradingAccount();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: '',
    strategy_id: '',
    account_id: '',
    per_trade_limit: '',
    max_investment_limit: '',
  });
  const [error, setError] = useState('');

  const { data: botResponse, isLoading: botLoading } = useQuery({
    queryKey: ['bots', botId],
    queryFn: () => botsApi.get(botId),
    enabled: hasHydrated && !isNaN(botId),
  });

  const { data: strategiesData, isLoading: strategiesLoading } = useQuery({
    queryKey: ['strategies'],
    queryFn: () => strategiesApi.list(),
    enabled: hasHydrated,
  });

  const bot = botResponse;
  const strategies: Strategy[] = strategiesData ?? [];
  const locksStrategyAndAccount = Boolean(bot?.locks_strategy_and_account);

  // Prefill form once bot data is available
  useEffect(() => {
    if (!bot) return;
    const matchedStrategy = (strategiesData ?? []).find(
      (strategy) =>
        String(strategy.id) === String(bot.strategy_id) ||
        strategy.code === String(bot.strategy_id) ||
        strategy.id === bot.strategy?.id,
    );
    setFormData({
      name: bot.name ?? '',
      strategy_id: matchedStrategy ? String(matchedStrategy.id) : (bot.strategy?.id ? String(bot.strategy.id) : ''),
      account_id: bot.account_id ? String(bot.account_id) : '',
      per_trade_limit: bot.per_trade_limit ? String(bot.per_trade_limit) : '',
      max_investment_limit: bot.max_investment_limit ? String(bot.max_investment_limit) : '',
    });
  }, [bot, strategiesData]);

  const mutation = useMutation({
    mutationFn: (payload: Parameters<typeof botsApi.update>[1]) =>
      botsApi.update(botId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bots'] });
      router.push('/bots');
    },
    onError: (err: Error) => {
      setError(err.message || 'Failed to update bot');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const payload: Parameters<typeof botsApi.update>[1] = {
      name: formData.name,
      per_trade_limit: parseFloat(formData.per_trade_limit),
      max_investment_limit: parseFloat(formData.max_investment_limit),
    };
    if (!locksStrategyAndAccount) {
      payload.strategy_id = parseInt(formData.strategy_id, 10);
      payload.account_id = parseInt(formData.account_id, 10);
    }
    mutation.mutate(payload);
  };

  const isLoading = !hasHydrated || botLoading || strategiesLoading || accountsLoading;

  if (isLoading) {
    return <PageShell title="Edit Bot" isLoading />;
  }

  if (!bot) {
    return (
      <PageShell title="Edit Bot" description="Bot not found">
        <p className="text-sm text-muted-foreground">
          The bot you are looking for does not exist.{' '}
          <Link href="/bots" className="text-primary underline underline-offset-2">
            Back to Bots
          </Link>
        </p>
      </PageShell>
    );
  }

  if (user?.id !== bot.user_id) {
    return (
      <PageShell title="Edit Bot" description="Only the owner can edit this bot">
        <p className="text-sm text-muted-foreground">
          Pause or resume this bot from the bots list. Strategy, account, and limits stay with the owner.{' '}
          <Link href="/bots" className="text-primary underline underline-offset-2">
            Back to Bots
          </Link>
        </p>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Edit Bot"
      description={`Editing "${bot.name}"`}
      breadcrumbs={[
        { label: 'Bots', href: '/bots' },
        { label: bot.name },
      ]}
    >

      <KillSwitchBar bot={bot} />

      {accounts.find((account) => String(account.id) === formData.account_id)?.broker_urls && (
        <div className="mb-4 max-w-lg">
          <BrokerAppUrlsPanel
            urls={accounts.find((account) => String(account.id) === formData.account_id)?.broker_urls}
          />
        </div>
      )}

      <div className="max-w-lg rounded-lg border border-border bg-card p-6">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Bot Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Bot Name <span className="text-destructive">*</span>
            </label>
            <Input
              type="text"
              required
              placeholder="e.g. NIFTY SMA Bot"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          {/* Strategy */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Strategy <span className="text-destructive">*</span>
            </label>
            <select
              required
              disabled={locksStrategyAndAccount}
              value={formData.strategy_id}
              onChange={(e) => setFormData({ ...formData, strategy_id: e.target.value })}
              className={SELECT_CLASS}
            >
              <option value="">Select a strategy</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {locksStrategyAndAccount && (
              <p className="text-xs text-muted-foreground">
                Strategy and account stay locked while this bot still has open trades.
              </p>
            )}
          </div>

          {/* Trading Account */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Trading Account <span className="text-destructive">*</span>
            </label>
            <select
              required
              disabled={locksStrategyAndAccount}
              value={formData.account_id}
              onChange={(e) => setFormData({ ...formData, account_id: e.target.value })}
              className={SELECT_CLASS}
            >
              <option value="">Select an account</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>{acc.account_name}</option>
              ))}
            </select>
          </div>

          {/* Per Trade Limit */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Per Trade Limit (₹) <span className="text-destructive">*</span>
            </label>
            <Input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="e.g. 5000"
              value={formData.per_trade_limit}
              onChange={(e) => setFormData({ ...formData, per_trade_limit: e.target.value })}
            />
          </div>

          {/* Max Investment Limit */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Max Investment Limit (₹) <span className="text-destructive">*</span>
            </label>
            <Input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="e.g. 50000"
              value={formData.max_investment_limit}
              onChange={(e) => setFormData({ ...formData, max_investment_limit: e.target.value })}
            />
          </div>

          {error && (
            <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
            <Link href="/bots">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
          </div>
        </form>
      </div>
    </PageShell>
  );
}

function KillSwitchBar({ bot }: { bot: BotType }) {
  const isActive = bot.status === 1
  const queryClient = useQueryClient()
  const { toast } = useToast()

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
          : 'Only one bot can be active for this user.',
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

  return (
    <div className="mb-4 max-w-lg rounded-lg border border-warning/40 bg-warning/10 px-4 py-3">
      <p className="text-sm font-medium text-foreground">
        {isActive ? 'Bot is live' : 'Bot is paused'}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Pause stops initiate and new entry orders immediately. Open positions still monitor and square off. Only one bot can be active for this user.
      </p>
      <Button
        type="button"
        size="sm"
        className="mt-2"
        variant={isActive ? 'destructive' : 'default'}
        loading={toggle.isPending}
        onClick={() => toggle.mutate()}
      >
        {isActive ? 'Pause bot' : 'Resume bot'}
      </Button>
    </div>
  )
}
