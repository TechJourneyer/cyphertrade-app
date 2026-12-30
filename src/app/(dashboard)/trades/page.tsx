'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { DataTable, DataTableColumn } from '@/components/data-display/DataTable';
import { PageShell } from '@/components/layout/PageShell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AdminUserFilter } from '@/components/forms/AdminUserFilter';
import { useAuth } from '@/hooks/useAuth';
import { useTradingAccount } from '@/hooks/useTradingAccount';
import { useToast } from '@/hooks/useToast';
import * as tradesApi from '@/api/trades';
import Link from 'next/link'
import { formatCurrency, formatWhen } from '@/lib/utils'
import type { Trade } from '@/types/api';

const STATUS_OPTIONS = [
  { label: 'All statuses', value: '' },
  { label: 'Pending', value: '0' },
  { label: 'Orders initiated', value: '1' },
  { label: 'Rejected', value: '2' },
  { label: 'Watching', value: '3' },
  { label: 'Entry placed', value: '10' },
  { label: 'Entry filled', value: '11' },
  { label: 'Entry failed', value: '12' },
  { label: 'Exit placed', value: '20' },
  { label: 'Completed', value: '21' },
  { label: 'Exit failed', value: '22' },
]

function formatPrice(value: unknown): string {
  const n = Number(value);
  if (value === null || value === undefined || Number.isNaN(n)) return '—';
  return `₹${n.toFixed(2)}`;
}

