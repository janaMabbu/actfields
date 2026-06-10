import { useActionState } from 'react'
import type { ActionState, FieldHelpers } from './types.js'

export function useActionFields<T extends object>(
  action: (prev: ActionState<T>, formData: FormData) => Promise<ActionState<T>>,
  initial: ActionState<T>,
): {
  state: ActionState<T>
  formAction: (formData: FormData) => void
  pending: boolean
  fields: { [K in keyof T]: FieldHelpers }
} {
  const [state, formAction, pending] = useActionState(action, initial)

  const fields = new Proxy({} as { [K in keyof T]: FieldHelpers }, {
    get(_target, key: string | symbol): FieldHelpers | undefined {
      if (typeof key !== 'string') return undefined

      const name = key as string & keyof T
      const rawError = state.errors[name]
      const error: string | undefined = Array.isArray(rawError)
        ? (rawError[0] as string | undefined)
        : rawError

      const rawValue = state.values[name]
      const defaultValue =
        rawValue === null || rawValue === undefined
          ? undefined
          : (rawValue as string | number)

      if (error !== undefined) {
        return {
          name,
          defaultValue,
          error,
          'aria-invalid': true,
          'aria-describedby': `${name}-error`,
        }
      }

      return {
        name,
        defaultValue,
      }
    },
  })

  return { state, formAction, pending, fields }
}
