import type { ActionState, FieldErrors } from './types.js'

export function actionResult<T>(values: Partial<T>, errors?: FieldErrors<T>): ActionState<T> {
  return {
    values,
    errors: errors ?? {},
  }
}
