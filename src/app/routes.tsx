import type { RouteObject } from 'react-router'
import { HomePage } from '../features/home/home-page'
import { RequireSession } from '../features/session/require-session'
import { AppLayout } from './app-layout'
import { NotFoundPage, RouteErrorPage, RouteLoading } from './route-errors'

export const routes: RouteObject[] = [
  {
    Component: AppLayout,
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: RouteLoading,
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
          {
            path: 'teams',
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('../features/teams/teams-page'))
                    .TeamsPage,
                }),
              },
              {
                path: 'new',
                lazy: async () => ({
                  Component: (await import('../features/teams/teams-page'))
                    .NewTeamPage,
                }),
              },
              {
                path: ':teamId',
                lazy: async () => ({
                  Component: (await import('../features/teams/team-page'))
                    .TeamPage,
                }),
              },
              {
                path: ':teamId/agents/new',
                lazy: async () => ({
                  Component: (await import('../features/teams/team-agent-page'))
                    .NewTeamAgentPage,
                }),
              },
              {
                path: ':teamId/agents/:agentId',
                lazy: async () => ({
                  Component: (await import('../features/teams/team-agent-page'))
                    .TeamAgentPage,
                }),
              },
            ],
          },
          ...(['topics', 'discussions', 'articles', 'skills'] as const).map(
            (section) => ({
              path: section,
              lazy: async () => {
                const { LibraryPage } =
                  await import('../features/library/library-page')
                return {
                  Component: () => (
                    <LibraryPage key={section} section={section} />
                  ),
                }
              },
            }),
          ),
          {
            path: 'discussions/new',
            lazy: async () => ({
              Component: (
                await import('../features/discussions/discussion-page')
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
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

if (import.meta.env.DEV) {
  routes.unshift({
    path: 'lab',
    HydrateFallback: RouteLoading,
    lazy: async () => ({
      Component: (await import('../features/lab/understory-lab')).UnderstoryLab,
    }),
  })
  routes.unshift({
    path: 'components',
    HydrateFallback: RouteLoading,
    lazy: async () => ({
      Component: (await import('../features/preview/preview-page')).PreviewPage,
    }),
  })
}
