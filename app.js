import {SHAPES,MATS,COLORS,RIBS,describe,shade,STYLE_OPTS,fullStyle,SKIES,TREE_COLORS,ORN_COLORS} from "./common.js";
import * as music from "./music.js";

// ---------- conexión con Supabase ----------
const SB="https://oonijfoocfalxbuhnrux.supabase.co",KEY="sb_publishable_-yMe3EXACoe6FoVk09-UFw__16577vg";
const ERR={arbol_no_existe:"Este árbol no existe.",caja_invalida:"Ese regalo no es válido. Elige forma, material y color.",firma:"Firma tu regalo con tu nombre.",mensaje:"Escribe un mensaje.",mensaje_enorme:"El mensaje es enorme (más de un millón de caracteres). Recórtalo un poco.",limite_hora:"Ya dejaste 5 regalos en este árbol en la última hora. Vuelve más tarde para dejar otro.",muchos:"Este árbol está recibiendo muchos regalos ahora mismo. Espera un minuto e inténtalo otra vez.",lleno:"Este árbol ya no tiene espacio para más regalos.",nombre:"Escribe un nombre de 1 a 40 letras.",limite_arboles:"Creaste muchos árboles seguidos. Espera un rato.",codigo:"Ese código no es correcto.",aun_no:"Todavía no es 25 de diciembre.",robot:"La comprobación de robot caducó. Vuelve a tocar «No soy un robot».",hiriente:"Tu mensaje parece hiriente y no se puede dejar. Si es una broma entre amigos, prueba a decirlo de otra forma.",foto:"La foto es demasiado grande o no es válida.",audio:"El audio es demasiado largo o no es válido.",tema:"Ese nombre de aviso no es válido."};
async function rpc(fn,args){
  let r;try{r=await fetch(`${SB}/rest/v1/rpc/${fn}`,{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify(args)})}catch{throw new Error("No hay conexión. Inténtalo otra vez.")}
  const j=await r.json().catch(()=>null);
  if(!r.ok){const m=j?.message||"";const e=new Error(ERR[m]||"Algo salió mal. Inténtalo otra vez.");e.code=m;throw e}
  return j;
}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- dibujo plano (mientras carga el 3D, o si el móvil no puede 3D) ----------
let uid=0;
function paint(mat,c,id){
  const h=COLORS[c]?.[1]||"#b3261e";let d="",f=h,op=1;
  if(mat==="ceramica"){d=`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(h,.45)}"/><stop offset=".35" stop-color="${h}"/><stop offset="1" stop-color="${shade(h,-.3)}"/></linearGradient>`;f=`url(#${id})`}
  else if(mat==="laton"){d=`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shade(h,-.35)}"/><stop offset=".3" stop-color="${shade(h,.6)}"/><stop offset=".5" stop-color="${h}"/><stop offset=".75" stop-color="${shade(h,.5)}"/><stop offset="1" stop-color="${shade(h,-.4)}"/></linearGradient>`;f=`url(#${id})`}
  else if(mat==="holografico"){d=`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(h,.3)}"/><stop offset=".3" stop-color="#9fe7f5"/><stop offset=".55" stop-color="#f6b6e8"/><stop offset=".8" stop-color="#fbe9a6"/><stop offset="1" stop-color="${h}"/></linearGradient>`;f=`url(#${id})`}
  else if(mat==="estampado"){d=`<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${h}"/><circle cx="5" cy="5" r="1.8" fill="${shade(h,.65)}"/></pattern>`;f=`url(#${id})`}
  else if(mat==="vidrio")op=.6;
  return{d,f,op};
}
function box(g,x,y,w){
  const id="p"+(uid++),{d,f,op}=paint(g.mat,g.color,id),rb=RIBS[g.ribbon]?.[1]||"#d8b04a";
  const h={cubo:w,alta:w*1.45,plana:w*.55,sombrerera:w*.85}[g.shape]||w,W=g.shape==="plana"?w*1.35:w,L=x-W/2,T=y-h,dark=shade(COLORS[g.color]?.[1]||"#b3261e",-.35);
  let s=`<defs>${d}</defs><ellipse cx="${x}" cy="${y+2}" rx="${W*.6}" ry="${w*.09}" fill="rgba(0,0,0,.28)"/>`;
  if(g.shape==="sombrerera"){const ry=W*.18;s+=`<path d="M${L} ${T+ry} V${y-ry} A${W/2} ${ry} 0 0 0 ${L+W} ${y-ry} V${T+ry}" fill="${f}" opacity="${op}" stroke="${dark}"/><rect x="${x-W*.06}" y="${T+ry}" width="${W*.12}" height="${h-ry}" fill="${rb}"/><ellipse cx="${x}" cy="${T+ry}" rx="${W/2+2}" ry="${ry}" fill="${f}" stroke="${dark}"/>`}
  else{const lid=Math.max(6,h*.18);s+=`<rect x="${L}" y="${T}" width="${W}" height="${h}" rx="3" fill="${f}" opacity="${op}" stroke="${dark}"/><rect x="${L-3}" y="${T}" width="${W+6}" height="${lid}" rx="3" fill="${f}" stroke="${dark}"/><rect x="${x-W*.06}" y="${T}" width="${W*.12}" height="${h}" fill="${rb}"/>`}
  const bw=w*.26;
  return s+`<ellipse cx="${x-bw*.6}" cy="${T-bw*.25}" rx="${bw*.65}" ry="${bw*.38}" transform="rotate(-20 ${x-bw*.6} ${T-bw*.25})" fill="none" stroke="${rb}" stroke-width="${w*.07}"/><ellipse cx="${x+bw*.6}" cy="${T-bw*.25}" rx="${bw*.65}" ry="${bw*.38}" transform="rotate(20 ${x+bw*.6} ${T-bw*.25})" fill="none" stroke="${rb}" stroke-width="${w*.07}"/><circle cx="${x}" cy="${T-2}" r="${w*.07}" fill="${rb}"/>`;
}
const SLOTS=[[300,600,62],[205,598,56],[395,598,56],[130,612,48],[470,612,48],[252,640,50],[350,642,50],[170,654,42],[430,654,42],[70,640,40],[530,640,40],[300,676,44],[110,684,36],[490,684,36]];
function treeSVG(list,st){
  const s0=fullStyle(st),tc=TREE_COLORS[s0.tree],oc=ORN_COLORS[s0.orn];
  let s=`<svg viewBox="0 0 600 700" role="img" aria-label="Árbol de Navidad con ${list.length} regalos debajo"><defs><radialGradient id="glow"><stop offset="0" stop-color="#ffe7a3" stop-opacity=".9"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient></defs><ellipse cx="300" cy="640" rx="290" ry="58" fill="rgba(255,255,255,.1)"/><rect x="284" y="540" width="32" height="62" rx="4" fill="#6b4226"/>`;
  [[120,90,215],[170,140,330],[240,190,450],[320,230,560]].forEach(([top,hw,bot],i)=>s+=`<path d="M300 ${top} Q${300-hw*.4} ${(top+bot)/2} ${300-hw} ${bot} Q300 ${bot+24} ${300+hw} ${bot} Q${300+hw*.4} ${(top+bot)/2} 300 ${top}Z" fill="${shade(tc,i*.04)}"/>`);
  [[282,206],[322,286],[258,350],[352,360],[300,390],[226,430],[376,436],[300,470]].forEach(([x,y],i)=>s+=`<circle cx="${x}" cy="${y}" r="9" fill="${oc[i%oc.length]}"/>`);
  if(s0.lights!=="ninguna")[[300,170],[262,230],[338,238],[240,300],[360,312],[214,380],[386,384],[262,402],[338,410],[196,456],[404,462],[250,476],[352,486]].forEach(([x,y],i)=>s+=`<g class="tw" style="animation-delay:${(i*.37)%2.4}s"><circle cx="${x}" cy="${y}" r="13" fill="url(#glow)"/><circle cx="${x}" cy="${y}" r="3" fill="#fff6d0"/></g>`);
  s+=`<circle cx="300" cy="110" r="44" fill="url(#glow)"/><path d="M300 78 L309 102 L334 103 L314 118 L321 142 L300 128 L279 142 L286 118 L266 103 L291 102Z" fill="#f2b84b"/>`;
  list.slice(0,SLOTS.length).map((g,i)=>[g,SLOTS[i]]).sort((a,b)=>a[1][1]-b[1][1]).forEach(([g,[x,y,w]])=>s+=`<g class="gift" data-id="${esc(g.id)}">${box(g,x,y,w)}</g>`);
  return s+"</svg>";
}

