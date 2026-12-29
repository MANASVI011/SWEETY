export async function api(path: string, method = "GET", data = {}) {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(data),
  }).catch(() => {
    throw Error("Connection failed. Please try again.");
  });
  if (response.status === 401 && !path.startsWith("auth/"))
    window.dispatchEvent(new Event("session-expired"));
  const body = await response.json().catch(() => {
    throw Error("Server unavailable. Please try again.");
  });
  if (!response.ok) throw Error(body.error || "Please try again.");
  return body;
}
