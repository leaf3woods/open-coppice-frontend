export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface ApiOptions {
  token?: string
  signal?: AbortSignal
  body?: object
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function failure(status: number, payload: unknown, token?: string) {
  if (status === 401 && token)
    window.dispatchEvent(new CustomEvent('coppice:expired', { detail: token }))
  const info =
    isObject(payload) && typeof payload.info === 'string' ? payload.info : ''
  if (status === 401)
    return new ApiError(status, '登录状态已失效，请重新登录。')
  if (status === 403)
    return new ApiError(status, '当前账号没有权限执行此操作。')
  if (status === 404)
    return new ApiError(status, '找不到此内容，或你没有阅读权限。')
  if (status === 502 || status === 503 || status === 504) {
    return new ApiError(status, '暂时无法连接 Open Coppice 服务，请稍后重试。')
  }
  return new ApiError(status, info || '请求失败，请稍后重试。')
}

async function request(
  path: string,
  { token, signal, body, method }: ApiOptions,
) {
  const headers = new Headers({
    Accept: 'application/json',
    'Accept-Language': 'zh-CN',
  })
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (body) headers.set('Content-Type', 'application/json')

  const init: RequestInit = {
    headers,
    method: method ?? (body ? 'POST' : 'GET'),
  }
  if (signal) init.signal = signal
  if (body) init.body = JSON.stringify(body)
  try {
    return await fetch('/api/' + path, init)
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(0, '网络连接失败，请检查连接后重试。')
  }
}

export async function readApi<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const response = await request(path, options)
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) throw failure(response.status, payload, options.token)
  if (!isObject(payload) || typeof payload.status !== 'number') {
    throw new ApiError(502, '服务返回了无法读取的数据，请检查 API 配置。')
  }
  if (payload.status < 200 || payload.status >= 300)
    throw failure(payload.status, payload, options.token)
  if (!Object.hasOwn(payload, 'data') || payload.data == null) {
    throw new ApiError(502, '服务响应缺少所需数据。')
  }
  return payload.data as T
}

export async function postApi(path: string, token: string) {
  const response = await request(path, { token, method: 'POST' })
  if (!response.ok)
    throw failure(
      response.status,
      await response.json().catch(() => null),
      token,
    )
}

export async function deleteApi(path: string, token: string) {
  const response = await request(path, { token, method: 'DELETE' })
  if (response.status === 204) return
  if (!response.ok)
    throw failure(
      response.status,
      await response.json().catch(() => null),
      token,
    )
  throw new ApiError(502, '服务返回了异常的删除响应，请刷新页面核对结果。')
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : '发生了意外错误，请稍后重试。'
}

export async function putApi(path: string, token: string) {
  const response = await request(path, { token, method: 'PUT' })
  if (!response.ok)
    throw failure(
      response.status,
      await response.json().catch(() => null),
      token,
    )
}
