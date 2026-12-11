import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const configuredOrigins = (Deno.env.get("APP_ORIGIN") ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([
  ...configuredOrigins,
  "https://escutamissionaria.com.br",
  "https://www.escutamissionaria.com.br",
  "https://escuta-missionaria-git-feat-admin-a1ec57-brunoricardofotos-1782.vercel.app",
]);

function corsHeadersFor(req: Request) {
  const requestOrigin = req.headers.get("origin");
  const fallbackOrigin = configuredOrigins[0] ?? "https://www.escutamissionaria.com.br";
  const allowOrigin = requestOrigin && allowedOrigins.has(requestOrigin)
    ? requestOrigin
    : fallbackOrigin;

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
}

function reply(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeadersFor(req) });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeadersFor(req) });
  if (req.method !== "POST") return reply(req, 405, { error: "Metodo nao permitido." });

  try {
    const body = await req.json();
    const full_name = String(body.full_name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim() || null;
    const ministry_summary = String(body.ministry_summary ?? "").trim();
    const years = body.years_in_ministry === "" || body.years_in_ministry == null
      ? null : Number(body.years_in_ministry);
    const captchaToken = String(body.captcha_token ?? "");
    const privacyAccepted = body.privacy_accepted === true;

    if (full_name.length < 2 || full_name.length > 160) return reply(req, 400, { error: "Informe seu nome completo." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return reply(req, 400, { error: "Informe um e-mail valido." });
    if (ministry_summary.length < 10 || ministry_summary.length > 5000) return reply(req, 400, { error: "Descreva sua atuacao missionaria (10 a 5.000 caracteres)." });
    if (years !== null && (!Number.isInteger(years) || years < 0 || years > 80)) return reply(req, 400, { error: "Informe corretamente os anos de atuacao." });
    if (!privacyAccepted) return reply(req, 400, { error: "E necessario aceitar o Aviso de Privacidade." });
    if (!captchaToken) return reply(req, 400, { error: "Confirme a verificacao de seguranca." });

    const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!turnstileSecret || !supabaseUrl || !serviceKey) {
      console.error("Configuracao obrigatoria ausente.");
      return reply(req, 503, { error: "Formulario temporariamente indisponivel." });
    }

    const captchaResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: turnstileSecret, response: captchaToken }),
    });
    const captchaResult = await captchaResponse.json();
    if (!captchaResult.success) return reply(req, 400, { error: "Verificacao de seguranca invalida. Tente novamente." });

    const rateSalt = Deno.env.get("RATE_LIMIT_SALT");
    if (!rateSalt) {
      console.error("Segredo de rate limit ausente.");
      return reply(req, 503, { error: "Formulario temporariamente indisponivel." });
    }

    const digest = async (value: string) => {
      const bytes = new TextEncoder().encode(`${rateSalt}:${value}`);
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
    };

    const ip = req.headers.get("cf-connecting-ip")
      ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? "";
    const ipHash = ip ? await digest(ip) : null;
    const emailHash = await digest(email);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: attemptError } = await admin.from("registration_attempts").insert({
      ip_hash: ipHash,
      email_hash: emailHash,
    });
    if (attemptError) {
      console.error("Falha ao registrar tentativa de cadastro:", attemptError.code);
      return reply(req, 503, { error: "Formulario temporariamente indisponivel." });
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [emailRate, ipRate] = await Promise.all([
      admin.from("registration_attempts").select("id", { count: "exact", head: true })
        .eq("email_hash", emailHash).gte("created_at", since),
      ipHash
        ? admin.from("registration_attempts").select("id", { count: "exact", head: true })
            .eq("ip_hash", ipHash).gte("created_at", since)
        : Promise.resolve({ count: 0, error: null }),
    ]);
    if (emailRate.error || ipRate.error) {
      console.error("Falha ao verificar limite de cadastro.");
      return reply(req, 503, { error: "Formulario temporariamente indisponivel." });
    }

    if ((emailRate.count ?? 0) > 2 || (ipRate.count ?? 0) > 5) {
      return reply(req, 429, { error: "Limite de solicitacoes atingido. Tente novamente mais tarde." });
    }

    // Limpeza oportunista de hashes antigos; nenhum IP ou e-mail puro e armazenado.
    if (Math.random() < 0.02) {
      await admin.from("registration_attempts").delete()
        .lt("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
    }

    const { error } = await admin.from("registration_requests").insert({
      full_name, email, phone, ministry_summary, years_in_ministry: years,
      privacy_notice_version: "draft-1.0",
      privacy_accepted_at: new Date().toISOString(),
    });

    if (error) {
      if (error.code === "23505") {
        return reply(req, 202, { message: "Se os dados estiverem validos, sua solicitacao sera analisada. Evite enviar novamente." });
      }
      console.error("Falha ao registrar solicitacao:", error.code);
      return reply(req, 500, { error: "Nao foi possivel enviar sua solicitacao. Tente novamente mais tarde." });
    }

    return reply(req, 201, { message: "Solicitacao recebida. A equipe analisara seu cadastro." });
  } catch {
    return reply(req, 400, { error: "Nao foi possivel processar os dados enviados." });
  }
});
