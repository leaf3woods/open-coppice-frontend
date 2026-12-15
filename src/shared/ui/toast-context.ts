import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'error' | 'undo'

export interface ToastInput {
  text: string
  tone?: ToastTone
  action?: { label: string; onClick: () => void }
}

export interface ToastMessage extends ToastInput {
  id: number
}

export interface ToastValue {
  notify: (input: ToastInput) => void
  toast: ToastMessage | null
  dismiss: () => void
}

export const ToastContext = createContext<ToastValue | null>(null)

export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error('ToastProvider is missing')
  return value
}
