"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

type Entry = { id:string; amount:number; source_name:string|null; support_date:string; is_recurring:boolean; recurrence_interval:string|null; description:string|null; entry_status:string };
type ReviewEvent = { id:string; support_entry_id:string; action:"acknowledged"|"correction_requested"; note:string|null; created_at:string };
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

export default function MissionarySupportPage(){
 const router=useRouter();
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const [missionaryId,setMissionaryId]=useState("");
 const [entries,setEntries]=useState<Entry[]>([]); const [reviewEvents,setReviewEvents]=useState<ReviewEvent[]>([]);
 const [amount,setAmount]=useState(""),[source,setSource]=useState(""),[supportDate,setSupportDate]=useState(""),[recurring,setRecurring]=useState(false),[interval,setInterval]=useState<"monthly"|"quarterly"|"annual">("monthly"),[description,setDescription]=useState("");

 /* eslint-disable react-hooks/set-state-in-effect -- this callback fetches authenticated records and updates UI state asynchronously. */
 const load=useCallback(async()=>{
  const sb=getSupabase(); const {data:auth}=await sb.auth.getUser();
  if(!auth.user){router.replace("/login");return;}
  const {data:profile,error:pe}=await sb.from("profiles").select("role,account_status").eq("id",auth.user.id).maybeSingle();
  if(pe||profile?.role!=="missionary"||profile.account_status!=="active"){setError("Área exclusiva para missionários com acesso ativo.");setLoading(false);return;}
  const {data:m,error:me}=await sb.from("missionaries").select("id").eq("profile_id",auth.user.id).maybeSingle();
  if(me||!m){setError("Não foi possível localizar seu cadastro missionário.");setLoading(false);return;}
  setMissionaryId(m.id);
  const {data:s,error:se}=await sb.from("missionary_support_entries").select("id,amount,source_name,support_date,is_recurring,recurrence_interval,description,entry_status").eq("missionary_id",m.id).eq("source_kind","declared_direct").order("support_date",{ascending:false});
  if(se){setError("Não foi possível carregar suas declarações.");}else{setEntries(s??[]);const {data:r,error:re}=await sb.from("missionary_support_review_events").select("id,support_entry_id,action,note,created_at").order("created_at",{ascending:false});if(re){setError("Não foi possível carregar as observações da administração.");}else setReviewEvents(r??[]);}
  setLoading(false);
 },[router]);
 useEffect(()=>{void load();},[load]);
 /* eslint-enable react-hooks/set-state-in-effect */
 async function submit(e:React.FormEvent){
  e.preventDefault();setError("");setSuccess("");
  const value=parseAmount(amount);
  
  if(!Number.isFinite(value)||value<=0){setError("Informe um valor maior que zero.");return;}
  if(recurring&&!interval){setError("Selecione a periodicidade.");return;}
  setSaving(true);
  const sb=getSupabase();const {data:auth}=await sb.auth.getUser();
  if(!auth.user){setError("Sua sessão expirou. Entre novamente.");setSaving(false);router.replace("/login");return;}
  const {error:insertError}=await sb.from("missionary_support_entries").insert({missionary_id:missionaryId,source_kind:"declared_direct",entry_status:"reported",amount:value,source_name:source.trim()||null,support_date:supportDate,is_recurring:recurring,recurrence_interval:recurring?interval:null,description:description.trim()||null,recorded_by:auth.user.id});
  if(insertError){setError("Não foi possível salvar a declaração. Revise os campos e tente novamente.");}else{setAmount("");setSource("");setDescription("");setRecurring(false);setSuccess("Recebimento declarado registrado.");await load();}
  setSaving(false);
 }
 async function logout(){await getSupabase().auth.signOut();router.replace("/login");}
 return <main className="admin-shell"><header className="admin-header"><Link className="auth-brand" href="/missionario">Escuta Missionária</Link><Link className="text-button" href="/missionario">Menu principal</Link><button className="text-button" onClick={logout}>Sair</button></header>
 <section className="admin-content"><div className="eyebrow" style={{color:"var(--gold)"}}>Área do missionário</div><h1>Meus apoios recebidos</h1><p className="admin-lead">Registre os apoios financeiros que você recebe diretamente. Essas informações ajudam a compreender sua realidade de sustento e permanecem identificadas como declarações suas, não como conferência bancária.</p>
 <div className="request-actions" style={{marginBottom:22}}><Link className="text-button" href="/missionario">Voltar à minha área</Link></div>
 {error&&<div role="alert" className="notice error">{error}</div>}{success&&<div role="status" className="notice">{success}</div>}
 {loading?<p>Carregando seus registros...</p>:<><section className="request-card" style={{marginBottom:20}}><h2 style={{marginTop:0}}>Declarar recebimento direto</h2><form onSubmit={submit} style={{display:"grid",gap:14}}>
 <label>Valor recebido (R$)<input required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Ex.: 850,00" style={field}/></label>
 <label>Origem do apoio (igreja, pessoa ou organização)<input value={source} onChange={e=>setSource(e.target.value)} maxLength={180} placeholder="Opcional" style={field}/></label>
 <label>Data do recebimento<input type="date" required value={supportDate} onFocus={()=>{if(!supportDate)setSupportDate(dateInputValue());}} onChange={e=>setSupportDate(e.target.value)} style={field}/></label>
 <label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" checked={recurring} onChange={e=>setRecurring(e.target.checked)}/> Apoio recorrente</label>
 {recurring&&<label>Periodicidade<select value={interval} onChange={e=>setInterval(e.target.value as "monthly"|"quarterly"|"annual")} style={field}><option value="monthly">Mensal</option><option value="quarterly">Trimestral</option><option value="annual">Anual</option></select></label>}
 <label>Observações<textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={1000} rows={3} placeholder="Opcional; não inclua dados sensíveis de pessoas ou comunidades." style={field}/></label>
 <p className="privacy-note">Ao registrar, você declara o recebimento. A administração não está confirmando a transação bancária.</p><button className="submit-button" disabled={saving}>{saving?"Salvando...":"Registrar declaração"}</button>
 </form></section>
 <section className="request-card"><h2 style={{marginTop:0}}>Histórico de declarações</h2>{entries.length===0?<p className="privacy-note">Você ainda não registrou recebimentos diretos.</p>:<div style={{display:"grid",gap:10}}>{entries.map(x=><article key={x.id} style={{borderTop:"1px solid var(--line)",paddingTop:12,display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><strong>{money(x.amount)}</strong><div className="privacy-note">{date(x.support_date)} · {x.source_name||"Origem não informada"} · {x.is_recurring?"Recorrente":"Pontual"}</div>{x.description&&<p>{x.description}</p>}{(()=>{const latest=reviewEvents.find(event=>event.support_entry_id===x.id);return latest?<p className="privacy-note"><strong>{latest.action==="acknowledged"?"Revisado pela administração":"Correção solicitada pela administração"}</strong>{latest.note?` · ${latest.note}`:""} · {date(latest.created_at.slice(0,10))}</p>:<p className="privacy-note">Aguardando revisão administrativa.</p>;})()}</div><span className="report-status">Declarado</span></article>)}</div>}</section></>}
 </section></main>;
}
const field:React.CSSProperties={display:"block",width:"100%",marginTop:6,padding:12,border:"1px solid var(--line)",borderRadius:10,background:"var(--surface)",color:"var(--text)",font:"inherit"};
