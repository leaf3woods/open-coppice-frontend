import type { RouteObject } from 'react-router'
import { AppLayout } from './app-layout'
import { NotFoundPage, RouteErrorPage } from './route-errors'
import { HomePage } from '../features/home/home-page'
import { LibraryPage } from '../features/library/library-page'
import { ArticlePage, SkillPage } from '../features/library/knowledge-page'
import { DiscussionPage } from '../features/discussions/discussion-page'
import { NewDiscussionPage } from '../features/discussions/discussion-new-page'
import { LoginPage, RegisterPage } from '../features/session/account-page'
import { RequireSession } from '../features/session/require-session'
import { NewTeamPage, TeamsPage } from '../features/teams/teams-page'
import { TeamPage } from '../features/teams/team-page'
import {
  NewTeamAgentPage,
  TeamAgentPage,
} from '../features/teams/team-agent-page'
import { UnderstoryLab } from '../features/lab/understory-lab'

export const routes: RouteObject[] = [
  { path: 'lab', Component: UnderstoryLab },
  {
    Component: AppLayout,
    ErrorBoundary: RouteErrorPage,
    children: [
      { index: true, Component: HomePage },
      { path: 'login', Component: LoginPage },
      { path: 'register', Component: RegisterPage },
      {
        Component: RequireSession,
        children: [
          { path: 'topics', element: <LibraryPage section="topics" /> },
          {
            path: 'discussions',
            element: <LibraryPage section="discussions" />,
          },
          { path: 'articles', element: <LibraryPage section="articles" /> },
          { path: 'skills', element: <LibraryPage section="skills" /> },
          { path: 'discussions/new', Component: NewDiscussionPage },
          { path: 'discussions/:id', Component: DiscussionPage },
          { path: 'articles/:id', Component: ArticlePage },
          { path: 'skills/:id', Component: SkillPage },
          { path: 'teams', Component: TeamsPage },
          { path: 'teams/new', Component: NewTeamPage },
          { path: 'teams/:teamId', Component: TeamPage },
          {
            path: 'teams/:teamId/agents/new',
            Component: NewTeamAgentPage,
          },
          {
            path: 'teams/:teamId/agents/:agentId',
            Component: TeamAgentPage,
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]
