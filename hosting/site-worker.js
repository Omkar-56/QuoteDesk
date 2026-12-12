export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (
        request.method !== "GET" &&
        request.headers.get("origin") &&
        request.headers.get("origin") !== url.origin
      ) {
        return Response.json({ error: "Origin mismatch." }, { status: 403 });
      }
      const headers = new Headers({ "Content-Type": "application/json" });
      const session = request.headers
        .get("cookie")
        ?.match(/(?:^|; *)folio_session=([a-f0-9-]{36})(?:;|$)/)?.[1];
      if (session) headers.set("Cookie", "qd_session=" + session);
      const upstream = await fetch(
        "https://mjriqddcosrlfwndnlmt.supabase.co/functions/v1" + url.pathname,
        {
          method: request.method,
          headers,
          redirect: "manual",
          body:
            request.method === "GET" || request.method === "HEAD"
              ? undefined
              : request.body,
        },
      );
      const responseHeaders = new Headers({
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      const cookie = upstream.headers.get("set-cookie");
      const token = cookie?.match(/(?:^|, *)qd_session=([a-f0-9-]{36});/)?.[1];
      if (token)
        responseHeaders.set(
          "Set-Cookie",
          "folio_session=" +
            token +
            "; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=Lax",
        );
      if (/^qd_session=;/.test(cookie || ""))
        responseHeaders.set(
          "Set-Cookie",
          "folio_session=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax",
        );
      return new Response(upstream.body, {
        status: upstream.status,
        headers: responseHeaders,
      });
    }
    const key = url.pathname === "/" ? "/index.html" : url.pathname;
    if (!Object.hasOwn(assets, key))
      return new Response("Not found", { status: 404 });
    const mime = key.endsWith(".js")
      ? "application/javascript"
      : key.endsWith(".css")
        ? "text/css"
        : "text/html; charset=utf-8";
    return new Response(assets[key], { headers: { "Content-Type": mime } });
  },
};
