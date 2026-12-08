import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const allowedOrigins = new Set([
  ...(Deno.env.get("APP_ORIGIN") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
  "https://escutamissionaria.com.br",
  "https://www.escutamissionaria.com.br",
  // Origem estável da branch Preview; allowlist exata, sem curingas.
  "https://escuta-missionaria-git-feat-admin-a1ec57-brunoricardofotos-1782.vercel.app",
]);

function corsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  return {
    ...(allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };
}

function reply(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return reply(req, 405, { error: "Método não permitido." });

  try {
    const origin = req.headers.get("Origin") ?? "";
    if (!allowedOrigins.has(origin)) return reply(req, 403, { error: "Origem não autorizada." });

    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return reply(req, 401, { error: "Autenticação necessária." });

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return reply(req, 503, { error: "Serviço indisponível." });

    const userClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) return reply(req, 401, { error: "Sessão inválida." });

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const actorId = userData.user.id;
    const { data: actor, error: actorError } = await admin
      .from("profiles").select("role,account_status").eq("id", actorId).maybeSingle();
    if (actorError || actor?.role !== "admin" || actor.account_status !== "active") {
      return reply(req, 403, { error: "Acesso restrito a administradores ativos." });
    }

    const body = await req.json();
    const action = String(body.action ?? "list");

    if (action === "list") {
      // Pagina perfis explicitamente: o limite padrão do PostgREST não pode
      // determinar quantas contas administrativas aparecem na tela.
      const profilePageSize = 1000;
      const profiles: Array<{
        id: string;
        full_name: string;
        account_status: "pending" | "active" | "suspended";
        created_at: string;
        missionaries: { id: string; country: string | null; state: string | null; city: string | null } | Array<{ id: string; country: string | null; state: string | null; city: string | null }> | null;
      }> = [];
      for (let offset = 0; ; offset += profilePageSize) {
        const { data: page, error } = await admin
          .from("profiles")
          .select("id,full_name,account_status,created_at,missionaries(id,country,state,city)")
          .eq("role", "missionary")
          .order("full_name", { ascending: true })
          .order("id", { ascending: true })
          .range(offset, offset + profilePageSize - 1);
        if (error || !page) {
          console.error("Falha ao paginar perfis:", error?.code);
          return reply(req, 500, { error: "Não foi possível carregar as contas." });
        }
        profiles.push(...page);
        if (page.length < profilePageSize) break;
      }

      const usersById = new Map<string, { email?: string }>();
      const authPageSize = 1000;
      const maxAuthPages = 100;
      let authPaginationComplete = false;
      for (let page = 1; page <= maxAuthPages; page += 1) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: authPageSize });
        if (error) {
          console.error("Falha ao listar usuários Auth:", error.message);
          return reply(req, 500, { error: "Não foi possível carregar os dados de acesso." });
        }
        for (const user of data.users) usersById.set(user.id, { email: user.email });
        if (data.users.length < authPageSize) {
          authPaginationComplete = true;
          break;
        }
      }
      // Não devolver uma lista aparentemente completa se o limite defensivo
      // for atingido; isso evita ocultar silenciosamente contas antigas.
      if (!authPaginationComplete) {
        console.error("Paginação Auth excedeu o limite defensivo de 100.000 usuários.");
        return reply(req, 503, { error: "A lista de contas excede o limite operacional. Solicite revisão técnica." });
      }

      const accounts = profiles.map((profile) => ({
        id: profile.id,
        full_name: profile.full_name,
        email: usersById.get(profile.id)?.email ?? "",
        account_status: profile.account_status,
        created_at: profile.created_at,
        missionary: Array.isArray(profile.missionaries) ? profile.missionaries[0] ?? null : profile.missionaries,
      }));
      return reply(req, 200, { accounts });
    }

    if (action !== "suspend" && action !== "reactivate") {
      return reply(req, 400, { error: "Ação inválida." });
    }

    const targetId = String(body.user_id ?? "");
    if (!uuidPattern.test(targetId)) return reply(req, 400, { error: "Conta inválida." });
    if (targetId === actorId) return reply(req, 403, { error: "Não é permitido alterar a própria conta administrativa." });

    const { data: target, error: targetError } = await admin
      .from("profiles").select("id,role,account_status").eq("id", targetId).maybeSingle();
    if (targetError || !target) return reply(req, 404, { error: "Conta não encontrada." });
    if (target.role !== "missionary") return reply(req, 403, { error: "Esta ação é exclusiva para contas de missionários." });

    const nextStatus = action === "suspend" ? "suspended" : "active";
    const currentStatus = target.account_status;
    if (currentStatus !== "active" && currentStatus !== "suspended") {
      return reply(req, 409, { error: "Esta conta ainda não está ativa e não pode ser suspensa ou reativada por esta ação." });
    }
    if (currentStatus === nextStatus) {
      return reply(req, 200, { message: action === "suspend" ? "A conta já está suspensa." : "A conta já está ativa." });
    }

    if (action === "suspend") {
      // Bloqueia primeiro o acesso aos dados via RLS. Um JWT já emitido pode
      // continuar válido até expirar; por isso o perfil deve ficar suspenso
      // antes de aplicar o ban no Auth.
      const { data: changedProfile, error: profileError } = await admin.from("profiles")
        .update({ account_status: "suspended" }).eq("id", targetId).eq("account_status", currentStatus).select("id").maybeSingle();
      if (profileError || !changedProfile) {
        console.error("Falha ao atualizar status do perfil:", profileError?.code);
        return reply(req, 409, { error: "O status da conta mudou ou não pôde ser atualizado. Atualize a lista e tente novamente." });
      }

      const { error: banError } = await admin.auth.admin.updateUserById(targetId, { ban_duration: "876000h" });
      if (banError) {
        console.error("Falha ao suspender acesso Auth:", banError.message);
        const { data: restoredProfile, error: rollbackError } = await admin.from("profiles")
          .update({ account_status: "active" }).eq("id", targetId).eq("account_status", "suspended").select("id").maybeSingle();
        if (rollbackError || !restoredProfile) {
          console.error("Falha crítica ao restaurar perfil após erro no ban Auth:", rollbackError?.message ?? "nenhuma linha atualizada");
          return reply(req, 500, {
            error: "O acesso aos dados permanece bloqueado, mas o bloqueio de login falhou. Intervenção técnica necessária.",
          });
        }
        return reply(req, 500, { error: "Não foi possível bloquear o login. O status anterior foi restaurado." });
      }

      // Reconfere o estado após a chamada externa para evitar deixar Auth
      // bloqueado se uma reativação concorrente tiver concluído nesse intervalo.
      const { data: confirmedProfile, error: confirmError } = await admin.from("profiles")
        .select("account_status").eq("id", targetId).maybeSingle();
      if (confirmError || confirmedProfile?.account_status !== "suspended") {
        const { error: unbanError } = await admin.auth.admin.updateUserById(targetId, { ban_duration: "none" });
        if (unbanError) {
          console.error("Falha crítica ao reconciliar Auth após alteração concorrente:", unbanError.message);
          return reply(req, 500, { error: "O estado da conta mudou durante a operação e o bloqueio Auth pode estar inconsistente. Intervenção técnica necessária." });
        }
        return reply(req, 409, { error: "O estado da conta mudou durante a operação. Atualize a lista." });
      }
    } else {
      // Remove o ban primeiro, mantendo o perfil suspenso até a conclusão.
      // As políticas RLS continuam bloqueando o missionário durante esta etapa.
      const { error: unbanError } = await admin.auth.admin.updateUserById(targetId, { ban_duration: "none" });
      if (unbanError) {
        console.error("Falha ao remover bloqueio Auth:", unbanError.message);
        return reply(req, 500, { error: "Não foi possível reativar o acesso." });
      }

      const { data: changedProfile, error: profileError } = await admin.from("profiles")
        .update({ account_status: "active" }).eq("id", targetId).eq("account_status", currentStatus).select("id").maybeSingle();
      if (profileError || !changedProfile) {
        const { data: latestProfile, error: latestProfileError } = await admin.from("profiles")
          .select("account_status").eq("id", targetId).maybeSingle();
        console.error("Falha ao reativar perfil:", profileError?.code);
        // Outra solicitação pode ter concluído a reativação. Nesse caso, não
        // reaplicar o ban e desfazer uma operação concorrente bem-sucedida.
        if (!latestProfileError && latestProfile?.account_status === "active") {
          return reply(req, 200, { message: "A conta já foi reativada por outra solicitação." });
        }
        const { error: rollbackError } = await admin.auth.admin.updateUserById(targetId, { ban_duration: "876000h" });
        if (rollbackError) console.error("Falha crítica ao restaurar bloqueio Auth:", rollbackError.message);
        return reply(req, 500, {
          error: rollbackError
            ? "Falha ao concluir a reativação e ao restaurar o bloqueio. Intervenção técnica necessária."
            : "Não foi possível concluir a reativação. A conta permanece suspensa.",
        });
      }
    }

    const { error: auditError } = await admin.from("audit_logs").insert({
      actor_id: actorId,
      action: action === "suspend" ? "missionary_account_suspended" : "missionary_account_reactivated",
      entity_type: "profile",
      entity_id: targetId,
    });
    if (auditError) {
      console.error("Falha ao registrar auditoria da conta:", auditError.code);
      return reply(req, 500, { error: "A alteração foi aplicada, mas o registro de auditoria falhou. Avise o responsável técnico." });
    }

    return reply(req, 200, {
      message: action === "suspend" ? "Conta suspensa e sessões futuras bloqueadas." : "Conta reativada.",
    });
  } catch (error) {
    console.error("Falha na gestão de conta:", error instanceof Error ? error.message : "erro desconhecido");
    return reply(req, 400, { error: "Não foi possível processar a solicitação." });
  }
});
