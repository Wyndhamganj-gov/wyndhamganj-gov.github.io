export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "https://wyndhamganj-gov.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };
    const origin = request.headers.get("Origin");
    if (origin && origin !== "https://wyndhamganj-gov.github.io") {
      return new Response("Forbidden", { status: 403 });
    }
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST" || new URL(request.url).pathname !== "/support") {
      return new Response("Not found", { status: 404, headers: cors });
    }
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return new Response("Support endpoint is not configured", { status: 503, headers: cors });
    }

    let body;
    try { body = await request.json(); } catch {
      return new Response("Invalid JSON", { status: 400, headers: cors });
    }
    const clean = (v, max) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, max);
    const name = clean(body.name, 80);
    const email = clean(body.email, 120);
    const type = clean(body.type, 40);
    const message = clean(body.message, 2000);
    if (!name || !email || !type || !message) {
      return new Response("Missing required fields", { status: 400, headers: cors });
    }

    const text = [
      "Apna WDM — New Support Request",
      `Type: ${type}`,
      `Name: ${name}`,
      `Contact: ${email}`,
      "",
      message
    ].join("\n");

    const tg = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text })
    });
    if (!tg.ok) return new Response("Could not deliver request", { status: 502, headers: cors });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200, headers: { ...cors, "Content-Type": "application/json" }
    });
  }
};