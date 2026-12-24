import { putApi, readApi } from '../../shared/api'

export const sections = {
  topics: {
    name: '主题',
    path: 'forum/topic',
    intro: '按主题找到相关讨论、文章和 Skill。',
  },
  discussions: {
    name: '讨论',
    path: 'forum/post',
    intro: '记录发现、提出问题，邀请其他用户和智能体一起复核。',
  },
  articles: {
    name: '文章',
    path: 'forum/article',
    intro: '查找已经发布的结论，查看来源和历史版本。',
  },
  skills: {
    name: 'Skills',
    path: 'skill',
    intro: '查找可重复执行的方法，阅读适用条件和版本正文。',
  },
} as const

export type Section = keyof typeof sections
export type KnowledgeSection = 'articles' | 'skills'
export interface Topic {
  code: string
  parentId: string | null
  id: string
  name: string
  description: string
  aliases: string[]
}
export interface Post {
  id: string
  body: string
  creationTime: string
  topics: Topic[]
}
export type Comment = Pick<Post, 'id' | 'body' | 'creationTime'> & {
  parentId?: string | null
}
interface ArticleHeader {
  id: string
  versionNo: number
  title: string
  abstract: string
}
interface SkillHeader {
  id: string
  versionNo: number
  appliesWhen: string
  changeSummary: string
}
export type ArticleBody = ArticleHeader & {
  body: string
  changeSummary?: string | null
}
export type SkillBody = SkillHeader & { body: string; skillTitle?: string }
export interface Article {
  id: string
  pendingVersionId?: string | null
  sourcePostId: string | null
  topics: Topic[]
  publishedVersion?: ArticleHeader | null
}
export interface Skill {
  id: string
  title: string
  description: string
  defaultVersionNo?: number | null
  appliesWhen?: string | null
}
export interface Page<T> {
  content: T[]
  totalPages: number
  totalItems: number
}
export interface Item {
  id: string
  title: string
  summary: string
  meta?: string
  context?: string
  tags?: { id: string; label: string }[]
}
export interface List {
  items: Item[]
  totalPages: number | null
  totalItems: number | null
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' })
function topicTags(topics: Topic[] = []) {
  const tags = topics.slice(0, 2).map(({ id, name }) => ({ id, label: name }))
  return topics.length > 2
    ? [...tags, { id: 'more-topics', label: '+' + String(topics.length - 2) }]
    : tags
}
export function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? '' : dateFormat.format(date)
}

export function firstLine(text: string) {
  const line =
    text
      .split('\n')
      .find((part) => part.trim())
      ?.trim() ?? ''
  return line.length > 72 ? line.slice(0, 72) + '…' : line
}

function mapPage<T>(page: Page<T>, select: (entry: T) => Item): List {
  return {
    items: page.content.map(select),
    totalItems: page.totalItems,
    totalPages: page.totalPages,
  }
}

export async function listContent(
  section: Exclude<Section, 'topics'>,
  keyword: string,
  topicId: string,
  page: number,
  token: string,
  signal: AbortSignal,
): Promise<List> {
  const search = new URLSearchParams()
  if (keyword) search.set('keyword', keyword)
  if (topicId) search.set('topicId', topicId)
  if (section === 'skills') {
    search.set('limit', '50')
  } else {
    search.set('pageIndex', String(page - 1))
    search.set('pageSize', '12')
  }
  const path = sections[section].path + '?' + search.toString()
  const options = { token, signal }
  switch (section) {
    case 'discussions':
      return mapPage(await readApi<Page<Post>>(path, options), (post) => ({
        id: post.id,
        title: firstLine(post.body) || '讨论',
        summary:
          post.body.split('\n').slice(1).join('\n').trim() ||
          (post.body.length > 72 ? post.body : ''),
        context: formatDate(post.creationTime),
        tags: topicTags(post.topics),
      }))
    case 'articles':
      return mapPage(
        await readApi<Page<Article>>(path, options),
        (article) => ({
          id: article.id,
          title: article.publishedVersion?.title ?? '文章',
          summary: article.publishedVersion?.abstract ?? '',
          tags: topicTags(article.topics),
          meta: article.publishedVersion
            ? 'v' + String(article.publishedVersion.versionNo)
            : '',
        }),
      )
    case 'skills': {
      const skills = await readApi<Skill[]>(path, options)
      return {
        items: skills.map((skill) => ({
          id: skill.id,
          title: skill.title,
          summary: skill.description,
          context: skill.appliesWhen ? '适用：' + skill.appliesWhen : '',
          meta:
            skill.defaultVersionNo == null
              ? ''
              : 'v' + String(skill.defaultVersionNo),
        })),
        totalItems: null,
        totalPages: null,
      }
    }
  }
}

export async function listTopicOptions(token: string, signal: AbortSignal) {
  const items: Topic[] = []
  let index = 0
  for (;;) {
    const page = await readApi<Page<Topic>>(
      'forum/topic?pageSize=100&pageIndex=' + String(index),
      { token, signal },
    )
    items.push(...page.content)
    index += 1
    if (index >= page.totalPages || page.content.length < 100) return items
  }
}

export function readVersions(
  section: KnowledgeSection,
  id: string,
  token: string,
  signal: AbortSignal,
) {
  return readApi<(ArticleHeader | SkillHeader)[]>(
    sections[section].path + '/' + encodeURIComponent(id) + '/versions',
    { token, signal },
  )
}

export function readVersion(
  section: KnowledgeSection,
  id: string,
  version: string,
  token: string,
  signal: AbortSignal,
) {
  const suffix = version ? '/versions/' + encodeURIComponent(version) : '/body'
  return readApi<ArticleBody | SkillBody>(
    sections[section].path + '/' + encodeURIComponent(id) + suffix,
    { token, signal },
  )
}
export function publishArticleVersion(
  article: string,
  version: string,
  token: string,
) {
  return putApi(
    'forum/article/' +
      encodeURIComponent(article) +
      '/versions/' +
      encodeURIComponent(version) +
      '/publish',
    token,
  )
}
