/**
 * Integration test: full form with Zod validation.
 * Simulates the server action pattern using actionResult + useActionFields.
 */
import { describe, it, expect } from 'vitest'
import { render, screen, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { z } from 'zod'
import { useActionFields } from '../src/useActionFields.js'
import { actionResult } from '../src/actionResult.js'
import type { ActionState } from '../src/types.js'

const loginSchema = z.object({
  email: z.string().email('Must be a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
})

type LoginFields = z.infer<typeof loginSchema>

async function loginAction(
  _prev: ActionState<LoginFields>,
  formData: FormData,
): Promise<ActionState<LoginFields>> {
  const raw = Object.fromEntries(formData)
  const parsed = loginSchema.safeParse(raw)
  if (!parsed.success) {
    return actionResult(
      raw as Partial<LoginFields>,
      parsed.error.flatten().fieldErrors as Partial<Record<keyof LoginFields, string[]>>,
    )
  }
  return actionResult(parsed.data)
}

function LoginForm() {
  const { formAction, pending, fields, state } = useActionFields(loginAction, {
    values: {},
    errors: {},
  })

  return (
    <form action={formAction} data-testid="login-form">
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" data-testid="email-input" {...fields.email} />
        {fields.email.error && (
          <p id={fields.email['aria-describedby']} data-testid="email-error" role="alert">
            {fields.email.error}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          data-testid="password-input"
          {...fields.password}
        />
        {fields.password.error && (
          <p
            id={fields.password['aria-describedby']}
            data-testid="password-error"
            role="alert"
          >
            {fields.password.error}
          </p>
        )}
      </div>

      {state.formError && <p data-testid="form-error">{state.formError}</p>}

      <button type="submit" disabled={pending} data-testid="submit-btn">
        {pending ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  )
}

function submitForm() {
  const form = screen.getByTestId('login-form') as HTMLFormElement
  return act(async () => {
    fireEvent.submit(form)
  })
}

describe('Integration: LoginForm with Zod', () => {
  it('shows field errors when submitted empty', async () => {
    render(<LoginForm />)
    await submitForm()

    expect(await screen.findByTestId('email-error')).toBeInTheDocument()
    expect(await screen.findByTestId('password-error')).toBeInTheDocument()
  })

  it('shows email error for invalid email', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByTestId('email-input'), 'not-an-email')
    await user.type(screen.getByTestId('password-input'), 'short')
    await submitForm()

    const emailError = await screen.findByTestId('email-error')
    expect(emailError).toHaveTextContent('Must be a valid email')
  })

  it('shows password error when too short', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByTestId('email-input'), 'user@example.com')
    await user.type(screen.getByTestId('password-input'), 'short')
    await submitForm()

    const pwError = await screen.findByTestId('password-error')
    expect(pwError).toHaveTextContent('At least 8 characters')
  })

  it('clears errors on valid submission', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)

    // First submit with bad data
    await user.type(screen.getByTestId('email-input'), 'bad')
    await user.type(screen.getByTestId('password-input'), 'short')
    await submitForm()
    expect(await screen.findByTestId('email-error')).toBeInTheDocument()

    // Clear and submit with valid data
    await user.clear(screen.getByTestId('email-input'))
    await user.clear(screen.getByTestId('password-input'))
    await user.type(screen.getByTestId('email-input'), 'valid@example.com')
    await user.type(screen.getByTestId('password-input'), 'validpassword123')
    await submitForm()

    await new Promise<void>((r) => setTimeout(r, 50))
    expect(screen.queryByTestId('email-error')).not.toBeInTheDocument()
    expect(screen.queryByTestId('password-error')).not.toBeInTheDocument()
  })

  it('aria-describedby on error element matches field helper value', async () => {
    render(<LoginForm />)
    await submitForm()

    const emailInput = screen.getByTestId('email-input')
    const emailError = await screen.findByTestId('email-error')

    expect(emailInput).toHaveAttribute('aria-describedby', 'email-error')
    expect(emailError).toHaveAttribute('id', 'email-error')
  })

  it('submit button text reflects initial state', () => {
    render(<LoginForm />)
    expect(screen.getByTestId('submit-btn')).toHaveTextContent('Sign in')
    expect(screen.getByTestId('submit-btn')).not.toBeDisabled()
  })
})
