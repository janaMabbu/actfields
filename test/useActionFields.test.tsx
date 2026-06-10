import { describe, it, expect, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import React from 'react'
import { useActionFields } from '../src/useActionFields.js'
import type { ActionState } from '../src/types.js'

type Fields = { email: string; password: string }

const emptyInitial: ActionState<Fields> = { values: {}, errors: {} }

type Result = ReturnType<typeof useActionFields<Fields>>

function assertCaptured(v: Result | undefined): Result {
  if (v === undefined) throw new Error('onResult was never called')
  return v
}

// Helper component that exposes result via a callback
function TestForm({
  action,
  initial,
  onResult,
}: {
  action: (prev: ActionState<Fields>, fd: FormData) => Promise<ActionState<Fields>>
  initial: ActionState<Fields>
  onResult: (r: Result) => void
}) {
  const result = useActionFields(action, initial)
  onResult(result)
  return (
    <form action={result.formAction} data-testid="form">
      <input data-testid="email" {...result.fields.email} />
      <input data-testid="password" {...result.fields.password} />
      <button type="submit" disabled={result.pending}>
        Submit
      </button>
    </form>
  )
}

describe('useActionFields', () => {
  it('returns field helpers with name and no error initially', () => {
    let captured: Result | undefined

    const action = vi.fn().mockResolvedValue(emptyInitial)
    render(
      <TestForm
        action={action}
        initial={emptyInitial}
        onResult={(r) => {
          captured = r
        }}
      />,
    )

    const c = assertCaptured(captured)
    expect(c.fields.email.name).toBe('email')
    expect(c.fields.email.error).toBeUndefined()
    expect(c.fields.email['aria-invalid']).toBeUndefined()
    expect(c.fields.email['aria-describedby']).toBeUndefined()
    expect(c.fields.password.name).toBe('password')
  })

  it('sets error, aria-invalid, and aria-describedby when errors present', () => {
    const initial: ActionState<Fields> = {
      values: { email: 'bad' },
      errors: { email: 'Invalid email' },
    }
    let captured: Result | undefined

    render(
      <TestForm
        action={vi.fn().mockResolvedValue(emptyInitial)}
        initial={initial}
        onResult={(r) => {
          captured = r
        }}
      />,
    )

    const c = assertCaptured(captured)
    expect(c.fields.email.error).toBe('Invalid email')
    expect(c.fields.email['aria-invalid']).toBe(true)
    expect(c.fields.email['aria-describedby']).toBe('email-error')
  })

  it('returns first error string when error is an array', () => {
    const initial: ActionState<Fields> = {
      values: {},
      errors: { email: ['Must be an email', 'Too short'] },
    }
    let captured: Result | undefined

    render(
      <TestForm
        action={vi.fn().mockResolvedValue(emptyInitial)}
        initial={initial}
        onResult={(r) => {
          captured = r
        }}
      />,
    )

    expect(assertCaptured(captured).fields.email.error).toBe('Must be an email')
  })

  it('preserves defaultValue from state.values', () => {
    const initial: ActionState<Fields> = {
      values: { email: 'user@example.com', password: 'hunter2' },
      errors: {},
    }
    let captured: Result | undefined

    render(
      <TestForm
        action={vi.fn().mockResolvedValue(emptyInitial)}
        initial={initial}
        onResult={(r) => {
          captured = r
        }}
      />,
    )

    const c = assertCaptured(captured)
    expect(c.fields.email.defaultValue).toBe('user@example.com')
    expect(c.fields.password.defaultValue).toBe('hunter2')
  })

  it('clears errors after successful action', async () => {
    const initial: ActionState<Fields> = {
      values: {},
      errors: { email: 'Required' },
    }
    const successState: ActionState<Fields> = {
      values: { email: 'ok@ok.com', password: 'goodpass' },
      errors: {},
    }

    let captured: Result | undefined
    const action = vi.fn().mockResolvedValue(successState)

    const { getByTestId } = render(
      <TestForm
        action={action}
        initial={initial}
        onResult={(r) => {
          captured = r
        }}
      />,
    )

    // Initially has error
    expect(assertCaptured(captured).fields.email.error).toBe('Required')

    // Submit form
    const form = getByTestId('form') as HTMLFormElement
    await act(async () => {
      form.requestSubmit()
    })

    // After submit with successful response, errors should clear
    expect(assertCaptured(captured).fields.email.error).toBeUndefined()
  })

  it('pending is false initially', () => {
    let captured: Result | undefined
    render(
      <TestForm
        action={vi.fn().mockResolvedValue(emptyInitial)}
        initial={emptyInitial}
        onResult={(r) => {
          captured = r
        }}
      />,
    )
    expect(assertCaptured(captured).pending).toBe(false)
  })

  it('renders without error — no aria attributes when no error', () => {
    render(
      <TestForm
        action={vi.fn().mockResolvedValue(emptyInitial)}
        initial={emptyInitial}
        onResult={() => undefined}
      />,
    )
    const emailInput = screen.getByTestId('email')
    expect(emailInput).not.toHaveAttribute('aria-invalid')
    expect(emailInput).not.toHaveAttribute('aria-describedby')
  })

  it('renders aria attributes on input when error present', () => {
    const initial: ActionState<Fields> = {
      values: {},
      errors: { email: 'Bad email' },
    }
    render(
      <TestForm
        action={vi.fn().mockResolvedValue(emptyInitial)}
        initial={initial}
        onResult={() => undefined}
      />,
    )
    const emailInput = screen.getByTestId('email')
    expect(emailInput).toHaveAttribute('aria-invalid', 'true')
    expect(emailInput).toHaveAttribute('aria-describedby', 'email-error')
  })
})
