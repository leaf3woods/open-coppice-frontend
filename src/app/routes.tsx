import type { RouteObject } from 'react-router'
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
          {
            path: 'conversations/:id?',
            lazy: async () => ({
              Component: (
                await import('../features/conversations/conversation-page')
              ).ConversationPage,
            }),
          },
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
            path: 'groups',
            lazy: async () => ({
              Component: (await import('../features/groups/groups-page'))
                .GroupsPage,
            }),
          },
          {
            path: 'members',
            lazy: async () => ({
              Component: (await import('../features/groups/members-page'))
                .MembersPage,
            }),
          },
          {
            path: 'account/devices',
            lazy: async () => ({
              Component: (await import('../features/groups/device-page'))
                .DevicePage,
            }),
          },
          {
            path: 'groups/new',
            lazy: async () => ({
              Component: (await import('../features/groups/groups-page'))
                .NewGroupPage,
            }),
          },
          {
            path: 'groups/:groupId',
            lazy: async () => ({
              Component: (await import('../features/groups/group-page'))
                .GroupPage,
            }),
          },
          {
            path: 'groups/:groupId/agents/:agentId',
            lazy: async () => ({
              Component: (await import('../features/groups/group-agent-page'))
                .GroupAgentPage,
            }),
          },
          {
            path: 'groups/:groupId/agents/:agentId/edit',
            lazy: async () => ({
              Component: (await import('../features/groups/group-agent-page'))
                .EditGroupAgentPage,
            }),
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
