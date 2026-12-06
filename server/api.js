export const styles = ["Mailer box", "Folding carton", "Shipping box"];
const day = (offset) =>
  new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const validDay = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);
const integer = (v, max) => Number.isInteger(v) && v > 0 && v <= max;
function validate(r) {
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
const insert =
  "INSERT INTO requests (id,workspace,company,email,style,quantity,length,width,height,deadline,notes,sample,created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)";
function values(owner, r, sample = 0) {
  return [
    crypto.randomUUID(),
    owner,
    r.company.trim(),
    r.email.trim(),
    r.style,
    r.quantity,
    r.length,
    r.width,
    r.height,
    r.deadline,
    r.notes.trim(),
    sample,
    new Date().toISOString(),
  ];
}
export async function api(request, db) {
  const path = new URL(request.url).pathname,
    method = request.method;
  const headers = { "Cache-Control": "no-store" };
  const reply = (body, status = 200) =>
    Response.json(body, { status, headers });
  const token = /(?:^|; )qd_session=([a-f0-9-]{36})(?:;|$)/.exec(
    request.headers.get("cookie") || "",
  )?.[1];
  if (
    method !== "GET" &&
    request.headers.get("origin") &&
    request.headers.get("origin") !== new URL(request.url).origin
  )
    return reply({ error: "Origin mismatch." }, 403);
  if (!token && !(method === "GET" && path === "/api/requests"))
    return reply({ error: "Open the workspace first." }, 401);
  const session = token || crypto.randomUUID();
  const owner = Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(session)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  if (!token) {
    const samples = ["Moss Studio", "Northline Goods", "Paper Finch"].map(
      (company, i) => ({
        company,
        email: "buyer@example.com",
        style: styles[i],
        quantity: [500, 1200, 800][i],
        length: 240,
        width: 160,
        height: 80,
        deadline: day(12 + i * 4),
        notes: "Single-colour exterior print.",
      }),
    );
    await db.batch(samples.map((r) => [insert, values(owner, r, 1)]));
    headers["Set-Cookie"] =
      "qd_session=" +
      session +
      "; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000" +
      (new URL(request.url).protocol === "https:" ? "; Secure" : "");
  }
  if (method === "GET" && path === "/api/requests") {
    const rows = await db.query(
      "SELECT r.id,r.company,r.email,r.style,r.quantity,r.length,r.width,r.height,r.deadline,r.notes,r.sample,q.cents,q.followup,COALESCE(q.status,'New') AS status FROM requests r LEFT JOIN quotes q ON q.request_id=r.id WHERE workspace=? ORDER BY created DESC,r.id",
      [owner],
    );
    return reply(rows);
  }
  let data;
  try {
    data = await request.json();
  } catch {
    return reply({ error: "Send a JSON object." }, 400);
  }
  if (method === "POST" && path === "/api/requests") {
    const error = validate(data);
    if (error) return reply({ error }, 422);
    const row = values(owner, data);
    await db.query(insert, row);
    return reply({ id: row[0] }, 201);
  }
  const match = /^\/api\/requests\/([a-f0-9-]{36})\/quote$/.exec(path);
  if (method === "PUT" && match) {
    if (
      !data ||
      !integer(data.cents, 2000000000) ||
      !validDay(data.followup) ||
      !["Quoted", "Won", "Lost"].includes(data.status)
    )
      return reply(
        {
          error:
            "Enter a positive quote total, follow-up date and valid status.",
        },
        422,
      );
    const rows = await db.query(
      "INSERT INTO quotes(request_id,cents,followup,status) SELECT id,?,?,? FROM requests WHERE id=? AND workspace=? ON CONFLICT(request_id) DO UPDATE SET cents=excluded.cents,followup=excluded.followup,status=excluded.status RETURNING request_id",
      [data.cents, data.followup, data.status, match[1], owner],
    );
    return rows.length
      ? reply({ saved: true })
      : reply({ error: "Request not found." }, 404);
  }
  return reply({ error: "Route not found." }, 404);
}
