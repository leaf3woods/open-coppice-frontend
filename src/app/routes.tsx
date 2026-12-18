import { Navigate, type RouteObject } from 'react-router'
import { AppLayout } from './app-layout'
import { NotFoundPage, RouteErrorPage } from './route-errors'
import { HomePage } from '../features/home/home-page'
import type { Section } from '../features/library/library-api'
import { RequireSession } from '../features/session/require-session'
import { SkeletonRows } from '../shared/ui/feedback'

const routeFallback = (
  <div className="oc-shell">
    <main className="oc-page-frame">
      <SkeletonRows label="正在加载页面…" rows={2} />
    </main>
  </div>
)

function libraryRoute(section: Section): RouteObject {
  return {
    path: section,
    lazy: async () => {
      const { LibraryPage } = await import('../features/library/library-page')
      return { element: <LibraryPage key={section} section={section} /> }
    },
  }
}

export const routes: RouteObject[] = [
  {
    path: 'lab',
    hydrateFallbackElement: routeFallback,
    lazy: async () => ({
      Component: (await import('../features/lab/understory-lab')).UnderstoryLab,
    }),
  },
  {
    Component: AppLayout,
    hydrateFallbackElement: routeFallback,
    ErrorBoundary: RouteErrorPage,
    children: [
      { index: true, Component: HomePage },
      {
        path: 'login',
        lazy: async () => ({
          Component: (await import('../features/session/account-page'))
            .LoginPage,
        }),
      },
      {
        path: 'register',
        lazy: async () => ({
          Component: (await import('../features/session/account-page'))
            .RegisterPage,
        }),
      },
      {
        Component: RequireSession,
        children: [
          libraryRoute('topics'),
          libraryRoute('discussions'),
          libraryRoute('articles'),
          libraryRoute('skills'),
          {
            path: 'discussions/new',
            lazy: async () => ({
              Component: (
                await import('../features/discussions/discussion-new-page')
              ).NewDiscussionPage,
            }),
          },
          {
            path: 'discussions/:id',
            lazy: async () => ({
              Component: (
                await import('../features/discussions/discussion-page')
              ).DiscussionPage,
            }),
          },
          {
            path: 'articles/:id',
            lazy: async () => ({
              Component: (await import('../features/library/knowledge-page'))
                .ArticlePage,
            }),
          },
          {
            path: 'skills/:id',
            lazy: async () => ({
              Component: (await import('../features/library/knowledge-page'))
                .SkillPage,
            }),
          },
          {
            path: 'teams',
            lazy: async () => ({
              Component: (await import('../features/teams/teams-page'))
                .TeamsPage,
            }),
          },
          {
            path: 'account/devices',
            lazy: async () => ({
              Component: (await import('../features/teams/device-page'))
                .DevicePage,
            }),
          },
          {
            path: 'teams/assistant',
            lazy: async () => ({
              Component: (await import('../features/teams/assistant-page'))
                .AssistantPage,
            }),
          },
          {
            path: 'teams/new',
            lazy: async () => ({
              Component: (await import('../features/teams/teams-page'))
                .NewTeamPage,
            }),
          },
          {
            path: 'teams/:teamId',
            lazy: async () => ({
              Component: (await import('../features/teams/team-page')).TeamPage,
            }),
          },
          {
            path: 'teams/:teamId/agents/new',
            lazy: async () => ({
              Component: (await import('../features/teams/team-agent-page'))
                .NewTeamAgentPage,
            }),
          },
          {
            path: 'teams/:teamId/agents/:agentId',
            lazy: async () => ({
              Component: (await import('../features/teams/team-agent-page'))
                .TeamAgentPage,
            }),
          },
          {
            path: 'teams/:teamId/agents/:agentId/edit',
            lazy: async () => ({
              Component: (await import('../features/teams/team-agent-page'))
                .EditTeamAgentPage,
            }),
          },
          {
            path: 'teams/devices',
            element: <Navigate to="/account/devices" replace />,
          },
          {
            path: 'teams/:teamId/agents/:agentId/access',
            element: <Navigate to="/account/devices" replace />,
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
