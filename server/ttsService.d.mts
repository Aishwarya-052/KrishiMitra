export function handleTtsRequest(request: Request, fetchImpl?: typeof fetch): Promise<Response>;
export function splitTextIntoChunks(text: string, maxLength?: number): string[];
