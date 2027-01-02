'use client'

import { routes } from '../routing/routes'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  confirmEmail,
  forgotPassword,
  problemDetail,
  resetPassword,
  resendConfirmation,
} from '../api/client'
import { NextBrandLockup } from '../brand/NextBrandLockup'
import { useT } from '../i18n'
import { Button } from '../ui/button'
import { fieldClass } from '../ui/field'

function VerifyShell({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas px-6 py-10 text-ink">
      <div className="mb-10">
        <NextBrandLockup to={routes.login} />
      </div>
      <main id="main" className="mx-auto w-full max-w-md space-y-4 rounded-2xl bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {children}
      </main>
    </div>
  )
}

export function ConfirmPage() {
  const searchParams = useSearchParams()
  const { t } = useT()
  const email = searchParams.get('email') ?? ''
  const token = searchParams.get('token') ?? ''
  const [status, setStatus] = useState<'pending' | 'ok' | 'error'>('pending')
  const [resent, setResent] = useState(false)
  const [resendError, setResendError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function run() {
      try {
        await confirmEmail({ email, token })
        if (!cancelled) setStatus('ok')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }
    if (email && token) {
      void run()
    } else {
      setStatus('error')
    }
    return () => {
      cancelled = true
    }
  }, [email, token])

  return (
    <VerifyShell title={t('verify.confirmTitle')}>
      {status === 'pending' ? <p className="text-sm text-muted">{t('verify.confirming')}</p> : null}
      {status === 'ok' ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">{t('verify.confirmed')}</p>
          <Link
            className="inline-block font-semibold text-primary-ink no-underline hover:underline"
            href={routes.login}
          >
            {t('verify.goLogin')}
          </Link>
        </div>
      ) : null}
      {status === 'error' ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-error-ink">
            {t('verify.linkInvalid')}
          </p>
          {resent ? (
            <p className="text-sm text-muted">{t('verify.linkSent')}</p>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setResendError(null)
                void resendConfirmation(email || '')
                  .then(() => setResent(true))
                  .catch((err) => setResendError(problemDetail(err, t)))
              }}
              disabled={!email}
            >
              {t('verify.resend')}
            </Button>
          )}
          {resendError ? <p role="alert" className="text-sm text-error-ink">{resendError}</p> : null}
        </div>
      ) : null}
    </VerifyShell>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const { t } = useT()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await forgotPassword(email)
      setSent(true)
    } catch (err) {
      setError(problemDetail(err, t))
    } finally {
      setPending(false)
    }
  }

  return (
    <VerifyShell title={t('verify.forgotTitle')}>
      {sent ? (
        <p className="text-sm text-muted">
          {t('verify.forgotSent')}
        </p>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          {error ? (
            <p role="alert" className="rounded-xl border border-error/20 bg-error/10 px-3 py-2 text-sm text-error-ink">
              {error}
            </p>
          ) : null}
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">{t('verify.emailLabel')}</span>
            <input
              className={fieldClass}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? t('verify.sending') : t('verify.resetSubmit')}
          </Button>
        </form>
      )}
    </VerifyShell>
  )
}

export function ResetPasswordPage() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const token = searchParams.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const { t } = useT()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await resetPassword({ email, token, newPassword: password })
      setDone(true)
    } catch (err) {
      setError(problemDetail(err, t))
    } finally {
      setPending(false)
    }
  }

  return (
    <VerifyShell title={t('verify.resetTitle')}>
      {!email || !token ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-error-ink">
            {t('verify.linkInvalid')}
          </p>
          <Link
            className="inline-block font-semibold text-primary-ink no-underline hover:underline"
            href={routes.forgotPassword}
          >
            {t('verify.forgotTitle')}
          </Link>
        </div>
      ) : done ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">{t('verify.resetDone')}</p>
          <Link
            className="inline-block font-semibold text-primary-ink no-underline hover:underline"
            href={routes.login}
          >
            {t('verify.goLogin')}
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          {error ? (
            <p role="alert" className="rounded-xl border border-error/20 bg-error/10 px-3 py-2 text-sm text-error-ink">
              {error}
            </p>
          ) : null}
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">{t('verify.newPasswordLabel')}</span>
            <input
              className={fieldClass}
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? t('verify.saving') : t('verify.resetSubmit')}
          </Button>
        </form>
      )}
    </VerifyShell>
  )
}
