"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

type Missionary = { id: string; profile_id: string; country: string | null; state: string | null; city: string | null; mission_area: string | null; financial_support_range: string | null };
type Profile = { id: string; full_name: string; account_status: string };
type Update = { id: string; missionary_id: string; status: string; submitted_at: string | null; updated_at: string; support_situation: string | null; urgent_needs: string | null; support_needed: string | null; activities: string | null; results: string | null };
type Support = { id: string; missionary_id: string; source_kind: "declared_direct" | "intermediated"; entry_status: "reported" | "pledged" | "confirmed" | "rejected"; amount: number; is_recurring: boolean; support_date: string; source_name: string | null; description: string | null };
type Connection = { id: string; organization_name: string; missionary_id: string | null; status: string; support_interest: boolean; created_at: string };
type Row = { missionary: Missionary; name: string; accountStatus: string; updates: Update[]; support: Support[] };

const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const date = (v: string | null) => v ? new Date(v + (v.length === 10 ? "T12:00:00" : "")).toLocaleDateString("pt-BR") : "—";
const updateLabel = (s?: string) => !s ? "Sem atualização" : ({ draft: "Rascunho", submitted: "Enviado", under_review: "Em análise", approved: "Aprovado", revision_requested: "Complementação solicitada" } as Record<string,string>)[s] ?? s;
const connectionLabel = (s: string) => ({ pending: "Pendente", under_review: "Em análise", awaiting_missionary_consent: "Aguardando consentimento", introduced: "Apresentação realizada", declined: "Recusada", closed: "Encerrada" } as Record<string,string>)[s] ?? s;

