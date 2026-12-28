const SUPABASE_ORIGIN = "https://pszcmqzimwswmypbaxox.supabase.co";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    const rawPath = typeof req.query?.path === "string" ? req.query.path : "";
    const cleanPath = "/" + rawPath.replace(/^\/+/, "");

    const urlObj = new URL(req.url, "https://localhost");
    urlObj.searchParams.delete("path");
    const qs = urlObj.searchParams.toString();

    const targetUrl = `${SUPABASE_ORIGIN}${cleanPath}${qs ? `?${qs}` : ""}`;

    const headers = {};
    for (const k of ["apikey", "authorization", "content-type", "accept", "prefer", "range", "x-upsert"]) {
      if (req.headers[k]) headers[k] = req.headers[k];
    }

    const init = { method: req.method, headers };
    if (req.method !== "GET" && req.method !== "HEAD") {
      if (typeof req.body === "string" || Buffer.isBuffer(req.body)) {
        init.body = req.body;
      } else if (req.body && typeof req.body === "object") {
        init.body = JSON.stringify(req.body);
      }
    }

    const upstream = await fetch(targetUrl, init);
    const buf = Buffer.from(await upstream.arrayBuffer());

    res.status(upstream.status);
    const ct = upstream.headers.get("content-type");
    if (ct) res.setHeader("content-type", ct);

    return res.send(buf);
  } catch (err) {
    return res.status(502).json({
      error: "Proxy connection failed",
      details: err?.cause?.code || err?.message || String(err)
    });
  }
}