// ---------- 3D (se carga aparte para que la página aparezca enseguida) ----------
let S3D=null;
let why3D="";
const load3D=import("./scene3d.js").then(m=>{if(!m.ok)why3D="este dispositivo no tiene WebGL activado";return m.ok?m:null}).catch(e=>{why3D=String(e?.message||e).slice(0,140);return null});
load3D.then(m=>{const n=$("#no3d");if(!m&&n){n.hidden=false;n.textContent=`El árbol se muestra en 2D porque no se pudo cargar el 3D (${why3D}). Prueba a recargar la página.`}});
function previewInto(el,g){if(S3D)S3D.preview(el,g);else el.innerHTML=`<svg viewBox="0 0 200 130" aria-hidden="true">${box(g,100,118,70)}</svg>`}

// ---------- estado ----------
const tid=new URLSearchParams(location.search).get("a");
let T=null,gifts=[],letters=null,skew=0,scene=null,lastKey=null,style=fullStyle({}),draft={shape:"cubo",mat:"ceramica",color:"lacre",ribbon:"laton"};
const owners=()=>store.get("arbol-owner",{});
const myCode=()=>tid&&owners()[tid];
const mine=()=>store.get("arbol-mine",{});
const opened=()=>new Set(store.get("arbol-opened-"+tid,[]));
const now=()=>Date.now()+skew;
const openAt=()=>T?new Date(T.open_at).getTime():Infinity;
const isOpen=()=>now()>=openAt();
const link=id=>location.origin+location.pathname+"?a="+id;