export default function TradesPage() {
  const { hasHydrated, hasRole } = useAuth();
  const { activeAccountId, isAllAccounts, activeAccount } = useTradingAccount();
  const { toast } = useToast();
  const isAdmin = hasRole('admin');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [symbolInput, setSymbolInput] = useState('');
  const [symbol, setSymbol] = useState('');
  const [date, setDate] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [status, setStatus] = useState('');
  const [signal, setSignal] = useState('');
  const [userId, setUserId] = useState('');

  useEffect(() => {
    setPage(1);
  }, [activeAccountId, symbol, date, dateFrom, dateTo, status, signal, userId]);

  useEffect(() => {
    const timer = setTimeout(() => setSymbol(symbolInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [symbolInput]);

  const filters = {
    account_id: isAdmin ? undefined : (activeAccountId ?? undefined),
    symbol: symbol || undefined,
    date: date || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    status: status || undefined,
    signal: signal || undefined,
    user_id: userId ? Number(userId) : undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['trades', page, sortBy, sortOrder, filters],
    queryFn: () => tradesApi.list(page, 20, filters),
    enabled: hasHydrated,
  });

  const columns: DataTableColumn<Trade>[] = [
    { key: 'created_at', label: 'Time', sortable: false, render: (value: unknown) => formatWhen(value) },
    ...(isAdmin ? [{
      key: 'owner',
      label: 'Owner',
      sortable: false,
      render: (_: unknown, row: Trade) => row.owner?.name ?? '—',
    }] : []),
    { key: 'account', label: 'Account', sortable: false, render: (_: unknown, row: Trade) => row.account?.account_name ?? '—' },
    { key: 'bot', label: 'Bot', sortable: false, render: (_: unknown, row: Trade) => row.bot?.name ?? '—' },
    { key: 'instrument', label: 'Symbol', sortable: false, render: (_: unknown, row: Trade) => row.instrument?.trading_symbol ?? '—' },
    { key: 'signal', label: 'Signal', sortable: true },
    { key: 'quantity', label: 'Quantity', sortable: false },
    { key: 'entry_target', label: 'Entry Target', sortable: false, render: (value: unknown) => formatPrice(value) },
    { key: 'current_price', label: 'Current Price', sortable: false, render: (value: unknown) => formatPrice(value) },
    { key: 'stop_loss', label: 'Stop Loss', sortable: false, render: (value: unknown) => formatPrice(value) },
    { key: 'pnl', label: 'P&L', sortable: true, render: (value: unknown) => {
      const n = Number(value);
      if (value === null || value === undefined || isNaN(n)) return '—';
      return <span className={`font-semibold font-mono ${n >= 0 ? 'text-gain' : 'text-loss'}`}>₹{n.toFixed(2)}</span>;
    } },
    { key: 'trade_id', label: 'Details', sortable: false, render: (_: unknown, row: Trade) => (
      <Link href={`/trades/${row.trade_id}`} className="font-medium text-primary hover:underline">
        View
      </Link>
    ) },
    { key: 'status', label: 'Status', sortable: true, render: (_: unknown, row: Trade) => (
      <div className="flex flex-col gap-0.5">
        <span>{row.status_label ?? row.status ?? '—'}</span>
        {row.attention && (
          <span className="text-xs font-medium text-warning">{row.attention}</span>
        )}
      </div>
    ) },
  ];

  if (!hasHydrated) {
    return <PageShell title="Trades" isLoading />;
  }

  return (
    <PageShell
      title="Trades"
      description={
        isAdmin
          ? 'View every user\'s trades. Filter by owner when you need one person.'
          : isAllAccounts
            ? 'View your trading history and performance across all accounts'
            : `View trading history for ${activeAccount?.account_name ?? 'selected account'}`
      }
      actions={
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            void tradesApi.exportCsv(filters)
              .then((result) => {
                if (result.truncated) {
                  toast({
                    title: 'CSV truncated',
                    description: `The file includes the first ${result.limit} matching trades.`,
                  })
                }
              })
              .catch((err: Error) => {
                toast({ variant: 'destructive', title: 'Could not export trades', description: err.message })
              })
          }}
        >
          Export CSV
        </Button>
      }
    >
      <div className="mb-4 grid gap-3 md:grid-cols-3 xl:grid-cols-4">
        <div className="space-y-1">
          <label htmlFor="trade-symbol" className="text-xs text-muted-foreground">Symbol</label>
          <Input
            id="trade-symbol"
            type="search"
            placeholder="Search by symbol"
            value={symbolInput}
            onChange={(e) => setSymbolInput(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="trade-date" className="text-xs text-muted-foreground">Date</label>
          <Input id="trade-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <label htmlFor="trade-from" className="text-xs text-muted-foreground">From</label>
          <Input id="trade-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="space-y-1">
          <label htmlFor="trade-to" className="text-xs text-muted-foreground">To</label>
          <Input id="trade-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <div className="space-y-1">
          <label htmlFor="trade-status" className="text-xs text-muted-foreground">Status</label>
          <select
            id="trade-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="trade-signal" className="text-xs text-muted-foreground">Signal</label>
          <select
            id="trade-signal"
            value={signal}
            onChange={(e) => setSignal(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All signals</option>
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>
        </div>
        <AdminUserFilter value={userId} onChange={setUserId} enabled={isAdmin} />
      </div>
      {(data?.meta?.today_trades !== undefined || data?.meta?.range_trades !== undefined || (data?.meta?.attention_count ?? 0) > 0) && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface-1 px-4 py-3 text-sm">
          <span>
            Today P&amp;L{' '}
            <span className={`font-mono font-semibold ${(data?.meta?.today_pnl ?? 0) >= 0 ? 'text-gain' : 'text-loss'}`}>
              {formatCurrency(data?.meta?.today_pnl ?? 0)}
            </span>
            <span className="text-muted-foreground"> · {data?.meta?.today_trades ?? 0} trades</span>
          </span>
          <span>
            Filter P&amp;L{' '}
            <span className={`font-mono font-semibold ${(data?.meta?.range_pnl ?? 0) >= 0 ? 'text-gain' : 'text-loss'}`}>
              {formatCurrency(data?.meta?.range_pnl ?? 0)}
            </span>
            <span className="text-muted-foreground"> · {data?.meta?.range_trades ?? 0} trades</span>
          </span>
          {(data?.meta?.attention_count ?? 0) > 0 && (
            <span className="rounded-md border border-warning/40 bg-warning/10 px-2 py-1 text-xs font-medium text-warning">
              {data?.meta?.attention_count} need attention
            </span>
          )}
        </div>
      )}
      <DataTable
        columns={columns}
        data={data?.data || []}
        isLoading={isLoading}
        isEmpty={!data?.data?.length}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={(key) => setSortBy(key)}
        rowClassName={(row) => (row.attention ? 'bg-warning/10' : undefined)}
        pagination={
          data?.meta
            ? {
                currentPage: data.meta.current_page,
                totalPages: data.meta.last_page,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </PageShell>
  );
}
