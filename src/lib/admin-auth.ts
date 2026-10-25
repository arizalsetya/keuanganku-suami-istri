import { createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

const COOKIE_NAME = 'admin_session'
const COOKIE_PATH = '/api'
const SESSION_DURATION_SECONDS = 8 * 60 * 60

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET
  return secret && secret.length >= 32 ? secret : null
}

function signSession(expiresAt: string, secret: string) {
  return createHmac('sha256', secret).update(expiresAt).digest('hex')
}

export function isAdminAuthenticated() {
  const secret = sessionSecret()
  const token = cookies().get(COOKIE_NAME)?.value
  if (!secret || !token) return false

  const [expiresAt, signature, ...extra] = token.split('.')
  const expires = Number(expiresAt)
  if (
    extra.length ||
    !Number.isSafeInteger(expires) ||
    expires <= Math.floor(Date.now() / 1000) ||
    !/^[a-f0-9]{64}$/.test(signature || '')
  ) {
    return false
  }

  const expected = Buffer.from(signSession(expiresAt, secret), 'hex')
  const actual = Buffer.from(signature, 'hex')
  return timingSafeEqual(actual, expected)
}

export function setAdminSessionCookie(response: NextResponse) {
  const secret = sessionSecret()
  if (!secret) return false

  const expiresAt = String(Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS)
  response.cookies.set(COOKIE_NAME, `${expiresAt}.${signSession(expiresAt, secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: COOKIE_PATH,
    maxAge: SESSION_DURATION_SECONDS,
  })
  return true
}

export function clearAdminSessionCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: COOKIE_PATH,
    maxAge: 0,
  })
}
