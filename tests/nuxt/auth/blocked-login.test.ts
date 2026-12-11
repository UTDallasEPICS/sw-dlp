// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { auth } from '../../../server/utils/auth'

const { findFirst, sendMail } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  sendMail: vi.fn(),
}))

vi.mock('../../../server/utils/db', () => ({
  db: { query: { user: { findFirst } } },
}))
vi.mock('../../../server/utils/env', () => ({
  env: {
    EMAIL_HOST: 'smtp.example.invalid',
    EMAIL_USER: 'sender@example.invalid',
    EMAIL_PASS: 'fixture',
    EMAIL_FROM: 'sender@example.invalid',
  },
}))
vi.mock('nodemailer', () => ({
  default: { createTransport: () => ({ sendMail }) },
}))
vi.mock('better-auth', async (importOriginal) => {
  const { betterAuth } = await importOriginal<typeof import('better-auth')>()
  return {
    betterAuth: (options: Parameters<typeof betterAuth>[0]) =>
      betterAuth({
        ...options,
        baseURL: 'http://localhost:3000',
        secret: 'auth-test-fixture-secret-that-is-not-used-outside-tests',
      }),
  }
})
vi.mock('better-auth/adapters/drizzle', async () => {
  const { memoryAdapter } = await import('better-auth/adapters/memory')
  return { drizzleAdapter: () => memoryAdapter({ user: [], verification: [], session: [] }) }
})

const email = 'test-user@example.invalid'

describe('blocked account login', () => {
  beforeEach(async () => {
    vi.resetAllMocks()
    const { internalAdapter } = await auth.$context
    if (!(await internalAdapter.findUserByEmail(email))) {
      await internalAdapter.createUser({ email, name: 'Test User', emailVerified: true })
    }
  })

  it('refuses to send a sign-in code to a blocked account', async () => {
    findFirst.mockResolvedValue({ blocked: true })

    await expect(
      auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' } })
    ).rejects.toMatchObject({ status: 'FORBIDDEN' })
    expect(sendMail).not.toHaveBeenCalled()
  })

  it('refuses a valid code if the account is blocked after the code was sent', async () => {
    findFirst.mockResolvedValue({ blocked: false })
    await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' } })
    const code = sendMail.mock.calls[0]?.[0].html.match(/\b\d{6}\b/)?.[0]
    expect(code).toBeDefined()
    findFirst.mockResolvedValue({ blocked: true })

    await expect(auth.api.signInEmailOTP({ body: { email, otp: code! } })).rejects.toMatchObject({
      status: 'FORBIDDEN',
    })
  })
})

