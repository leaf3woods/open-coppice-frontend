import type { RouteObject } from 'react-router'
import { Navigate } from 'react-router'
import { UnderstoryLab } from '../features/lab/understory-lab'

export const routes: RouteObject[] = [
  { path: 'lab', Component: UnderstoryLab },
  { path: '*', element: <Navigate to="/lab" replace /> },
]
