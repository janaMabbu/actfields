export type FieldErrors<T> = Partial<Record<keyof T, string | string[]>>

export type ActionState<T> = {
  values: Partial<T>
  errors: FieldErrors<T>
  formError?: string
}

export type FieldHelpers = {
  name: string
  defaultValue: string | number | undefined
  error?: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}
