import { Buffer } from "node:buffer";
import { Router } from "express";
import {
  createHash,
  randomUUID,
  randomBytes,
  pbkdf2,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const deriveKey = promisify(pbkdf2);
const hashToken = (value) => createHash("sha256").update(value).digest("hex");
const passwordKey = (password, salt) =>
  deriveKey(password, salt, 600000, 32, "sha256");
const publicUser = ({ id, username, role }) => ({ id, username, role });

export function accountRoutes(db, secureCookies) {
  const router = Router();
  const cookie = {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies,
    path: "/",
  };

  router.use(async (req, res, next) => {
    const token = req.headers.cookie?.match(
      /(?:^|; *)qd_session=([a-f0-9-]{36})(?:;|$)/,
    )?.[1];
    if (token) {
      req.tokenHash = hashToken(token);
      const { rows } = await db.query(
        `SELECT a.id,a.username,a.role FROM store_sessions s
        JOIN store_accounts a ON a.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()`,
        [req.tokenHash],
      );
      req.user = rows[0];
    }
    next();
  });

  async function signIn(res, user) {
    const token = randomUUID();
    await db.query(
      "INSERT INTO store_sessions VALUES ($1,$2,now()+interval '7 days')",
      [hashToken(token), user.id],
    );
    res.cookie("qd_session", token, { ...cookie, maxAge: 7 * 86400000 });
    res.json(publicUser(user));
  }

  router.get("/session", (req, res) => res.json(req.user || null));
  router.post("/signup", async (req, res) => {
    const username = String(req.body?.username || "")
      .trim()
      .toLowerCase();
    const password = req.body?.password;
    if (
      !/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username) ||
      typeof password !== "string" ||
      password.length < 12 ||
      password.length > 128
    )
      return res
        .status(422)
        .json({
          error:
            "Use a 3–30 character username and a 12–128 character password.",
        });
    const salt = randomBytes(16).toString("hex");
    const key = await passwordKey(password, salt);
    const { rows } = await db.query(
      `INSERT INTO store_accounts(username,password_hash,salt) VALUES ($1,$2,$3)
      ON CONFLICT(username) DO NOTHING RETURNING id,username,role`,
      [username, key.toString("hex"), salt],
    );
    if (!rows.length)
      return res
        .status(409)
        .json({ error: "That username is taken. Choose another." });
    await signIn(res, rows[0]);
  });
  router.post("/login", async (req, res) => {
    const username = String(req.body?.username || "")
      .trim()
      .toLowerCase();
    const password = req.body?.password;
    const denied = () =>
      res.status(401).json({ error: "Username or password is incorrect." });
    if (typeof password !== "string" || password.length > 128) return denied();
    const {
      rows: [user],
    } = await db.query("SELECT * FROM store_accounts WHERE username=$1", [
      username,
    ]);
    if (
      user?.failures >= 10 &&
      Date.now() - new Date(user.last_failure).getTime() < 600000
    )
      return res
        .status(429)
        .json({ error: "Too many attempts. Try again in ten minutes." });
    const key = await passwordKey(
      password,
      user?.salt || "unregistered-store-account",
    );
    if (
      !user ||
      !timingSafeEqual(key, Buffer.from(user.password_hash, "hex"))
    ) {
      if (user)
        await db.query(
          `UPDATE store_accounts SET failures=CASE WHEN last_failure>now()-interval '10 minutes'
        THEN failures+1 ELSE 1 END,last_failure=now() WHERE id=$1`,
          [user.id],
        );
      return denied();
    }
    await db.query(
      "UPDATE store_accounts SET failures=0,last_failure=NULL WHERE id=$1",
      [user.id],
    );
    await signIn(res, user);
  });
  router.post("/logout", async (req, res) => {
    if (req.tokenHash)
      await db.query("DELETE FROM store_sessions WHERE token_hash=$1", [
        req.tokenHash,
      ]);
    res.clearCookie("qd_session", cookie);
    res.json({ ok: true });
  });
  return router;
}
