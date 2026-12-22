// The one way client code talks to the server. Throws on any failure, so a
// save can never look successful when it wasn't.

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      ...(body !== undefined
        ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
        : {}),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }

  if (res.status === 401) throw new Error("You've been signed out. Sign in again in another tab, then retry.");
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    const detail = typeof data?.error === "string" && data.error.length < 160 ? data.error : null;
    throw new Error(detail ?? "Something went wrong on the server. Please try again.");
  }
  return data as T;
}

export const api = {
  get: <T>(url: string) => request<T>("GET", url),
  post: <T>(url: string, body: unknown) => request<T>("POST", url, body),
  patch: <T>(url: string, body: unknown) => request<T>("PATCH", url, body),
  delete: (url: string) => request<void>("DELETE", url),
};

export const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong. Please try again.";
