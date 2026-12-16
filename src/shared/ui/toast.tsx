import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './icon'
import {
  ToastContext,
  type ToastInput,
  type ToastMessage,
} from './toast-context'
import { useToast } from './toast-context'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const sequence = useRef(0)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => {
      setToast(null)
    }, 3200)
    return () => {
      window.clearTimeout(timer)
    }
  }, [toast])

  function notify(input: ToastInput) {
    sequence.current += 1
    setToast({ ...input, id: sequence.current })
  }

  return (
    <ToastContext.Provider
      value={{
        notify,
        toast,
        dismiss: () => {
          setToast(null)
        },
      }}
    >
      {children}
    </ToastContext.Provider>
  )
}

export function ToastViewport() {
  const { toast, dismiss } = useToast()
  return (
    <div className="oc-toast-region" aria-live="polite" aria-atomic="true">
      {toast && (
        <div
          className="oc-toast"
          data-kind={toast.tone ?? 'success'}
          role={toast.tone === 'error' ? 'alert' : 'status'}
        >
          <span className="oc-toast__icon" aria-hidden="true">
            {toast.tone === 'error' && <Icon name="alert" size={14} />}
            {toast.tone === 'undo' && <span className="oc-toast__dot" />}
            {(toast.tone ?? 'success') === 'success' && (
              <Icon name="check" size={15} />
            )}
          </span>
          <span>{toast.text}</span>
          {toast.action && (
            <button
              className="oc-toast__action"
              type="button"
              onClick={() => {
                dismiss()
                toast.action?.onClick()
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
