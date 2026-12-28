const SUPABASE_ORIGIN = "https://pszcmqzimwswmypbaxox.supabase.co";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "*");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    const incomingUrl = new URL(req.url, `http://${req.headers.host}`);
    const rawPath = incomingUrl.searchParams.get("path") || "";
    incomingUrl.searchParams.delete("path");

    const cleanPath = "/" + rawPath.replace(/^\/+/, "");
    const queryString = incomingUrl.searchParams.toString();
    const targetUrl = `${SUPABASE_ORIGIN}${cleanPath}${queryString ? `?${queryString}` : ""}`;

    const forwardHeaders = {};
    const allowed = [
      "apikey",
      "authorization",
      "content-type",
      "accept",
      "prefer",
      "range",
      "x-client-info",
      "x-upsert"
    ];

    for (const key of allowed) {
      if (req.headers[key]) {
        forwardHeaders[key] = req.headers[key];
      }
    }

    let bodyBuffer = undefined;
    if (req.method !== "GET" && req.method !== "HEAD") {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
      }
      if (chunks.length > 0) {
        bodyBuffer = Buffer.concat(chunks);
      }
    }

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: bodyBuffer
    });

    res.status(upstream.status);
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (!["content-encoding", "transfer-encoding", "connection"].includes(lower)) {
        res.setHeader(key, value);
      }
    });

    const arrayBuf = await upstream.arrayBuffer();
    return res.send(Buffer.from(arrayBuf));
  } catch (err) {
    return res.status(502).json({
      error: "Proxy connection failed",
      details: err?.message || String(err)
    });
  }
}

export const config = {
  api: {
    bodyParser: false
  }
};
