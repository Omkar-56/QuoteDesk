export async function tickets(path = "", data) {
  const response = await fetch("/api/tickets" + path, {
    method: data ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(
      result.error || "Could not load tickets. Please try again.",
    );
  return result;
}
export const ticketNumber = (id) => "#" + String(id).padStart(4, "0");
export const formatDate = (date) =>
  new Date(date).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