document.addEventListener("click",e=>{const c=e.target.closest("[data-close]");if(c)c.closest("dialog").close()});
$("#helpB").onclick=()=>$("#dHelp").showModal();
function modal(html){$("#vBody").innerHTML=html;if(!$("#dView").open)$("#dView").showModal();return $("#vBody")}
async function copy(t,btn){const o=btn.textContent;try{await navigator.clipboard.writeText(t);btn.textContent="¡Copiado!"}catch{btn.textContent="Selecciona y copia a mano"}setTimeout(()=>btn.textContent=o,2000)}

// ---------- ambiente (colores de la página) ----------
function applySky(st){
  const k=SKIES[fullStyle(st).sky],r=document.documentElement.style;
  for(const v of["bg","bg2","ink","soft","hi","line","chip"])r.setProperty("--"+v,k[v]);
  document.querySelector('meta[name=theme-color]').content=k.bg;
}

// ---------- música ----------
const musicB=$("#musicB");
musicB.onclick=()=>{if(music.isPlaying()){music.stop();musicB.setAttribute("aria-pressed","false");store.set("arbol-music",false)}else if(music.start()){musicB.setAttribute("aria-pressed","true");store.set("arbol-music",true)}};
if(store.get("arbol-music",false))document.addEventListener("pointerdown",()=>{if(!music.isPlaying()&&store.get("arbol-music",false)&&music.start())musicB.setAttribute("aria-pressed","true")},{once:true});

// ---------- confeti ----------
function confetti(){
  if(reduce)return;const c=$("#fx"),x=c.getContext("2d"),W=c.width=innerWidth*devicePixelRatio,H=c.height=innerHeight*devicePixelRatio;
  const cols=["#f2b84b","#d94a3a","#2bb3c9","#ef8fb1","#8fae8c","#ffffff","#6a3fb5"];
  const P=Array.from({length:180},()=>({x:W/2+(Math.random()-.5)*W*.2,y:H*.45,vx:(Math.random()-.5)*W*.018,vy:-Math.random()*H*.022-H*.006,r:Math.random()*6+4,c:cols[Math.random()*cols.length|0],a:Math.random()*6,va:(Math.random()-.5)*.3}));
  const t0=performance.now();
  (function f(t){x.clearRect(0,0,W,H);const k=(t-t0)/2600;
    for(const p of P){p.vy+=H*.0006;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;x.save();x.globalAlpha=Math.max(0,1-k);x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()}
    if(k<1)requestAnimationFrame(f);else x.clearRect(0,0,W,H)})(t0);
}

