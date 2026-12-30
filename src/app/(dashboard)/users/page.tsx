'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { DataTable, DataTableColumn } from '@/components/data-display/DataTable';
import { PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/forms/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import * as usersApi from '@/api/users';
import type { TelegramLink, TelegramTestMessageType, User } from '@/types/api';
import { AxiosError } from 'axios';

const TELEGRAM_TEST_OPTIONS: { value: TelegramTestMessageType; label: string }[] = [
  { value: 'test', label: 'Simple test' },
  { value: 'morning_digest', label: 'Morning check' },
  { value: 'trade_initiated', label: 'Trade initiated' },
  { value: 'order_placed', label: 'Order placed' },
  { value: 'order_rejected', label: 'Order rejected' },
  { value: 'square_off_failed', label: 'Square-off failed' },
  { value: 'ops_alert', label: 'Ops alert' },
  { value: 'custom', label: 'Custom message' },
];

export default function UsersPage() {
  const { hasHydrated, hasRole } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<User | null>(null);
  const [mobile, setMobile] = useState('');
  const [link, setLink] = useState<TelegramLink | null>(null);
  const [testType, setTestType] = useState<TelegramTestMessageType>('test');
  const [testMessage, setTestMessage] = useState('');
  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState('trader');
  const [resetPassword, setResetPassword] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, sortBy, sortOrder, search],
    queryFn: () => usersApi.list(page, 20, search || undefined),
    enabled: hasHydrated && hasRole('admin'),
  });

  const createUser = useMutation({
    mutationFn: () => usersApi.create({
      name: createName.trim(),
      email: createEmail.trim(),
      password: createPassword,
      roles: [createRole],
    }),
    onSuccess: async () => {
      setCreateName('');
      setCreateEmail('');
      setCreatePassword('');
      setCreateRole('trader');
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'User created' });
    },
    onError: (error: unknown) => {
      toast({ title: 'Could not create the user', description: errorMessage(error), variant: 'destructive' });
    },
  });

  const savePassword = useMutation({
    mutationFn: () => usersApi.update(selected!.id, { password: resetPassword }),
    onSuccess: () => {
      setResetPassword('');
      toast({ title: 'Password reset' });
    },
    onError: (error: unknown) => {
      toast({ title: 'Could not reset the password', description: errorMessage(error), variant: 'destructive' });
    },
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

  const sendTest = useMutation({
    mutationFn: () => usersApi.sendTelegramTest(selected!.id, {
      type: testType,
      message: testType === 'custom' ? testMessage.trim() : undefined,
    }),
    onSuccess: () => {
      toast({ title: 'Telegram test sent', description: `Check ${selected?.name ?? 'the user'}'s Telegram.` });
    },
    onError: (error: unknown) => {
      toast({ title: 'Could not send the Telegram test', description: errorMessage(error), variant: 'destructive' });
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
            setTestType('test');
            setTestMessage('');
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
      <form
        className="mb-4 grid gap-3 rounded-lg border border-border bg-surface-1 p-4 md:grid-cols-5"
        onSubmit={(event) => {
          event.preventDefault();
          createUser.mutate();
        }}
      >
        <Input placeholder="Name" value={createName} onChange={(event) => setCreateName(event.target.value)} required />
        <Input placeholder="Email" type="email" value={createEmail} onChange={(event) => setCreateEmail(event.target.value)} required />
        <Input placeholder="Password" type="password" value={createPassword} onChange={(event) => setCreatePassword(event.target.value)} required minLength={8} />
        <select
          value={createRole}
          onChange={(event) => setCreateRole(event.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="trader">Trader</option>
          <option value="admin">Admin</option>
        </select>
        <Button type="submit" size="sm" disabled={createUser.isPending}>Create user</Button>
      </form>
      <div className="mb-4 max-w-sm">
        <Input
          type="search"
          placeholder="Search name or email"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
      </div>
      <DataTable
        columns={columns}
        data={data?.data || []}
        isLoading={isLoading}
        isEmpty={!data?.data?.length}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={(key) => setSortBy(key)}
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

      {selected && (
        <form
          className="mt-4 rounded-lg border border-border bg-surface-1 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            saveMobile.mutate();
          }}
        >
          <p className="text-sm font-medium text-foreground">Telegram alerts for {selected.name}</p>
          <div className="mt-3 flex max-w-sm flex-wrap items-end gap-2">
            <div className="flex-1 space-y-2">
              <Label htmlFor="reset-password">Reset password</Label>
              <Input
                id="reset-password"
                type="password"
                value={resetPassword}
                onChange={(event) => setResetPassword(event.target.value)}
                minLength={8}
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={savePassword.isPending || resetPassword.length < 8}
              onClick={() => savePassword.mutate()}
            >
              Reset password
            </Button>
          </div>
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
          <div className="mt-4 max-w-sm space-y-3 border-t border-border pt-4">
            <p className="text-sm font-medium text-foreground">Send a test message</p>
            <p className="text-xs text-muted-foreground">
              Sends now to this user&apos;s Telegram. Sample alerts are labelled as tests.
            </p>
            <Select
              id="telegram-test-type"
              label="Message"
              value={testType}
              options={TELEGRAM_TEST_OPTIONS}
              disabled={!selected.telegram_linked || sendTest.isPending}
              onChange={(event) => setTestType(event.target.value as TelegramTestMessageType)}
            />
            {testType === 'custom' && (
              <div className="space-y-2">
                <Label htmlFor="telegram-test-message">Custom message</Label>
                <textarea
                  id="telegram-test-message"
                  value={testMessage}
                  onChange={(event) => setTestMessage(event.target.value)}
                  maxLength={4096}
                  rows={4}
                  disabled={!selected.telegram_linked || sendTest.isPending}
                  className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Type the message to send"
                />
              </div>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!selected.telegram_linked || sendTest.isPending || (testType === 'custom' && testMessage.trim() === '')}
              onClick={() => sendTest.mutate()}
            >
              {sendTest.isPending ? 'Sending…' : 'Send test message'}
            </Button>
          </div>
        </form>
      )}
    </PageShell>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    const firstError = data?.errors ? Object.values(data.errors).flat()[0] : undefined;
    if (firstError) return firstError;
    if (data?.message) return data.message;
  }
  return 'Try again.';
}
