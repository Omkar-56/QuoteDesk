export async function api(path, data) {
  const response = await fetch("/api" + path, {
    method: data ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 401 && path.startsWith("/tickets"))
    window.dispatchEvent(new Event("session-expired"));
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw Error(result.error || "Request failed. Please try again.");
  }
  return response.json();
}
export const tickets = (path = "", data) => api("/tickets" + path, data);
export const ticketNumber = (id) => "#" + String(id).padStart(4, "0");
export const formatDate = (date) =>
  new Date(date).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