// ---------- portada ----------
if(!tid){
  $("#homeV").hidden=false;applySky({});
  const DEMO=[{id:"x",shape:"cubo",mat:"ceramica",color:"lacre",ribbon:"laton"},{id:"y",shape:"alta",mat:"holografico",color:"cian",ribbon:"plata"},{id:"z",shape:"sombrerera",mat:"estampado",color:"pino",ribbon:"marfil"},{id:"w",shape:"plana",mat:"laton",color:"mostaza",ribbon:"lacre"},{id:"v",shape:"cubo",mat:"vidrio",color:"lavanda",ribbon:"rosado"}];
  $("#homeArt").innerHTML=treeSVG(DEMO,{});
  load3D.then(m=>{if(m){S3D=m;m.createScene($("#homeArt"),{style:{}}).setGifts(DEMO)}});
  const mt=Object.keys(owners());
  if(mt.length){$("#myTrees").hidden=false;$("#myTrees").innerHTML="Tus árboles: "+mt.map(id=>`<a href="?a=${encodeURIComponent(id)}">${esc(id)}</a>`).join(", ")}
  $("#cName").addEventListener("keydown",e=>{if(e.key==="Enter")$("#createB").click()});
  $("#createB").onclick=async()=>{
    const b=$("#createB"),name=$("#cName").value.trim();$("#cErr").hidden=true;
    if(!name){$("#cErr").textContent="Escribe tu nombre.";$("#cErr").hidden=false;return}
    b.disabled=true;b.textContent="Creando…";
    try{
      const r=await rpc("create_tree",{p_name:name,p_tz:Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"});
      const o=owners();o[r.id]=r.code;store.set("arbol-owner",o);
      const go=()=>{sessionStorage.setItem("arbol-new",r.id);location.href="?a="+encodeURIComponent(r.id)};
      modal(`<h2>Tu árbol está listo</h2><p>Este es tu <b>código de acceso</b>. Con él abres tus regalos el 25 desde cualquier teléfono. <b>Guárdalo bien:</b> si lo pierdes no hay forma de recuperarlo.</p><div class="code" id="cdv"></div><button class="btn sec" type="button" id="cc">Copiar código</button><p>Y este es el link para compartir:</p><div class="code sm" id="lk"></div><div class="actions"><button class="btn" type="button" id="go">Ir a mi árbol</button></div>`);
      $("#cdv").textContent=r.code;$("#lk").textContent=link(r.id);
      $("#cc").onclick=e=>copy(r.code,e.target);$("#go").onclick=go;
      $("#dView").addEventListener("close",go,{once:true});
    }catch(e){$("#cErr").textContent=e.message;$("#cErr").hidden=false}
    b.disabled=false;b.textContent="Crear mi árbol";
  };
}

// ---------- árbol ----------
function drawStage(){
  const key=gifts.map(g=>g.id).join()+"|"+JSON.stringify(style);
  if(S3D){
    if(!scene){scene=S3D.createScene($("#stage"),{onPick:view,style});$("#drag").hidden=false;lastKey=null}
    scene.setStyle(style);if(key!==lastKey)scene.setGifts(gifts);scene.setFestive(isOpen());
  }else if(key!==lastKey)$("#stage").innerHTML=treeSVG(gifts,style);
  lastKey=key;
}
function render(){
  if(!T)return;
  const n=gifts.length,code=myCode(),op=opened(),open=isOpen();
  $("#title").textContent=`El árbol de ${T.name}`;document.title=`El árbol de ${T.name}`;
  $("#count").textContent=n?`${n} ${n===1?"regalo":"regalos"} bajo el árbol`:"Todavía no hay regalos";
  $("#sub").textContent=open?(code?"Es Navidad: ya puedes abrir tus regalos.":`Los regalos de ${T.name} ya se abrieron. Aún puedes dejarle uno.`):"Déjale un regalo con un mensaje. Escribe todo lo que quieras: aquí no hay límite de palabras. Se abre el 25 de diciembre.";
  const cap=S3D?52:SLOTS.length;
  $("#note").textContent=n>cap?`Debajo del árbol se dibujan ${cap} cajas, pero todos los regalos cuentan: tócalos por su nombre aquí abajo.`:"";
  $("#names").innerHTML=gifts.map(g=>`<button type="button" data-id="${esc(g.id)}" class="${code&&open&&!op.has(g.id)?"new":""}">${esc(g.name)}</button>`).join("");
  $("#codeB").hidden=!!code;$("#ownerActs").hidden=!code;
  const pending=gifts.filter(g=>!op.has(g.id)).length;
  $("#openAllB").hidden=!(code&&open&&n);$("#openAllB").textContent=pending?`Abrir mis regalos (${pending})`:"Volver a ver mis regalos";
  drawStage();tick();
}
function tick(){
  if(!T)return;const ms=openAt()-now(),open=ms<=0;
  $("#cd").hidden=open;$("#cdDone").hidden=!open;
  if(!open){const s=Math.floor(ms/1000),parts=[[Math.floor(s/86400),"días"],[Math.floor(s/3600)%24,"horas"],[Math.floor(s/60)%60,"min"],[s%60,"seg"]];
    $("#cd").innerHTML=parts.map(([v,l])=>`<div><b>${String(v).padStart(2,"0")}</b><span>${l}</span></div>`).join("");
    $("#cd").setAttribute("aria-label",`Faltan ${parts[0][0]} días y ${parts[1][0]} horas para el 25 de diciembre`)}
  if(open&&!tick.was&&tick.was!==undefined){letters=null;load();confetti()}
  tick.was=open;
}
async function load(){
  try{
    const r=await rpc("get_tree",{p_id:tid});
    if(!r){$("#title").textContent="Este árbol no existe";$("#sub").textContent="Revisa el link que te pasaron.";$("#acts").hidden=true;$("#stage").hidden=true;return}
    T=r;gifts=r.gifts||[];skew=new Date(r.now)-Date.now();
    if(!$("#dStyle").open){style=fullStyle(r.style);applySky(style)}
    if(isOpen()&&myCode()&&!letters){try{letters=await rpc("open_gifts",{p_tree:tid,p_code:myCode()})}catch{}}
    const code=myCode();
    if(code){const seen=store.get("arbol-seen-"+tid,null),n=gifts.length;
      if(seen!==null&&n>seen){$("#news").hidden=false;$("#news").textContent=`${n-seen} ${n-seen===1?"regalo nuevo":"regalos nuevos"} desde tu última visita`}
      store.set("arbol-seen-"+tid,n)}
    render();
    if(sessionStorage.getItem("arbol-new")===tid){sessionStorage.removeItem("arbol-new");openStyle(true)}
  }catch(e){$("#count").textContent=e.message}
}
if(tid){
  $("#treeV").hidden=false;load();
  load3D.then(m=>{if(m){S3D=m;lastKey=null;if(T)drawStage()}});
  setInterval(tick,1000);
  setInterval(()=>{if(!document.hidden&&!document.querySelector("dialog[open]"))load()},30000);
}
$("#names").addEventListener("click",e=>{const b=e.target.closest("button[data-id]");if(b)view(b.dataset.id)});
$("#stage").addEventListener("click",e=>{const g=e.target.closest(".gift");if(g)view(g.dataset.id)});

// ---------- dueño ----------
$("#shareB").onclick=()=>{
  modal(`<h2>Comparte tu árbol</h2><p>Quien entre con este link puede dejarte un regalo, sin cuenta. Solo tú los abres.</p><div class="code sm" id="lk"></div><div class="actions"><button class="btn sec" type="button" data-close>Cerrar</button><button class="btn" type="button" id="cl">Copiar link</button></div>`);
  $("#lk").textContent=link(tid);$("#cl").onclick=e=>copy(link(tid),e.target);
};
$("#setB").onclick=async()=>{
  const v=modal(`<h2>Ajustes de tu árbol</h2>
  <label class="lab" for="rn">Nombre que sale en el árbol</label><input id="rn" maxlength="40"><div class="actions"><button class="btn sec" type="button" id="rs">Guardar nombre</button></div>
  <div class="sec2"><div class="lab">Tu código de acceso</div><p class="mut">Con él abres tus regalos el 25 desde cualquier teléfono.</p><div class="code" id="cdv"></div><div class="actions"><button class="btn sec" type="button" id="cc">Copiar código</button></div></div>
  <div class="sec2"><div class="lab">Avisos en tu teléfono</div><p class="mut">Te llega una notificación cada vez que alguien te deja un regalo (sin el mensaje, claro). Usa la app gratuita <b>ntfy</b>: no pide cuenta.</p><div id="ntf">Cargando…</div></div>
  <p class="err" id="sE" hidden></p><div class="actions"><button class="btn" type="button" data-close>Cerrar</button></div>`);
  $("#rn").value=T.name;$("#cdv").textContent=myCode();$("#cc").onclick=e=>copy(myCode(),e.target);
  const err=m=>{$("#sE").textContent=m;$("#sE").hidden=false};
  $("#rs").onclick=async e=>{try{await rpc("rename_tree",{p_tree:tid,p_code:myCode(),p_name:$("#rn").value});e.target.textContent="Guardado";load()}catch(x){err(x.message)}};
  const paintN=topic=>{
    const box=$("#ntf");
    if(!topic){box.innerHTML=`<button class="btn sec" type="button" id="nOn">Activar avisos</button>`;
      $("#nOn").onclick=async()=>{const t="arbol-"+tid+"-"+crypto.getRandomValues(new Uint32Array(2)).join("").slice(0,12);try{await rpc("set_notify",{p_tree:tid,p_code:myCode(),p_topic:t,p_url:link(tid)});paintN(t)}catch(x){err(x.message)}};return}
    box.innerHTML=`<p>1. Instala <b>ntfy</b> en tu teléfono (App Store o Google Play) o abre <a href="https://ntfy.sh/${encodeURIComponent(topic)}" target="_blank" rel="noopener">ntfy.sh/${esc(topic)}</a> en el navegador.</p><p>2. Toca «+» / «Subscribe to topic» y escribe este nombre:</p><div class="code sm" id="tp"></div><div class="actions"><button class="btn sec" type="button" id="tc">Copiar nombre</button><button class="lnk" type="button" id="nOff">Desactivar avisos</button></div><p class="mut">No lo compartas: quien lo tenga ve los avisos (solo quién te dejó regalo).</p>`;
    $("#tp").textContent=topic;$("#tc").onclick=e=>copy(topic,e.target);
    $("#nOff").onclick=async()=>{try{await rpc("set_notify",{p_tree:tid,p_code:myCode(),p_topic:null});paintN(null)}catch(x){err(x.message)}};
  };
  try{const s=await rpc("tree_settings",{p_tree:tid,p_code:myCode()});paintN(s.topic)}catch(x){$("#ntf").textContent=x.message}
};
$("#codeB").onclick=()=>{
  modal(`<h2>Entra a tu árbol</h2><p>Escribe el código de acceso que te dio la página al crear el árbol.</p><input id="ec" placeholder="XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off"><p class="err" id="ecE" hidden></p><div class="actions"><button class="btn sec" type="button" data-close>Cancelar</button><button class="btn" type="button" id="eg">Entrar</button></div>`);
  $("#eg").onclick=async()=>{const c=$("#ec").value.trim().toUpperCase();try{if(!await rpc("check_owner",{p_tree:tid,p_code:c}))throw new Error("Ese código no es correcto.");const o=owners();o[tid]=c;store.set("arbol-owner",o);$("#dView").close();letters=null;load()}catch(e){$("#ecE").textContent=e.message;$("#ecE").hidden=false}};
};

// ---------- personalizar ----------
$("#styleB").onclick=()=>openStyle(false);
function openStyle(first){
  const before={...style},d=$("#dStyle");let saved=false;
  $("#sBody").innerHTML=`<h2>${first?"Dale tu estilo a tu árbol":"Personaliza tu árbol"}</h2><p class="mut">Los cambios se ven en el árbol mientras eliges.</p>`+
    Object.entries(STYLE_OPTS).map(([k,{label,opts}])=>`<div><div class="lab">${label}</div><div class="opts">${Object.entries(opts).map(([v,l])=>`<button type="button" class="opt" data-k="${k}" data-v="${v}" aria-pressed="${style[k]===v}">${l}</button>`).join("")}</div></div>`).join("")+
    `<p class="err" id="stE" hidden></p><div class="actions"><button class="btn sec" type="button" id="stC">${first?"Ahora no":"Cancelar"}</button><button class="btn" type="button" id="stS">Guardar</button></div>`;
  $("#sBody").onclick=e=>{const b=e.target.closest(".opt");if(!b)return;style={...style,[b.dataset.k]:b.dataset.v};
    b.parentElement.querySelectorAll(".opt").forEach(o=>o.setAttribute("aria-pressed",o===b));applySky(style);drawStage()};
  $("#stC").onclick=()=>d.close();
  $("#stS").onclick=async()=>{const b=$("#stS");b.disabled=true;b.textContent="Guardando…";
    try{style=fullStyle(await rpc("set_style",{p_tree:tid,p_code:myCode(),p_style:style}));saved=true;d.close()}catch(e){$("#stE").textContent=e.message;$("#stE").hidden=false}
    b.disabled=false;b.textContent="Guardar"};
  d.addEventListener("close",()=>{if(!saved){style=before;applySky(style);drawStage()}},{once:true});
  d.showModal();
  const st=$("#stage");scrollTo({top:Math.max(0,st.getBoundingClientRect().top+scrollY-8),behavior:reduce?"auto":"smooth"});
}

// ---------- dejar un regalo ----------
function opts(){
  const mk=(el,obj,key,sw)=>$(el).innerHTML=Object.entries(obj).map(([k,v])=>sw?`<button type="button" class="opt sw" data-k="${key}" data-v="${k}" aria-pressed="${draft[key]===k}" aria-label="${v[0]}" title="${v[0]}" style="background:${v[1]}"></button>`:`<button type="button" class="opt" data-k="${key}" data-v="${k}" aria-pressed="${draft[key]===k}">${Array.isArray(v)?v[0]:v}</button>`).join("");
  mk("#oShape",SHAPES,"shape");mk("#oMat",MATS,"mat");mk("#oColor",COLORS,"color",1);mk("#oRib",RIBS,"ribbon",1);
  previewInto($("#prev"),draft);
}
$("#step1").addEventListener("click",e=>{const b=e.target.closest(".opt");if(!b)return;draft[b.dataset.k]=b.dataset.v;opts();$(`.opt[data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`)?.focus()});
const words=t=>(t.trim().match(/\S+/g)||[]).length;
const msgEl=$("#iMsg");
msgEl.addEventListener("input",()=>{const n=words(msgEl.value);$("#wc").textContent=`${n.toLocaleString("es")} ${n===1?"palabra":"palabras"} · sin límite`;store.set("arbol-draft-"+tid,msgEl.value)});
$("#tools").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  const s=msgEl.selectionStart,en=msgEl.selectionEnd,v=msgEl.value;
  if(b.dataset.wrap){const w=b.dataset.wrap,sel=v.slice(s,en)||"texto";msgEl.value=v.slice(0,s)+w+sel+w+v.slice(en);msgEl.setSelectionRange(s+w.length,s+w.length+sel.length)}
  else{const t=b.textContent;msgEl.value=v.slice(0,s)+t+v.slice(en);msgEl.setSelectionRange(s+t.length,s+t.length)}
  msgEl.focus();msgEl.dispatchEvent(new Event("input"))});
