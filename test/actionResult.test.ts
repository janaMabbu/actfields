import { describe, it, expect } from 'vitest'
import { actionResult } from '../src/actionResult.js'

type LoginFields = { email: string; password: string }

describe('actionResult', () => {
  it('returns values with empty errors when no errors passed', () => {
    const result = actionResult<LoginFields>({ email: 'a@b.com' })
    expect(result.values).toEqual({ email: 'a@b.com' })
    expect(result.errors).toEqual({})
    expect(result.formError).toBeUndefined()
  })

  it('returns values and errors when errors passed', () => {
    const result = actionResult<LoginFields>(
      { email: 'bad' },
      { email: 'Invalid email', password: 'Too short' },
    )
    expect(result.values).toEqual({ email: 'bad' })
    expect(result.errors.email).toBe('Invalid email')
    expect(result.errors.password).toBe('Too short')
  })

  it('supports array errors', () => {
    const result = actionResult<LoginFields>(
      { email: 'bad' },
      { email: ['Invalid email', 'Must contain @'] },
    )
    expect(result.errors.email).toEqual(['Invalid email', 'Must contain @'])
  })

  it('supports partial values', () => {
    const result = actionResult<LoginFields>({})
    expect(result.values).toEqual({})
  })
})
