import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {Mail, Inbox, CircleCheck, CircleDot, ChevronRight, PenLine, Plus, LifeBuoy, Github, Layers, Headphones} from "lucide-react";
import TicketForm from "./TicketForm";
import TicketThread from "./TicketThread";
import {tickets,ticketNumber,formatDate} from "./support";
import "./style.css";

function App() {
  const [rows,setRows] = useState(null), [active,setActive] = useState(null);
  const [filter,setFilter] = useState("All"), [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const detailPanel = useRef(null), version = useRef(0);
  async function load() {
    try {setRows(await tickets()); setError("");}
    catch(err) {setError(err.message);}
  }
  useEffect(()=>{load();},[]);
  async function open(id, scroll=true) {
    const current = ++version.current;
    try {
      const item = await tickets("/"+id);
      if (current !== version.current) return;
      setActive(item); setError("");
      setRows(old=>old.map(row=>row.id===id?item:row).sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at)));
      if (scroll) focusPanel();
    } catch(err) {if(current===version.current) setError(err.message);}
  }
  function focusPanel() {
    requestAnimationFrame(()=>{if(window.innerWidth<800) detailPanel.current?.scrollIntoView({block:"start"});detailPanel.current?.focus({preventScroll:true});});
  }
  function close(){version.current++; setActive(null);setNotice("");}
  function created(item) {
    version.current++; setRows(old=>[item,...old]);setFilter("All");
    setActive({...item,messages:[]});setNotice("Ticket submitted.");focusPanel();
  }
  const visible = (rows || []).filter(r=>filter==="All" || (filter==="Active" ? r.status!=="Resolved" : r.status==="Resolved"));
  return <><header><div className="header-inner">
    <a className="brand" href="#customer"><span><Layers size={23}/></span>Postroom</a>
    <nav aria-label="Dashboards"><a href="#customer" aria-current="page"><Inbox size={16}/>Customer dashboard</a></nav>
    <a className="source" href="https://github.com/Omkar-56/QuoteDesk"><Github size={16}/> <span>Source code</span></a>
  </div></header>
  <main><div className="intro"><div><h1>Customer dashboard</h1><p>Open a support ticket and follow the conversation here.</p></div>
    <div className="postmark" aria-hidden="true"><i/><b/><Mail size={52} strokeWidth={1.2}/></div>
  </div>
  {error && <div role="alert">{error} <button onClick={load}>Retry</button></div>}
  {notice && <p className="notice" role="status">{notice}</p>}
  <div className="desk"><section className="paper inbox">
    <div className="inbox-title"><h2><Inbox size={20}/>My tickets</h2><button className="new" onClick={()=>{close();focusPanel();}}><Plus size={15}/>New ticket</button></div>
    <div className="filters" aria-label="Filter tickets">{["All","Active","Resolved"].map(name=><button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}</button>)}</div>
    {!rows ? <p className="empty">Loading tickets…</p> : !visible.length ? <p className="empty">No tickets in this view.</p> : visible.map(row=><button className={"ticket-row "+(row.id===active?.id?"selected":"")} onClick={()=>{setNotice("");open(row.id);}} key={row.id}>
      <div className="rowtop"><span className="mono">{ticketNumber(row.id)}</span><span className={"badge "+(row.status==="Resolved"?"resolved":"")}>{row.status==="Resolved"?<CircleCheck size={12}/>:<CircleDot size={12}/>}{row.status}</span></div>
      <strong>{row.subject}</strong><div className="rowfoot"><span>{row.category} · {formatDate(row.updated_at)}{row.sample?" · Sample":""}</span><ChevronRight size={16}/></div>
    </button>)}
  </section><div ref={detailPanel} tabIndex="-1" className="detail">
    {active?<TicketThread key={active.id} ticket={active} onClose={close} onChange={open}/>:rows?<TicketForm onCreated={created}/>:null}
  </div></div><footer><LifeBuoy size={15}/>Private demo workspace</footer>
  </main></>;
}
createRoot(document.getElementById("root")).render(<App/>);
