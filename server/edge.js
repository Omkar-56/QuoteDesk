// Supabase starts the same Express app using its built-in database secret.
import pg from "npm:pg@8.16.3";
import { createApp } from "./api.js";
const db = new pg.Pool({ connectionString: Deno.env.get("SUPABASE_DB_URL"), max: 1 });
createApp(db, { secureCookies: true }).listen(8000);