$("#tools").insertAdjacentHTML("beforeend",["🎄","❤️","✨","🎁","⭐","❄️","😊","😂","🥹","🤗","🥂","🙏"].map(e=>`<button type="button" aria-label="Añadir ${e}">${e}</button>`).join(""));
function step(n){$("#step1").hidden=n!==1;$("#step2").hidden=n!==2}

// foto (se reduce en el teléfono antes de enviarla)
let photo=null,audio=null;
const toB64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=rej;r.readAsDataURL(blob)});
function mediaMsg(t){$("#mediaMsg").textContent=t||"";$("#mediaMsg").hidden=!t}
$("#iPhoto").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;mediaMsg("Preparando la foto…");
  try{
    const img=await createImageBitmap(f,{imageOrientation:"from-image"}).catch(()=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(f)}));
    let max=1600,q=.82,blob;
    for(let i=0;i<6;i++){const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);blob=await new Promise(r=>c.toBlob(r,"image/jpeg",q));if(blob.size<1.6e6)break;max*=.8;q-=.06}
    photo={b64:await toB64(blob),mime:"image/jpeg"};
    $("#photoImg").src=URL.createObjectURL(blob);$("#photoBox").hidden=false;mediaMsg("");
  }catch{mediaMsg("No pudimos leer esa foto. Prueba con otra.")}
};
$("#photoX").onclick=()=>{photo=null;$("#photoBox").hidden=true};
// voz
let rec=null,recT=null;
$("#recB").onclick=async()=>{
  const b=$("#recB");
  if(rec){rec.stop();return}
  if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia){mediaMsg("Este navegador no deja grabar audio.");return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch{mediaMsg("Necesitamos permiso para usar el micrófono.");return}
  const type=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus","audio/webm"].find(t=>MediaRecorder.isTypeSupported?.(t))||"";
  rec=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:32000}:{});const chunks=[],t0=Date.now();
  rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  rec.onstop=async()=>{clearInterval(recT);stream.getTracks().forEach(t=>t.stop());b.textContent="Grabar mensaje de voz";
    const mime=(rec.mimeType||type||"audio/webm").toLowerCase(),blob=new Blob(chunks,{type:mime});rec=null;
    if(!blob.size){mediaMsg("No se grabó nada. Inténtalo otra vez.");return}
    audio={b64:await toB64(blob),mime};$("#audioEl").src=URL.createObjectURL(blob);$("#audioBox").hidden=false;mediaMsg("")};
  rec.start(1000);
  recT=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);b.textContent=`Detener (${Math.floor(s/60)}:${String(s%60).padStart(2,"0")} / 3:00)`;if(s>=180)rec?.stop()},250);
  b.textContent="Detener (0:00 / 3:00)";mediaMsg("Grabando… habla cerca del teléfono.");
};
$("#audioX").onclick=()=>{audio=null;$("#audioBox").hidden=true};

