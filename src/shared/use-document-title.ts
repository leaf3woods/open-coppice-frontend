import { useEffect } from 'react'

export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    const previous = document.title
    document.title = title ? `${title} · Open Coppice` : 'Open Coppice'
    return () => {
      document.title = previous
    }
  }, [title])
}
