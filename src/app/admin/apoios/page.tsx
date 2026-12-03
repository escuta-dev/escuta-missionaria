"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

type Missionary={id:string;profile_id:string};
type Person={id:string;full_name:string};
type Entry={id:string;missionary_id:string;amount:number;source_name:string|null;support_date:string;entry_status:string;is_recurring:boolean;recurrence_interval:string|null;description:string|null};
const money=(n:number)=>Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const date=(v:string)=>new Date(v+"T12:00:00").toLocaleDateString("pt-BR");
const field:React.CSSProperties={display:"block",width:"100%",marginTop:6,padding:12,border:"1px solid var(--line)",borderRadius:10,background:"var(--surface)",color:"var(--text)",font:"inherit"};

export default function AdminSupportPage(){
 const router=useRouter();const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const [people,setPeople]=useState<{id:string;name:string}[]>([]);const [entries,setEntries]=useState<Entry[]>([]);
 const [missionaryId,setMissionaryId]=useState(""),[amount,setAmount]=useState(""),[source,setSource]=useState(""),[supportDate,setSupportDate]=useState(new Date().toLocaleDateString("en-CA")),[status,setStatus]=useState("confirmed"),[recurring,setRecurring]=useState(false),[interval,setInterval]=useState("monthly"),[description,setDescription]=useState("");
 async function load(){
  setLoading(true);const sb=getSupabase() as any;const {data:auth}=await sb.auth.getUser();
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
  const {data:s,error:se}=await sb.from("missionary_support_entries").select("id,missionary_id,amount,source_name,support_date,entry_status,is_recurring,recurrence_interval,description").eq("source_kind","intermediated").order("support_date",{ascending:false});
  if(se){setError("Não foi possível carregar os apoios intermediados.");}else setEntries(s??[]);
  setLoading(false);
 }
 useEffect(()=>{void load();},[]);
 async function submit(e:React.FormEvent){
  e.preventDefault();setError("");setSuccess("");const normalizedAmount=amount.trim().includes(",")?amount.trim().replace(/\./g,"").replace(",","."):amount.trim();
  const value=Number(normalizedAmount);
  if(!missionaryId){setError("Selecione um missionário.");return;}if(!Number.isFinite(value)||value<=0){setError("Informe um valor maior que zero.");return;}
  setSaving(true);const sb=getSupabase() as any;const {data:auth}=await sb.auth.getUser();
  const {error:ie}=await sb.from("missionary_support_entries").insert({missionary_id:missionaryId,source_kind:"intermediated",entry_status:status,amount:value,source_name:source.trim()||"Escuta Missionária",support_date:supportDate,is_recurring:recurring,recurrence_interval:recurring?interval:null,description:description.trim()||null,recorded_by:auth.user.id});
  if(ie){setError("Não foi possível registrar o apoio. Verifique os dados e tente novamente.");}else{setAmount("");setSource("");setDescription("");setRecurring(false);setSuccess("Apoio intermediado registrado.");await load();}
  setSaving(false);
 }
 async function logout(){await getSupabase().auth.signOut();router.replace("/login");}
 const names=new Map(people.map(p=>[p.id,p.name]));
 return <main className="admin-shell"><header className="admin-header"><Link className="auth-brand" href="/">Escuta Missionária</Link><button className="text-button" onClick={logout}>Sair</button></header>
 <section className="admin-content"><div className="eyebrow" style={{color:"var(--gold)"}}>Administração · financeiro</div><h1>Apoios intermediados</h1><p className="admin-lead">Registre os valores que passaram pela Escuta Missionária. Marque como confirmado somente após a entrada efetiva do recurso; compromissos ainda não recebidos devem permanecer como comprometidos.</p>
 <div className="request-actions" style={{marginBottom:22}}><Link className="text-button" href="/admin/acompanhamento">Voltar à Central de Acompanhamento</Link></div>
 {error&&<div role="alert" className="notice error">{error}</div>}{success&&<div role="status" className="notice">{success}</div>}
 {loading?<p>Carregando registros financeiros...</p>:<><section className="request-card" style={{marginBottom:20}}><h2 style={{marginTop:0}}>Registrar apoio intermediado</h2><form onSubmit={submit} style={{display:"grid",gap:14}}>
 <label>Missionário<select required value={missionaryId} onChange={e=>setMissionaryId(e.target.value)} style={field}><option value="">Selecione</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label>Valor (R$)<input required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Ex.: 1.200,00" style={field}/></label>
 <label>Origem / identificação do apoio<input value={source} onChange={e=>setSource(e.target.value)} maxLength={180} placeholder="Igreja, campanha ou apoiador (opcional)" style={field}/></label>
 <label>Data<input type="date" required value={supportDate} onChange={e=>setSupportDate(e.target.value)} style={field}/></label>
 <label>Situação<select value={status} onChange={e=>setStatus(e.target.value)} style={field}><option value="confirmed">Confirmado — recurso recebido pela Escuta</option><option value="pledged">Comprometido — ainda não recebido</option></select></label>
 <label style={{display:"flex",alignItems:"center",gap:9}}><input type="checkbox" checked={recurring} onChange={e=>setRecurring(e.target.checked)}/> Apoio recorrente</label>
 {recurring&&<label>Periodicidade<select value={interval} onChange={e=>setInterval(e.target.value)} style={field}><option value="monthly">Mensal</option><option value="quarterly">Trimestral</option><option value="annual">Anual</option></select></label>}
 <label>Observações<textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={1000} rows={3} style={field}/></label>
 <button className="submit-button" disabled={saving||people.length===0}>{saving?"Salvando...":"Registrar apoio"}</button>
 </form></section>
 <section className="request-card"><h2 style={{marginTop:0}}>Histórico de apoios intermediados</h2>{entries.length===0?<p className="privacy-note">Nenhum apoio intermediado registrado.</p>:<div style={{display:"grid",gap:10}}>{entries.map(x=><article key={x.id} style={{borderTop:"1px solid var(--line)",paddingTop:12,display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><strong>{names.get(x.missionary_id)||"Missionário"} · {money(x.amount)}</strong><div className="privacy-note">{date(x.support_date)} · {x.source_name||"Origem não informada"} · {x.is_recurring?"Recorrente":"Pontual"}</div>{x.description&&<p>{x.description}</p>}</div><span className="report-status">{x.entry_status==="confirmed"?"Confirmado":"Comprometido"}</span></article>)}</div>}</section></>}
 </section></main>;
}
