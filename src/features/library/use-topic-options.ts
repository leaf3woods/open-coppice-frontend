import { useQuery } from '@tanstack/react-query'
import { topicTree } from '../../shared/topic-tree'
import { readApi } from '../../shared/api'
import { listTopicOptions, type Topic } from './library-api'

export function useTopicOptions(
  token: string,
  topicId: string,
  enabled = true,
) {
  const choices = useQuery({
    enabled,
    queryKey: ['workspace', 'topic-options'],
    queryFn: ({ signal }) => listTopicOptions(token, signal),
  })
  const topics = choices.data ?? []
  const tree = topicTree(topics)
  const missing =
    Boolean(topicId) && !topics.some((topic) => topic.id === topicId)
  const current = useQuery({
    enabled: enabled && missing && !choices.isPending,
    queryKey: ['workspace', 'topic', topicId],
    queryFn: ({ signal }) =>
      readApi<Topic>('forum/topic/' + encodeURIComponent(topicId), {
        token,
        signal,
      }),
  })
  return {
    options: [
      ...(missing
        ? [{ value: topicId, label: current.data?.name ?? '当前主题' }]
        : []),
      ...topics.map((topic) => ({
        value: topic.id,
        label: tree
          .path(topic)
          .map((node) => node.name)
          .join(' / '),
      })),
    ],
    error: choices.error ?? (missing ? current.error : null),
    retry: () => {
      void (choices.isError ? choices : current).refetch()
    },
  }
}
