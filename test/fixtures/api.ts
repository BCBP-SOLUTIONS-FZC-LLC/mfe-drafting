import { mockApi } from '@bcbp-solutions-fzc-llc/frontend-sdk/testing'

type AsyncHandler = Response | ((req: Request) => Response | Promise<Response>)

/**
 * `mockApi` whose handlers may be async (the SDK awaits them; its `Handler` type says synchronous only).
 * Use it where a handler reads the request body.
 */
export const mockApiAsync = (routes: Record<string, AsyncHandler>): void => void mockApi(routes as never)
