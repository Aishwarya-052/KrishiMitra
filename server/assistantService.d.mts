type AssistantMessage = { role: "user" | "assistant"; text: string };

export function handleAssistantRequest(request: Request, apiKey?: string): Promise<Response>;
