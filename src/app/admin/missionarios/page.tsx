"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

type MissionaryAccount = {
  id: string;
  full_name: string;
  email: string;
  account_status: "pending" | "active" | "suspended";
  created_at: string;
  missionary: { id: string; country: string | null; state: string | null; city: string | null } | null;
};

export default function AdminMissionariesPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<MissionaryAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: authData, error: authError } = await getSupabase().auth.getUser();
    if (authError || !authData.user) {
      router.replace("/login");
      return;
    }
    const { data: profile, error: profileError } = await getSupabase()
      .from("profiles").select("role,account_status").eq("id", authData.user.id).maybeSingle();
    if (profileError || profile?.role !== "admin" || profile.account_status !== "active") {
      setError("Esta área é restrita a administradores ativos.");
      setLoading(false);
      return;
    }
    const { data, error: invokeError } = await getSupabase().functions.invoke("manage-missionary-account", {
      body: { action: "list" },
    });
    if (invokeError || !Array.isArray(data?.accounts)) {
      setError("Não foi possível carregar as contas. Verifique se a função de gestão está disponível no ambiente de Preview.");
      setLoading(false);
      return;
    }
    setAccounts(data.accounts as MissionaryAccount[]);
    setLoading(false);
  }, [router]);

  // Synchronize account list with the authenticated session on entry.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const filteredAccounts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    if (!term) return accounts;
    return accounts.filter((account) =>
      [account.full_name, account.email, account.missionary?.city, account.missionary?.state, account.missionary?.country]
        .some((value) => value?.toLocaleLowerCase("pt-BR").includes(term)),
    );
  }, [accounts, search]);

  async function changeStatus(account: MissionaryAccount) {
    const action = account.account_status === "active" ? "suspend" : "reactivate";
    const prompt = action === "suspend"
      ? `Suspender o acesso de ${account.full_name}? A conta e os dados serão mantidos; o acesso será bloqueado.`
      : `Reativar o acesso de ${account.full_name}?`;
    if (!window.confirm(prompt)) return;

    setBusyId(account.id);
    setError("");
    setNotice("");
    const { data, error: invokeError } = await getSupabase().functions.invoke("manage-missionary-account", {
      body: { action, user_id: account.id },
    });
    setBusyId(null);
    if (invokeError) {
      setError("Não foi possível alterar o acesso. Atualize a lista e tente novamente.");
      return;
    }
    setNotice(data?.message ?? "Status atualizado.");
    await load();
  }

  async function logout() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link className="auth-brand" href="/admin">Escuta Missionária</Link>
        <Link className="text-button" href="/admin">Menu principal</Link>
        <button className="text-button" onClick={logout}>Sair</button>
      </header>
      <section className="admin-content">
        <div className="eyebrow" style={{ color: "var(--gold)" }}>Administração</div>
        <h1>Contas de missionários</h1>
        <p className="admin-lead">Consulte as contas e suspenda ou reative o acesso. A suspensão preserva o perfil, relatórios e registros.</p>
        <div className="request-actions" style={{ marginBottom: "22px", flexWrap: "wrap" }}>
          <Link className="text-button" href="/admin/acompanhamento">Central de Acompanhamento</Link>
          <Link className="text-button" href="/admin/relatorios">Relatórios trimestrais</Link>
        </div>
        {notice && <div role="status" className="notice success">{notice}</div>}
        {error && <div role="alert" className="notice error">{error}</div>}
        <label htmlFor="missionary-search" style={{ display: "block", margin: "18px 0 8px", fontWeight: 600 }}>Buscar por nome, e-mail ou localização</label>
        <input
          id="missionary-search"
          className="auth-form"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Digite para filtrar..."
          style={{ width: "100%", maxWidth: "520px", marginBottom: "20px", border: "1px solid #dce2e5", borderRadius: "8px", padding: "13px", outline: "none" }}
        />
        {loading ? <p>Carregando contas...</p> : error ? null : filteredAccounts.length === 0 ? (
          <div className="empty-state">{accounts.length === 0 ? "Nenhuma conta de missionário encontrada." : "Nenhuma conta corresponde à busca."}</div>
        ) : (
          <div className="request-list">
            {filteredAccounts.map((account) => {
              const location = [account.missionary?.city, account.missionary?.state, account.missionary?.country].filter(Boolean).join(" · ");
              const statusLabel = account.account_status === "active" ? "Ativa" : account.account_status === "suspended" ? "Suspensa" : "Pendente";
              return (
                <article className="request-card" key={account.id}>
                  <div className="request-top">
                    <div>
                      <h2>{account.full_name}</h2>
                      <a href={account.email ? `mailto:${account.email}` : undefined}>{account.email || "E-mail não disponível"}</a>
                    </div>
                    <span className="request-date">{statusLabel}</span>
                  </div>
                  {location && <div className="request-meta"><span>{location}</span></div>}
                  <div className="request-meta">
                    <span>Cadastro: {new Date(account.created_at).toLocaleDateString("pt-BR")}</span>
                  </div>
                  {account.account_status !== "pending" && (
                    <div className="request-actions" style={{ marginTop: "14px" }}>
                      <button
                        className={account.account_status === "active" ? "reject-button" : "submit-button"}
                        disabled={busyId === account.id}
                        onClick={() => void changeStatus(account)}
                      >
                        {busyId === account.id ? "Processando..." : account.account_status === "active" ? "Suspender acesso" : "Reativar acesso"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        <p className="admin-lead" style={{ marginTop: "24px", fontSize: "0.9rem" }}>
          Exclusão permanente ainda não está disponível: antes dela, precisamos definir a política de retenção e o tratamento dos relatórios, anexos e registros de apoio.
        </p>
      </section>
    </main>
  );
}
