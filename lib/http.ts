export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export function error(message: string, status = 400): Response {
  return json({ error: message }, status);
}

export async function readJson(request: Request, maxBytes = 1_000_000): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > maxBytes) {
    throw new Error("Payload too large");
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    throw new Error("Payload too large");
  }
  if (!text) return {};
  return JSON.parse(text) as unknown;
}
