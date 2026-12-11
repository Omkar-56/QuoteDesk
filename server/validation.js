export const styles = ["Mailer box", "Folding carton", "Shipping box"];
export const day = (offset) =>
  new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
export const validDay = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);
export const integer = (v, max) => Number.isInteger(v) && v > 0 && v <= max;
export function validateRequest(r) {
  if (!r || typeof r !== "object") return "Enter request details.";
  if (!styles.includes(r.style)) return "Choose a box style.";
  if (!integer(r.quantity, 1000000))
    return "Enter a quantity between 1 and 1,000,000.";
  if (!["length", "width", "height"].every((k) => integer(r[k], 3000)))
    return "Dimensions must be whole millimetres between 1 and 3,000.";
  if (!validDay(r.deadline) || r.deadline < day(0))
    return "Choose today or a future delivery date (UTC).";
  if (
    typeof r.company !== "string" ||
    !r.company.trim() ||
    r.company.length > 100
  )
    return "Enter a company name of up to 100 characters.";
  if (
    typeof r.email !== "string" ||
    r.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)
  )
    return "Enter a valid contact email.";
  if (typeof r.notes !== "string" || r.notes.length > 1500)
    return "Keep print requirements under 1,500 characters.";
}