// "no soy un robot": prueba de trabajo con SHA-256
let solved=null,solving=null;
async function solve(){
  const {c}=await rpc("get_challenge",{});const enc=new TextEncoder();
  for(let n=0;;n+=256){
    const hs=await Promise.all(Array.from({length:256},(_,i)=>crypto.subtle.digest("SHA-256",enc.encode(c+(n+i)))));
    for(let i=0;i<256;i++){const b=new Uint8Array(hs[i]);if(b[0]===0&&b[1]===0)return{c,nonce:String(n+i),t:Date.now()}}
  }
}
function robot(){
  const b=$("#robotB");
  if(solved&&Date.now()-solved.t<12*60e3)return Promise.resolve(solved);
  if(solving)return solving;
  b.className="robot busy";$("#robotT").textContent="Comprobando…";
  solving=solve().then(s=>{solved=s;b.className="robot done";$("#robotB i").textContent="✓";$("#robotT").textContent="Comprobado: no eres un robot";return s})
    .catch(e=>{b.className="robot";$("#robotB i").textContent="";$("#robotT").textContent="No soy un robot";throw e}).finally(()=>solving=null);
  return solving;
}
$("#robotB").onclick=()=>robot().catch(e=>err(e.message));

$("#leaveB").onclick=()=>{
  if(!T)return;const nm=T.name;
  $("#gTitle").textContent=`Un regalo para ${nm}`;
  msgEl.placeholder=`Lo que quieras decirle a ${nm}. Sin límite: escribe todo lo que sientas.`;
  $("#hint").textContent=isOpen()?`${nm} ya abrió sus regalos, pero el tuyo también le llegará.`:`Solo ${nm} lo leerá, el 25 de diciembre.`;
  if(!msgEl.value)msgEl.value=store.get("arbol-draft-"+tid,"");
  if(!$("#iName").value)$("#iName").value=store.get("arbol-name","");
  msgEl.dispatchEvent(new Event("input"));
  $("#gErr").hidden=true;opts();step(1);$("#dGift").showModal();
};
$("#nextB").onclick=()=>{step(2);$("#iName").focus()};
$("#backB").onclick=()=>{step(1);previewInto($("#prev"),draft)};
function err(t){$("#gErr").textContent=t;$("#gErr").hidden=false}
$("#sendB").onclick=async()=>{
  const name=$("#iName").value.trim(),msg=msgEl.value;
  if(!name)return err("Firma tu regalo con tu nombre.");
  if(!msg.trim())return err(`Escribe un mensaje: es lo que ${T.name} abrirá el 25.`);
  if(rec)return err("Termina de grabar el audio primero.");
  const b=$("#sendB");b.disabled=true;$("#gErr").hidden=true;
  const send=async()=>{const p=await robot();b.textContent="Dejando tu regalo…";
    return rpc("leave_gift",{p_tree:tid,p_shape:draft.shape,p_mat:draft.mat,p_color:draft.color,p_ribbon:draft.ribbon,p_name:name,p_message:msg,p_ch:p.c,p_nonce:p.nonce,
      p_photo:photo?.b64??null,p_photo_mime:photo?.mime??null,p_audio:audio?.b64??null,p_audio_mime:audio?.mime??null})};
  try{
    b.textContent="Comprobando…";let r;
    try{r=await send()}catch(e){if(e.code!=="robot")throw e;solved=null;r=await send()}
    solved=null;$("#robotB").className="robot";$("#robotB i").textContent="";$("#robotT").textContent="No soy un robot";
    const m=mine();m[r.id]=r.del;store.set("arbol-mine",m);store.set("arbol-name",name);
    try{localStorage.removeItem("arbol-draft-"+tid)}catch{}
    msgEl.value="";photo=audio=null;$("#photoBox").hidden=$("#audioBox").hidden=true;$("#dGift").close();
    await load();confetti();$("#note").textContent="¡Listo! Tu regalo está bajo el árbol.";
  }catch(e){if(e.code==="robot")solved=null;err(e.message+(e.code==="hiriente"?"":" Tu mensaje sigue aquí."))}
  b.disabled=false;b.textContent="Dejar bajo el árbol";
};

