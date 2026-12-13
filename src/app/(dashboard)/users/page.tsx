'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DataTable, DataTableColumn } from '@/components/data-display/DataTable';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import * as usersApi from '@/api/users';
import type { TelegramLink, User } from '@/types/api';
import { AxiosError } from 'axios';

export default function UsersPage() {
  const { hasHydrated, hasRole } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selected, setSelected] = useState<User | null>(null);
  const [mobile, setMobile] = useState('');
  const [link, setLink] = useState<TelegramLink | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, sortBy, sortOrder],
    queryFn: () => usersApi.list(page, 20),
    enabled: hasHydrated && hasRole('admin'),
  });

  const saveMobile = useMutation({
    mutationFn: () => usersApi.update(selected!.id, { mobile: mobile.trim() === '' ? null : mobile.trim() }),
    onSuccess: async (user) => {
      setSelected(user);
      setMobile(user.mobile ?? '');
      setLink(null);
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'Mobile number saved', description: user.telegram_linked ? 'Telegram stays linked.' : 'Generate a Telegram link and share the matching contact.' });
    },
    onError: (error: unknown) => {
      toast({ title: 'Could not save the mobile number', description: errorMessage(error), variant: 'destructive' });
    },
  });

  const makeLink = useMutation({
    mutationFn: () => usersApi.createTelegramLink(selected!.id),
    onSuccess: (created) => {
      setLink(created);
      toast({ title: 'Telegram link ready', description: 'It expires in 30 minutes.' });
    },
    onError: (error: unknown) => {
      toast({ title: 'Could not create the Telegram link', description: errorMessage(error), variant: 'destructive' });
    },
  });

  const columns: DataTableColumn<User>[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'mobile', label: 'Mobile', sortable: false, render: (value) => (value ? String(value) : '—') },
    {
      key: 'telegram_linked',
      label: 'Telegram',
      sortable: false,
      render: (value) => (value ? 'Linked' : 'Not linked'),
    },
    { key: 'roles', label: 'Roles', sortable: false, render: (value) => {
      const roles = value as string[]
      return (
        <div className="flex gap-1 flex-wrap">
          {roles?.map((role) => (
            <span key={role} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/15 text-primary border border-primary/30">
              {role}
            </span>
          ))}
        </div>
      )
    } },
    {
      key: 'alerts',
      label: '',
      render: (_value, row) => (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setSelected(row);
            setMobile(row.mobile ?? '');
            setLink(null);
          }}
        >
          Alerts
        </Button>
      ),
    },
  ];

  if (!hasHydrated) {
    return <PageShell title="Users" isLoading />;
  }

  if (!hasRole('admin')) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning">
        You do not have permission to view this page.
      </div>
    );
  }

  return (
    <PageShell title="Users" description="Manage system users and their roles">
      <DataTable
        columns={columns}
        data={data?.data || []}
        isLoading={isLoading}
        isEmpty={!data?.data?.length}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={(key) => setSortBy(key)}
      />

      {selected && (
        <form
          className="mt-4 rounded-lg border border-border bg-surface-1 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            saveMobile.mutate();
          }}
        >
          <p className="text-sm font-medium text-foreground">Telegram alerts for {selected.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Saving a number does not send messages. {selected.name} must open the link and share that same number in Telegram.
            {selected.telegram_linked ? ' This user is linked.' : ' This user is not linked yet.'}
          </p>
          <div className="mt-3 max-w-sm space-y-2">
            <Label htmlFor="user-mobile">Mobile number</Label>
            <Input
              id="user-mobile"
              value={mobile}
              onChange={(event) => setMobile(event.target.value)}
              placeholder="9876543210"
              autoComplete="tel"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={saveMobile.isPending}>
              Save number
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={makeLink.isPending || !selected.mobile || mobile.trim() !== selected.mobile}
              onClick={() => makeLink.mutate()}
            >
              Generate Telegram link
            </Button>
          </div>
          {link && (
            <p className="mt-3 text-sm">
              {link.url ? (
                <a href={link.url} className="text-primary underline-offset-2 hover:underline" target="_blank" rel="noreferrer">
                  {link.url}
                </a>
              ) : (
                <span className="text-muted-foreground">Set TELEGRAM_BOT_USERNAME on the API, then generate the link again.</span>
              )}
            </p>
          )}
        </form>
      )}
    </PageShell>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    const mobile = data?.errors?.mobile?.[0];
    if (mobile) return mobile;
    if (data?.message) return data.message;
  }
  return 'Try again.';
}
