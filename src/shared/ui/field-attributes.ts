export function describedBy(
  id: string,
  hint: string | undefined,
  error: string | undefined,
) {
  const parts = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(
    Boolean,
  )
  return parts.length > 0 ? parts.join(' ') : undefined
}