// ---------- ver y abrir regalos ----------
const fmt=t=>new Date(t).toLocaleString("es",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});
function formatMsg(t){
  const only=t.trim();
  if(only.length<=24&&/^[\p{Extended_Pictographic}‍️\s]+$/u.test(only))return{html:esc(only),big:true};
  const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*(?!\s)(.+?)\*/g,"$1<i>$2</i>").replace(/\n/g,"<br>");
  return{html:t.split(/\n\s*\n/).map(p=>`<p>${inline(p)}</p>`).join(""),big:false};
}
const MIME_IMG=/^image\/(jpeg|png|webp)$/,MIME_AUD=/^audio\/[a-z0-9.+-]+(;[ a-z0-9=.,"-]*)?$/;
async function showLetter(g,el,animate){
  const L=document.createElement("div");L.className="letter"+(animate?" reveal":"");L.textContent="Abriendo…";el.replaceWith(L);
  try{
    if(!letters||!(g.id in letters))letters=await rpc("open_gifts",{p_tree:tid,p_code:myCode()});
    const it=letters[g.id];if(!it){L.textContent="Este regalo ya no está.";return}
    const f=formatMsg(it.m);let media="";
    if(it.p||it.a){try{const m=await rpc("open_media",{p_tree:tid,p_code:myCode(),p_id:g.id});
      if(m.photo&&MIME_IMG.test(m.photo_mime||""))media+=`<img alt="Foto de ${esc(g.name)}" src="data:${m.photo_mime};base64,${m.photo.replace(/[^A-Za-z0-9+/=]/g,"")}">`;
      if(m.audio&&MIME_AUD.test(m.audio_mime||""))media+=`<audio controls src="data:${esc(m.audio_mime)};base64,${m.audio.replace(/[^A-Za-z0-9+/=]/g,"")}"></audio>`}catch{media=`<p class="mut">No pudimos cargar la foto o el audio.</p>`}}
    L.classList.toggle("big",f.big&&!media);L.innerHTML=media+f.html;
  }catch(e){L.textContent=e.message}
}
async function view(id,seq){
  const g=gifts.find(x=>x.id===id);if(!g)return;
  const code=myCode(),open=isOpen(),del=mine()[id],canDel=del&&!open&&now()-new Date(g.t)<864e5,idx=gifts.indexOf(g),ownerOpen=code&&open,first=ownerOpen&&!opened().has(id);
  const v=modal(`<div class="prev" style="height:180px"></div><h2></h2><p class="mut" id="vd"></p><div id="slot"></div><p class="err" id="vE" hidden></p><div class="actions" id="va"></div>${ownerOpen&&gifts.length>1?`<div class="nav"><button class="btn sec" type="button" id="pv" ${idx?"":"disabled"}>← Anterior</button><span class="mut">${idx+1} de ${gifts.length}</span><button class="btn sec" type="button" id="nx" ${idx<gifts.length-1?"":"disabled"}>Siguiente →</button></div>`:""}`);
  previewInto(v.querySelector(".prev"),g);
  v.querySelector("h2").textContent=`De ${g.name}`;
  const p=$("#vd"),A=$("#va");p.textContent=`${describe(g)}. Dejado el ${fmt(g.t)}.`;
  let acts="";
  if(ownerOpen&&first)acts+=`<button class="btn" type="button" id="opB">Abrir regalo</button>`;
  else if(ownerOpen)showLetter(g,$("#slot"),false);
  else if(code)p.textContent+=" Se abre el 25 de diciembre.";
  else if(canDel)p.textContent+=" Es tuyo: puedes borrarlo durante 24 horas.";
  if(canDel)acts+=`<button class="btn danger" type="button" id="delB">Borrar mi regalo</button>`;
  if(code)acts=`<button class="lnk" type="button" id="rmB">Quitar este regalo</button>`+acts;
  A.innerHTML=acts+`<button class="btn ${acts.includes('id="opB"')?"sec":""}" type="button" data-close>${ownerOpen?"Volver al árbol":"Cerrar"}</button>`;
  $("#pv")?.addEventListener("click",()=>view(gifts[idx-1].id,true));
  $("#nx")?.addEventListener("click",()=>view(gifts[idx+1].id,true));
  $("#opB")?.addEventListener("click",async e=>{
    e.target.remove();
    if(S3D)await S3D.openPreview();
    const o=opened();o.add(id);store.set("arbol-opened-"+tid,[...o]);confetti();
    await showLetter(g,$("#slot"),true);render();
  });
  $("#delB")?.addEventListener("click",async e=>{const d=e.target;d.disabled=true;d.textContent="Borrando…";
    try{if(!await rpc("delete_gift",{p_id:id,p_del:del}))throw 0;const m=mine();delete m[id];store.set("arbol-mine",m);$("#dView").close();await load();$("#note").textContent="Borraste tu regalo."}
    catch{d.disabled=false;d.textContent="Ya no se puede borrar"}});
  $("#rmB")?.addEventListener("click",e=>{
    const b=e.target;if(b.dataset.sure){b.disabled=true;rpc("owner_delete_gift",{p_tree:tid,p_code:code,p_id:id}).then(()=>{$("#dView").close();load()}).catch(x=>{$("#vE").textContent=x.message;$("#vE").hidden=false;b.disabled=false});return}
    b.dataset.sure=1;b.textContent=`¿Seguro? Se borra para siempre. Toca otra vez para quitarlo`;});
}
$("#openAllB").onclick=()=>{const op=opened(),g=gifts.find(x=>!op.has(x.id))||gifts[0];if(g)view(g.id,true)};
