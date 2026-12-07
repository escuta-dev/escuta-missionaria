"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

type Missionary={id:string;profile_id:string};
type Person={id:string;full_name:string};
type Entry={id:string;missionary_id:string;amount:number;source_name:string|null;support_date:string;entry_status:string;is_recurring:boolean;recurrence_interval:string|null;description:string|null};
type ReviewEvent={id:string;support_entry_id:string;action:"acknowledged"|"correction_requested";note:string|null;created_at:string};
type StatusEvent={id:string;support_entry_id:string;old_status:string;new_status:string;created_at:string};
const money=(n:number)=>Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const date=(v:string)=>new Date(v+"T12:00:00").toLocaleDateString("pt-BR");
const dateInputValue=()=>{const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);};
const parseAmount=(raw:string)=>{
 const value=raw.trim().replace(/\s/g,"");
 if(!value)return NaN;
 if(value.includes(",")){
  if((value.match(/,/g)||[]).length!==1)return NaN;
  const [integer,decimal]=value.split(",");
  if(decimal.length>2)return NaN;
  return Number(integer.replace(/\./g,"")+"."+decimal);
 }
 const parts=value.split(".");
 if(parts.length>1&&parts.slice(1).every(part=>part.length===3)&&parts[0].length<=3)return Number(parts.join(""));
 const fraction=parts.length>1?parts[parts.length-1]:"";
 if(parts.length>2||fraction.length>2)return NaN;
 return Number(value);
};
const field:React.CSSProperties={display:"block",width:"100%",marginTop:6,padding:12,border:"1px solid var(--line)",borderRadius:10,background:"var(--surface)",color:"var(--text)",font:"inherit"};

