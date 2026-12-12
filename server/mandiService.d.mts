export function handleMandiRequest(
  request: Request,
  apiKey: string | undefined,
  fetcher?: typeof fetch,
): Promise<Response>;
