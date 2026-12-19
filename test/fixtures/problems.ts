/** An RFC 9457 problem response as R&G writes it: the SDK reads `errorCode` from the body. */
export function problemResponse(status: number, errorCode: string, extra: Record<string, unknown> = {}): Response {
  return new Response(JSON.stringify({ type: `https://errors.example/${errorCode.toLowerCase()}`, title: errorCode, status, errorCode, ...extra }), {
    status,
    headers: { 'content-type': 'application/problem+json' },
  })
}
