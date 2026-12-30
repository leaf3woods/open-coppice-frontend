export function memberChatUrl(
  member: string,
  options: { id?: string; from?: string; page?: number; fresh?: boolean } = {},
) {
  const params = new URLSearchParams({ chat: member })
  if (options.id) params.set('chatId', options.id)
  if (options.from) params.set('chatFrom', options.from)
  if (options.page && options.page !== 1)
    params.set('chatPage', String(options.page))
  if (options.fresh) params.set('chatNew', '1')
  return '/members?' + params.toString()
}
