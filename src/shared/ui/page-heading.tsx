import type { ReactNode } from 'react'

interface HeadingProps {
  title: string
  description?: string | null
  children?: ReactNode
}

export function PageHeading({ title, description, children }: HeadingProps) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  )
}