export default function AdminMissionaryHubPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  /* eslint-disable react-hooks/set-state-in-effect -- the effect starts an async auth/data loader; state updates are response-driven. */
  const load = useCallback(async () => {
    const sb = getSupabase();
    const { data: auth, error: authError } = await sb.auth.getUser();
    if (authError || !auth.user) { router.replace("/login"); return; }
    const { data: profile, error: profileError } = await sb.from("profiles").select("role,account_status").eq("id", auth.user.id).maybeSingle();
    if (profileError || profile?.role !== "admin" || profile.account_status !== "active") {
      setError("Esta área é restrita a administradores ativos."); setLoading(false); return;
    }
    const [m, u, s, c] = await Promise.all([
      sb.from("missionaries").select("id,profile_id,country,state,city,mission_area,financial_support_range"),
      sb.from("missionary_updates").select("id,missionary_id,status,submitted_at,updated_at,support_situation,urgent_needs,support_needed,activities,results").order("updated_at", { ascending: false }),
      sb.from("missionary_support_entries").select("id,missionary_id,source_kind,entry_status,amount,is_recurring,support_date,source_name,description").order("support_date", { ascending: false }),
      sb.from("connection_requests").select("id,organization_name,missionary_id,status,support_interest,created_at").order("created_at", { ascending: false })
    ]);
    if (m.error || u.error || s.error || c.error) {
      setError("Não foi possível carregar o acompanhamento. Verifique se a migração do módulo financeiro e conexões já foi aplicada.");
      setLoading(false); return;
    }
    const missionaries = (m.data ?? []) as Missionary[];
    const ids = missionaries.map(x => x.profile_id);
    const { data: people, error: peopleError } = ids.length ? await sb.from("profiles").select("id,full_name,account_status").in("id", ids) : { data: [], error: null };
    if (peopleError) { setError("Não foi possível carregar os nomes dos missionários."); setLoading(false); return; }
    const byId = new Map(((people ?? []) as Profile[]).map(x => [x.id, x]));
    const updates = (u.data ?? []) as Update[];
    const support = (s.data ?? []) as Support[];
    setRows(missionaries.map(missionary => {
      const person = byId.get(missionary.profile_id);
      return { missionary, name: person?.full_name ?? "Missionário", accountStatus: person?.account_status ?? "unknown", updates: updates.filter(x => x.missionary_id === missionary.id), support: support.filter(x => x.missionary_id === missionary.id) };
    }));
    setConnections((c.data ?? []) as Connection[]);
    setLoading(false);
  }, [router]);
  useEffect(() => { void load(); }, [load]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const filtered = useMemo(() => rows.filter(row => {
    const q = query.trim().toLocaleLowerCase("pt-BR");
    const matches = !q || [row.name, row.missionary.country, row.missionary.state, row.missionary.mission_area].some(v => v?.toLocaleLowerCase("pt-BR").includes(q));
    const latest = row.updates[0];
    const matchesFilter = filter === "all" || (filter === "pending" && (!latest || latest.status === "draft" || latest.status === "revision_requested")) || (filter === "active" && row.accountStatus === "active");
    return matches && matchesFilter;
  }), [rows, query, filter]);

  const totals = useMemo(() => {
    const all = rows.flatMap(x => x.support);
    const received = (x: Support) => x.entry_status === "confirmed" || x.entry_status === "reported";
    return {
      missionaries: rows.length,
      pending: rows.filter(x => !x.updates[0] || x.updates[0].status === "draft" || x.updates[0].status === "revision_requested").length,
      declared: all.filter(x => x.source_kind === "declared_direct" && received(x)).reduce((a,x)=>a+Number(x.amount),0),
      intermediated: all.filter(x => x.source_kind === "intermediated" && x.entry_status === "confirmed").reduce((a,x)=>a+Number(x.amount),0),
      connections: connections.filter(x => ["pending","under_review","awaiting_missionary_consent"].includes(x.status)).length
    };
  }, [rows, connections]);

  async function logout() { await getSupabase().auth.signOut(); router.replace("/login"); }

  return <main className="admin-shell">
    <header className="admin-header"><Link className="auth-brand" href="/admin">Escuta Missionária</Link><Link className="text-button" href="/admin">Menu principal</Link><button className="text-button" onClick={logout}>Sair</button></header>
    <section className="admin-content">
      <div className="eyebrow" style={{color:"var(--gold)"}}>Administração · visão geral</div>
      <h1>Central de Acompanhamento</h1>
      <p className="admin-lead">Uma visão consolidada do acompanhamento ministerial, das atualizações e dos apoios registrados. Informações privadas, acessíveis somente à administração e ao próprio missionário conforme as permissões.</p>
      <div className="request-actions" style={{marginBottom:24,flexWrap:"wrap"}}>
        <Link className="text-button" href="/admin">Voltar à administração</Link>
        <Link className="submit-button" href="/admin/relatorios" style={{display:"inline-block",width:"auto",textDecoration:"none"}}>Analisar relatórios trimestrais</Link>
        <Link className="submit-button" href="/admin/apoios" style={{display:"inline-block",width:"auto",textDecoration:"none"}}>Registrar apoio intermediado</Link>
      </div>
      {error && <div role="alert" className="notice error">{error}</div>}
      {loading ? <p>Carregando acompanhamento...</p> : <>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:14,marginBottom:28}}>
          {[
            {label:"Missionários cadastrados",value:String(totals.missionaries),tone:{background:"#edf3e9",border:"#78936a",label:"#526b48",value:"#304b2d"}},
            {label:"Atualizações que pedem atenção",value:String(totals.pending),tone:{background:"#fbf1df",border:"#c99a4d",label:"#896326",value:"#684719"}},
            {label:"Apoio direto declarado",value:money(totals.declared),tone:{background:"#f8e9e2",border:"#c77b5c",label:"#98563e",value:"#713d2d"}},
            {label:"Apoio intermediado confirmado",value:money(totals.intermediated),tone:{background:"#e8f1ed",border:"#6c9b88",label:"#477462",value:"#2d5948"}},
            {label:"Conexões em andamento",value:String(totals.connections),tone:{background:"#eeeaf3",border:"#9380a9",label:"#716084",value:"#4e405f"}}
          ].map(({label,value,tone})=><article key={label} className="request-card" style={{padding:"18px 18px 17px",margin:0,background:tone.background,border:"1px solid "+tone.border,borderTop:"4px solid "+tone.border,borderRadius:14,boxShadow:"0 3px 12px rgba(55,45,35,.045)"}}>
            <div style={{fontSize:11,fontWeight:750,lineHeight:1.45,letterSpacing:".075em",textTransform:"uppercase",color:tone.label,minHeight:34}}>{label}</div>
            <div style={{fontSize:28,fontWeight:750,lineHeight:1.2,letterSpacing:"-.035em",marginTop:10,overflowWrap:"anywhere",color:tone.value,fontVariantNumeric:"tabular-nums"}}>{value}</div>
          </article>)}
        </div>
        <section className="request-card" style={{marginBottom:20}}>
          <h2 style={{marginTop:0}}>Missionários</h2>
          <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16}}>
            <input aria-label="Buscar missionário" placeholder="Buscar por nome, região ou área" value={query} onChange={e=>setQuery(e.target.value)} style={{flex:"1 1 240px",padding:12,border:"1px solid var(--line)",borderRadius:10,background:"var(--surface)",color:"var(--text)"}}/>
            <select aria-label="Filtrar missionários" value={filter} onChange={e=>setFilter(e.target.value)} style={{padding:12,border:"1px solid var(--line)",borderRadius:10,background:"var(--surface)",color:"var(--text)"}}>
              <option value="all">Todos</option><option value="pending">Atualização pendente</option><option value="active">Contas ativas</option>
            </select>
          </div>
          {filtered.length===0 ? <div className="empty-state">Nenhum missionário encontrado para este filtro.</div> : <div style={{display:"grid",gap:12}}>
            {filtered.map(row=>{
              const latest=row.updates[0];
              const confirmed=(kind:Support["source_kind"])=>row.support.filter(x=>x.source_kind===kind&&(x.entry_status==="confirmed"||(kind==="declared_direct"&&x.entry_status==="reported"))).reduce((a,x)=>a+Number(x.amount),0);
              const declared=confirmed("declared_direct"), intermediated=confirmed("intermediated");
              return <details key={row.missionary.id} className="admin-report-details" style={{border:"1px solid var(--line)",borderRadius:12,padding:14}}>
                <summary style={{cursor:"pointer",fontWeight:700}}>{row.name} <span className="report-status" style={{marginLeft:8}}>{updateLabel(latest?.status)}</span><div style={{fontWeight:400,fontSize:13,marginTop:5,color:"var(--muted)"}}>{[row.missionary.mission_area,row.missionary.country,row.missionary.state].filter(Boolean).join(" · ")||"Localização não informada"}</div></summary>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10,marginTop:16}}>
                  <div><small>Apoio direto declarado</small><strong style={{display:"block",fontSize:19}}>{money(declared)}</strong></div>
                  <div><small>Apoio intermediado confirmado</small><strong style={{display:"block",fontSize:19}}>{money(intermediated)}</strong></div>
                  <div><small>Faixa de sustento informada</small><strong style={{display:"block"}}>{row.missionary.financial_support_range||"Não informada"}</strong></div>
                  <div><small>Última atualização</small><strong style={{display:"block"}}>{date(latest?.submitted_at??latest?.updated_at??null)}</strong></div>
                </div>
                <h3 style={{marginBottom:6}}>Atualizações e informações importantes</h3>
                {latest ? <div className="admin-report-content">
                  <p><strong>Status:</strong> {updateLabel(latest.status)}</p>
                  {latest.support_situation&&<p><strong>Situação do sustento:</strong> {latest.support_situation}</p>}
                  {latest.support_needed&&<p><strong>Apoio necessário:</strong> {latest.support_needed}</p>}
                  {latest.urgent_needs&&<p><strong>Necessidades urgentes:</strong> {latest.urgent_needs}</p>}
                  {latest.activities&&<p><strong>Atividades:</strong> {latest.activities}</p>}
                  {latest.results&&<p><strong>Resultados:</strong> {latest.results}</p>}
                </div>:<p className="privacy-note">Ainda não há atualizações registradas.</p>}
                <h3 style={{marginBottom:6}}>Histórico de apoio</h3>
                {row.support.length===0?<p className="privacy-note">Nenhum registro financeiro.</p>:<div style={{display:"grid",gap:7}}>{row.support.map(entry=><div key={entry.id} style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",borderTop:"1px solid var(--line)",paddingTop:8}}>
                  <span>{entry.source_kind==="intermediated"?"Intermediado pela Escuta":"Declarado como apoio direto"} · {entry.source_name||"Origem não informada"} · {date(entry.support_date)} · {entry.entry_status==="confirmed"?"Confirmado":entry.entry_status==="reported"?"Declarado":entry.entry_status==="pledged"?"Comprometido":"Não confirmado"}</span><strong>{money(Number(entry.amount))}{entry.is_recurring?" / recorrente":""}</strong>
                </div>)}</div>}
                <p className="privacy-note">Os valores declarados pelo missionário e os valores intermediados pela Escuta são apresentados separadamente. Valores comprometidos não entram nos totais recebidos.</p>
              </details>;
            })}
          </div>}
        </section>
        <section className="request-card">
          <h2 style={{marginTop:0}}>Conexões com igrejas e apoiadores</h2>
          {connections.length===0?<p className="privacy-note">Nenhuma solicitação registrada. As solicitações poderão ser administradas aqui quando o formulário de conexão estiver disponível.</p>:<div className="request-list">{connections.map(c=><article className="request-card" key={c.id}><div className="request-top"><strong>{c.organization_name}</strong><span className="report-status">{connectionLabel(c.status)}</span></div><p>{c.support_interest?"Manifestou interesse em apoio financeiro":"Interesse em relacionamento ou parceria"}</p><small>Recebida em {date(c.created_at)}</small></article>)}</div>}
        </section>
      </>}
    </section>
  </main>;
}
