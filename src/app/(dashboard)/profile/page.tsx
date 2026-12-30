'use client'

import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/forms/Select'
import { PageShell } from '@/components/layout/PageShell'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { useAuthStore } from '@/store/auth'
import * as authApi from '@/api/auth'
import type { TelegramLink, TelegramTestMessageType } from '@/types/api'

const TELEGRAM_TEST_OPTIONS: { value: TelegramTestMessageType; label: string }[] = [
  { value: 'test', label: 'Simple test' },
  { value: 'morning_digest', label: 'Morning check' },
  { value: 'trade_initiated', label: 'Trade initiated' },
  { value: 'order_placed', label: 'Order placed' },
  { value: 'order_rejected', label: 'Order rejected' },
  { value: 'square_off_failed', label: 'Square-off failed' },
  { value: 'custom', label: 'Custom message' },
]

export default function ProfilePage() {
  const { hasHydrated, user } = useAuth()
  const { toast } = useToast()
  const setUser = useAuthStore((s) => s.setUser)
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [link, setLink] = useState<TelegramLink | null>(null)
  const [testType, setTestType] = useState<TelegramTestMessageType>('test')
  const [testMessage, setTestMessage] = useState('')

  useEffect(() => {
    if (!user) return
    setName(user.name)
    setMobile(user.mobile ?? '')
  }, [user])

  const saveProfile = useMutation({
    mutationFn: () => authApi.updateMe({
      name: name.trim(),
      mobile: mobile.trim() === '' ? null : mobile.trim(),
    }),
    onSuccess: (updated) => {
      setUser({ ...user!, ...updated, permissions: user?.permissions ?? [] })
      setLink(null)
      toast({ title: 'Profile saved' })
    },
    onError: (err: Error) => {
      toast({ variant: 'destructive', title: 'Could not save profile', description: err.message })
    },
  })

  const savePassword = useMutation({
    mutationFn: () => authApi.updateMe({
      current_password: currentPassword,
      password,
      password_confirmation: passwordConfirmation,
    }),
    onSuccess: () => {
      setCurrentPassword('')
      setPassword('')
      setPasswordConfirmation('')
      toast({ title: 'Password changed' })
    },
    onError: (err: Error) => {
      toast({ variant: 'destructive', title: 'Could not change password', description: err.message })
    },
  })

  const makeLink = useMutation({
    mutationFn: () => authApi.createOwnTelegramLink(),
    onSuccess: (created) => {
      setLink(created)
      toast({ title: 'Telegram link ready', description: 'It expires in 30 minutes.' })
    },
    onError: (err: Error) => {
      toast({ variant: 'destructive', title: 'Could not create the Telegram link', description: err.message })
    },
  })

  const sendTest = useMutation({
    mutationFn: () => authApi.sendOwnTelegramTest({
      type: testType,
      message: testType === 'custom' ? testMessage.trim() : undefined,
    }),
    onSuccess: () => {
      toast({ title: 'Telegram test sent' })
    },
    onError: (err: Error) => {
      toast({ variant: 'destructive', title: 'Could not send the Telegram test', description: err.message })
    },
  })

  if (!hasHydrated) {
    return <PageShell title="Profile" isLoading />
  }

  return (
    <PageShell title="Profile" description="Your name, password, and Telegram alerts">
      <form
        className="max-w-lg space-y-4 rounded-lg border border-border bg-card p-6"
        onSubmit={(event) => {
          event.preventDefault()
          saveProfile.mutate()
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="profile-name">Name</Label>
          <Input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-email">Email</Label>
          <Input id="profile-email" value={user?.email ?? ''} disabled />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-mobile">Mobile number</Label>
          <Input
            id="profile-mobile"
            value={mobile}
            onChange={(event) => setMobile(event.target.value)}
            placeholder="9876543210"
            autoComplete="tel"
          />
          <p className="text-xs text-muted-foreground">
            Saving a number does not send messages. Open the Telegram link and share that same number.
            {user?.telegram_linked ? ' Telegram is linked.' : ' Telegram is not linked yet.'}
          </p>
        </div>
        <Button type="submit" size="sm" disabled={saveProfile.isPending}>
          Save profile
        </Button>
      </form>

      <form
        className="mt-4 max-w-lg space-y-4 rounded-lg border border-border bg-card p-6"
        onSubmit={(event) => {
          event.preventDefault()
          savePassword.mutate()
        }}
      >
        <p className="text-sm font-medium">Change password</p>
        <div className="space-y-1.5">
          <Label htmlFor="current-password">Current password</Label>
          <Input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <Input
            id="confirm-password"
            type="password"
            value={passwordConfirmation}
            onChange={(event) => setPasswordConfirmation(event.target.value)}
            autoComplete="new-password"
          />
        </div>
        <Button type="submit" size="sm" disabled={savePassword.isPending || password.length < 8}>
          Change password
        </Button>
      </form>

      <div className="mt-4 max-w-lg space-y-3 rounded-lg border border-border bg-card p-6">
        <p className="text-sm font-medium">Telegram</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={makeLink.isPending || !user?.mobile || mobile.trim() !== (user.mobile ?? '')}
          onClick={() => makeLink.mutate()}
        >
          Generate Telegram link
        </Button>
        {link && (
          <p className="text-sm">
            {link.url ? (
              <a href={link.url} className="text-primary underline-offset-2 hover:underline" target="_blank" rel="noreferrer">
                {link.url}
              </a>
            ) : (
              <span className="text-muted-foreground">Set TELEGRAM_BOT_USERNAME on the API, then generate the link again.</span>
            )}
          </p>
        )}
        <Select
          id="own-telegram-test-type"
          label="Test message"
          value={testType}
          options={TELEGRAM_TEST_OPTIONS}
          disabled={!user?.telegram_linked || sendTest.isPending}
          onChange={(event) => setTestType(event.target.value as TelegramTestMessageType)}
        />
        {testType === 'custom' && (
          <textarea
            value={testMessage}
            onChange={(event) => setTestMessage(event.target.value)}
            maxLength={4096}
            rows={3}
            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            placeholder="Type the message to send"
          />
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!user?.telegram_linked || sendTest.isPending || (testType === 'custom' && testMessage.trim() === '')}
          onClick={() => sendTest.mutate()}
        >
          Send test message
        </Button>
      </div>
    </PageShell>
  )
}
