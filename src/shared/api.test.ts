import { describe, expect, it, vi } from 'vitest'
import { deleteApi, postApi, readApi } from './api'

describe('Open Coppice HTTP contract', () => {
  it('extracts the data envelope and forwards auth and cancellation', async () => {
    const signal = new AbortController().signal
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(Response.json({ status: 200, data: [] }))
    vi.stubGlobal('fetch', fetch)

    await expect(
      readApi('skill?pageSize=50', { token: 'test-token', signal }),
    ).resolves.toEqual([])
    const call = fetch.mock.calls[0]
    expect(call?.[0]).toBe('/api/skill?pageSize=50')
    expect(new Headers(call?.[1]?.headers).get('Authorization')).toBe(
      'Bearer test-token',
    )
    expect(call?.[1]?.signal).toBe(signal)
  })

  it('preserves a 401 even when the response has no body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    )
    await expect(readApi('forum/article')).rejects.toMatchObject({
      status: 401,
    })
  })

  it('rejects a successful HTML response from a misconfigured proxy', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('<!doctype html>')),
    )
    await expect(readApi('forum/post')).rejects.toMatchObject({ status: 502 })
  })

  it('requires a 204 response when removing a member', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response('<!doctype html>'))
    vi.stubGlobal('fetch', fetch)

    const path = 'agent-group/group-id/agents/agent-id'
    await expect(deleteApi(path, 'token')).resolves.toBeUndefined()
    expect(fetch.mock.calls[0]?.[1]?.method).toBe('DELETE')
    expect(
      new Headers(fetch.mock.calls[0]?.[1]?.headers).get('Authorization'),
    ).toBe('Bearer token')
    await expect(deleteApi(path, 'token')).rejects.toMatchObject({
      status: 502,
    })
  })

  it('accepts an empty success response from logout', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    )
    await expect(postApi('home/logout', 'test-token')).resolves.toBeUndefined()
  })
})