export default function AdminSupportPage(){
 const router=useRouter();const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const [people,setPeople]=useState<{id:string;name:string}[]>([]);const [entries,setEntries]=useState<Entry[]>([]);const [directEntries,setDirectEntries]=useState<Entry[]>([]);const [reviewEvents,setReviewEvents]=useState<ReviewEvent[]>([]);const [statusEvents,setStatusEvents]=useState<StatusEvent[]>([]);const [transitioning,setTransitioning]=useState("");const [reviewNotes,setReviewNotes]=useState<Record<string,string>>({});const [reviewing,setReviewing]=useState("");
 const [missionaryId,setMissionaryId]=useState(""),[amount,setAmount]=useState(""),[source,setSource]=useState(""),[supportDate,setSupportDate]=useState(""),[status,setStatus]=useState<"confirmed"|"pledged">("confirmed"),[recurring,setRecurring]=useState(false),[interval,setInterval]=useState<"monthly"|"quarterly"|"annual">("monthly"),[description,setDescription]=useState("");
 /* eslint-disable react-hooks/set-state-in-effect -- this callback fetches remote records and updates loading/data state asynchronously. */
 const load=useCallback(async()=>{
  const sb=getSupabase();const {data:auth}=await sb.auth.getUser();
  if(!auth.user){router.replace("/login");return;}
  const {data:p,error:pe}=await sb.from("profiles").select("role,account_status").eq("id",auth.user.id).maybeSingle();
  if(pe||p?.role!=="admin"||p.account_status!=="active"){setError("Área restrita a administradores ativos.");setLoading(false);return;}
  const {data:m,error:me}=await sb.from("missionaries").select("id,profile_id");
  if(me){setError("Não foi possível carregar os missionários.");setLoading(false);return;}
  const ids=(m??[]).map((x:Missionary)=>x.profile_id);
  const {data:pr}=ids.length?await sb.from("profiles").select("id,full_name").in("id",ids):{data:[]};
  const names=new Map((pr??[]).map((x:Person)=>[x.id,x.full_name]));
  const opts=(m??[]).map((x:Missionary)=>({id:x.id,name:names.get(x.profile_id)||"Missionário"}));
  setPeople(opts);if(!missionaryId&&opts.length)setMissionaryId(opts[0].id);
  const [s,d,r,h]=await Promise.all([
   sb.from("missionary_support_entries").select("id,missionary_id,amount,source_name,support_date,entry_status,is_recurring,recurrence_interval,description").eq("source_kind","intermediated").order("support_date",{ascending:false}),
   sb.from("missionary_support_entries").select("id,missionary_id,amount,source_name,support_date,entry_status,is_recurring,recurrence_interval,description").eq("source_kind","declared_direct").order("support_date",{ascending:false}),
   sb.from("missionary_support_review_events").select("id,support_entry_id,action,note,created_at").order("created_at",{ascending:false}),
   sb.from("missionary_support_status_events").select("id,support_entry_id,old_status,new_status,created_at").order("created_at",{ascending:false})
  ]);
  if(s.error||d.error||r.error||h.error){setError("Não foi possível carregar os registros de apoio e revisão.");}else{setEntries(s.data??[]);setDirectEntries(d.data??[]);setReviewEvents(r.data??[]);setStatusEvents(h.data??[]);}
  setLoading(false);
 },[router,missionaryId]);
 useEffect(()=>{void load();},[load]);
 /* eslint-enable react-hooks/set-state-in-effect */
 async function submit(e:React.FormEvent){
  e.preventDefault();setError("");setSuccess("");const value=parseAmount(amount);
  
  if(!missionaryId){setError("Selecione um missionário.");return;}if(!Number.isFinite(value)||value<=0){setError("Informe um valor maior que zero.");return;}
  setSaving(true);const sb=getSupabase();const {data:auth}=await sb.auth.getUser();
  if(!auth.user){setError("Sua sessão expirou. Entre novamente.");setSaving(false);router.replace("/login");return;}
  // Todo apoio intermediado nasce como comprometido. Se o recurso já foi
  // recebido, a confirmação ocorre em uma segunda operação para disparar
  // o trigger de auditoria da transição pledged -> confirmed.
  const {data:created,error:ie}=await sb.from("missionary_support_entries").insert({missionary_id:missionaryId,source_kind:"intermediated",entry_status:"pledged",amount:value,source_name:source.trim()||"Escuta Missionária",support_date:supportDate,is_recurring:recurring,recurrence_interval:recurring?interval:null,description:description.trim()||null,recorded_by:auth.user.id}).select("id").single();
  if(ie||!created){setError("Não foi possível registrar o apoio. Verifique os dados e tente novamente.");}
  else{
   let confirmed=true;
   if(status==="confirmed"){
    const {data:updated,error:confirmError}=await sb.from("missionary_support_entries")
     .update({entry_status:"confirmed"}).eq("id",created.id).eq("entry_status","pledged").select("id").maybeSingle();
    confirmed=!confirmError&&Boolean(updated);
   }
   setAmount("");setSource("");setDescription("");setRecurring(false);
   if(status==="confirmed"&&!confirmed){
    setError("O apoio foi registrado como comprometido, mas a confirmação não foi concluída. Use “Marcar como recebido” no histórico para concluir e registrar a auditoria.");
   }else{
    setSuccess(status==="confirmed"?"Apoio registrado e confirmação adicionada ao histórico.":"Apoio intermediado registrado como comprometido.");
   }
   await load();
  }
  setSaving(false);
 }
 async function confirmPledged(entry:Entry){
  setError("");setSuccess("");setTransitioning(entry.id);
  const sb=getSupabase();
  const {data,error:ue}=await sb.from("missionary_support_entries").update({entry_status:"confirmed"}).eq("id",entry.id).eq("entry_status","pledged").select("id");
  if(ue){setError("Não foi possível confirmar este apoio. Verifique se ele ainda está comprometido.");}
  else if(!data?.length){setError("Este apoio já foi atualizado ou não está mais comprometido.");}
  else{setSuccess("Apoio confirmado. A alteração foi registrada no histórico.");await load();}
  setTransitioning("");
 }
 async function review(entry:Entry,action:"acknowledged"|"correction_requested"){
  setError("");setSuccess("");
  const note=(reviewNotes[entry.id]??"").trim();
  if(action==="correction_requested"&&!note){setError("Informe o que precisa ser corrigido antes de solicitar a complementação.");return;}
  setReviewing(entry.id);const sb=getSupabase();const {data:auth}=await sb.auth.getUser();
  if(!auth.user){setError("Sua sessão expirou. Entre novamente.");setReviewing("");router.replace("/login");return;}
  const {error:re}=await sb.from("missionary_support_review_events").insert({support_entry_id:entry.id,action,note:note||null,recorded_by:auth.user.id});
  if(re){setError("Não foi possível registrar a revisão. Tente novamente.");}
  else{setReviewNotes(current=>({...current,[entry.id]:""}));setSuccess(action==="acknowledged"?"Declaração marcada como revisada.":"Solicitação de correção registrada e ficará visível ao missionário.");await load();}
  setReviewing("");
 }
 async function logout(){await getSupabase().auth.signOut();router.replace("/login");}
 const names=new Map(people.map(p=>[p.id,p.name]));
 return <main className="admin-shell"><header className="admin-header"><Link className="auth-brand" href="/admin">Escuta Missionária</Link><Link className="text-button" href="/admin">Menu principal</Link><button className="text-button" onClick={logout}>Sair</button></header>
 <section className="admin-content"><div className="eyebrow" style={{color:"var(--gold)"}}>Administração · financeiro</div><h1>Apoios intermediados</h1><p className="admin-lead">Registre os valores que passaram pela Escuta Missionária. Marque como confirmado somente após a entrada efetiva do recurso; compromissos ainda não recebidos devem permanecer como comprometidos.</p>
 <div className="request-actions" style={{marginBottom:22}}><Link className="text-button" href="/admin/acompanhamento">Voltar à Central de Acompanhamento</Link></div>
 {error&&<div role="alert" className="notice error">{error}</div>}{success&&<div role="status" className="notice">{success}</div>}
 {loading?<p>Carregando registros financeiros...</p>:<><section className="request-card" style={{marginBottom:20}}><h2 style={{marginTop:0}}>Registrar apoio intermediado</h2><form onSubmit={submit} style={{display:"grid",gap:14}}>
 <label>Missionário<select required value={missionaryId} onChange={e=>setMissionaryId(e.target.value)} style={field}><option value="">Selecione</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label>Valor (R$)<input required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Ex.: 1.200,00" style={field}/></label>
 <label>Origem / identificação do apoio<input value={source} onChange={e=>setSource(e.target.value)} maxLength={180} placeholder="Igreja, campanha ou apoiador (opcional)" style={field}/></label>
 <label>Data<input type="date" required value={supportDate} onFocus={()=>{if(!supportDate)setSupportDate(dateInputValue());}} onChange={e=>setSupportDate(e.target.value)} style={field}/></label>
 <label>Situação<select value={status} onChange={e=>setStatus(e.target.value as "confirmed"|"pledged")} style={field}><option value="confirmed">Confirmado — recurso recebido pela Escuta</option><option value="pledged">Comprometido — ainda não recebido</option></select></label>
 <label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" checked={recurring} onChange={e=>setRecurring(e.target.checked)}/> Apoio recorrente</label>
 {recurring&&<label>Periodicidade<select value={interval} onChange={e=>setInterval(e.target.value as "monthly"|"quarterly"|"annual")} style={field}><option value="monthly">Mensal</option><option value="quarterly">Trimestral</option><option value="annual">Anual</option></select></label>}
 <label>Observações<textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={1000} rows={3} style={field}/></label>
 <button className="submit-button" disabled={saving||people.length===0}>{saving?"Salvando...":"Registrar apoio"}</button>
 </form></section>
 <section className="request-card"><h2 style={{marginTop:0}}>Histórico de apoios intermediados</h2>{entries.length===0?<p className="privacy-note">Nenhum apoio intermediado registrado.</p>:<div style={{display:"grid",gap:10}}>{entries.map(x=><article key={x.id} style={{borderTop:"1px solid var(--line)",paddingTop:12,display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><strong>{names.get(x.missionary_id)||"Missionário"} · {money(x.amount)}</strong><div className="privacy-note">{date(x.support_date)} · {x.source_name||"Origem não informada"} · {x.is_recurring?"Recorrente":"Pontual"}</div>{x.description&&<p>{x.description}</p>}</div><div style={{display:"grid",gap:8,justifyItems:"end"}}><span className="report-status">{x.entry_status==="confirmed"?"Confirmado":"Comprometido"}</span>{x.entry_status==="pledged"&&<button type="button" className="text-button" disabled={transitioning===x.id} onClick={()=>void confirmPledged(x)}>{transitioning===x.id?"Confirmando...":"Marcar como recebido"}</button>}{(()=>{const event=statusEvents.find(ev=>ev.support_entry_id===x.id);return event?<span className="privacy-note">Confirmado em {new Date(event.created_at).toLocaleDateString("pt-BR")}</span>:null;})()}</div></article>)}</div>}</section>
 <section className="request-card" style={{marginTop:20}}><h2 style={{marginTop:0}}>Declarações diretas dos missionários</h2><p className="privacy-note">A administração pode registrar que leu a declaração ou solicitar uma correção. A revisão não representa auditoria nem confirmação bancária. Cada ação é adicionada ao histórico; a declaração original não é alterada.</p>
 {directEntries.length===0?<p className="privacy-note">Nenhuma declaração direta recebida.</p>:<div style={{display:"grid",gap:14}}>{directEntries.map(entry=>{
  const latest=reviewEvents.find(event=>event.support_entry_id===entry.id);
  return <article key={entry.id} style={{borderTop:"1px solid var(--line)",paddingTop:14}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><strong>{names.get(entry.missionary_id)||"Missionário"} · {money(entry.amount)}</strong><div className="privacy-note">{date(entry.support_date)} · {entry.source_name||"Origem não informada"} · {entry.is_recurring?"Recorrente":"Pontual"}</div>{entry.description&&<p>{entry.description}</p>}</div><span className="report-status">{latest?.action==="acknowledged"?"Revisado":latest?.action==="correction_requested"?"Correção solicitada":"Aguardando revisão"}</span></div>
   {latest?.note&&<p className="privacy-note">Última observação: {latest.note}</p>}
   <label style={{display:"block",marginTop:10}}>Observação para o missionário<textarea value={reviewNotes[entry.id]??""} onChange={e=>setReviewNotes(current=>({...current,[entry.id]:e.target.value}))} maxLength={1000} rows={2} style={field} placeholder="Explique a correção necessária ou deixe um registro de acompanhamento."/></label>
   <div className="request-actions" style={{marginTop:10,flexWrap:"wrap"}}><button type="button" className="submit-button" style={{width:"auto"}} disabled={reviewing===entry.id} onClick={()=>void review(entry,"acknowledged")}>{reviewing===entry.id?"Salvando...":"Marcar como revisado"}</button><button type="button" className="text-button" disabled={reviewing===entry.id} onClick={()=>void review(entry,"correction_requested")}>Solicitar correção</button></div>
  </article>;
 })}</div>}</section></>}
 </section></main>;
}
