"use strict";
/* =====================================================================
   WinSim — a loving, detailed browser simulation of Windows XP & Vista.
   Boot loader → boot → login → desktop. Real window manager, themed
   chrome, working apps. All client-side; nothing leaves the page.
   ===================================================================== */

const $=id=>document.getElementById(id);
const el=(tag,cls,html)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(html!==undefined)n.innerHTML=html;return n};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const USER="Sourav";

/* ---------- persistent state ---------- */
let state={os:"xp", wall:{xp:"bliss",vista:"aurora"}, notes:{}};
try{ Object.assign(state, JSON.parse(localStorage.getItem("winsim")||"{}")); }catch(e){}
function save(){ try{ localStorage.setItem("winsim", JSON.stringify(state)); }catch(e){} }

/* ---------- audio (procedural approximations, not the real sounds) ---------- */
const Snd=(()=>{
  let ac=null;
  const ok=()=>{ if(!ac){ try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){} } if(ac&&ac.state==="suspended")ac.resume(); return !!ac };
  function note(f,t0,dur,vol,type="sine"){
    const o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.value=f;
    g.gain.setValueAtTime(0.0001,t0);
    g.gain.linearRampToValueAtTime(vol,t0+.03);
    g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+dur+.05);
  }
  return {
    unlock:ok,
    startup(){ if(!ok())return; const t=ac.currentTime;
      // a gentle rising four-note chime (an homage, not the original)
      note(392,t,.9,.12); note(523.25,t+.12,.9,.12); note(659.25,t+.28,1.1,.12); note(783.99,t+.5,1.6,.14);
      note(196,t,1.8,.07,"triangle");
    },
    shutdown(){ if(!ok())return; const t=ac.currentTime;
      note(783.99,t,.7,.12); note(587.33,t+.18,.8,.12); note(392,t+.4,1.4,.13); note(147,t+.4,1.6,.06,"triangle");
    },
    click(){ if(!ok())return; note(1200,ac.currentTime,.03,.05,"square"); },
    ding(){ if(!ok())return; const t=ac.currentTime; note(830,t,.5,.14); note(620,t+.02,.5,.1); },
    balloon(){ if(!ok())return; const t=ac.currentTime; note(523,t,.12,.1); note(783,t+.1,.2,.1); },
    error(){ if(!ok())return; const t=ac.currentTime; note(415,t,.35,.15,"square"); note(311,t+.02,.4,.12,"square"); },
  };
})();

/* ---------- icons: small hand-built SVGs ---------- */
function svg(inner,vb="0 0 32 32",size=32){return `<svg width="${size}" height="${size}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`}
const IC={
  flag:(s=32)=>svg(`<g transform="rotate(-4 16 16)">
    <path d="M3 6 q6 -4 12 0 v9 q-6 -4 -12 0 z" fill="#e33e2b"/>
    <path d="M17 6 q6 -4 12 0 v9 q-6 -4 -12 0 z" fill="#6cb33f"/>
    <path d="M3 17 q6 -4 12 0 v9 q-6 -4 -12 0 z" fill="#2f6fd6"/>
    <path d="M17 17 q6 -4 12 0 v9 q-6 -4 -12 0 z" fill="#f5b400"/></g>`,"0 0 32 32",s),
  computer:(s=32)=>svg(`<rect x="3" y="4" width="26" height="18" rx="2" fill="#d6d3ce" stroke="#5a5a5a"/><rect x="6" y="7" width="20" height="12" fill="#3a6ea5"/><rect x="12" y="24" width="8" height="3" fill="#b8b4ae"/><rect x="8" y="27" width="16" height="3" rx="1" fill="#d6d3ce" stroke="#5a5a5a"/>`,"0 0 32 32",s),
  folder:(s=32)=>svg(`<path d="M2 8 h10 l3 4 h15 v14 a2 2 0 0 1 -2 2 h-24 a2 2 0 0 1 -2 -2 z" fill="#f7cd58" stroke="#b8860b"/><path d="M2 8 v-2 a2 2 0 0 1 2 -2 h7 l3 4z" fill="#f9dd7f" stroke="#b8860b"/>`,"0 0 32 32",s),
  mydocs:(s=32)=>svg(`<path d="M2 8 h10 l3 4 h15 v14 a2 2 0 0 1 -2 2 h-24 a2 2 0 0 1 -2 -2 z" fill="#f7cd58" stroke="#b8860b"/><rect x="10" y="14" width="12" height="14" fill="#fff" stroke="#888"/><line x1="12" y1="18" x2="20" y2="18" stroke="#7aa"/><line x1="12" y1="21" x2="20" y2="21" stroke="#7aa"/><line x1="12" y1="24" x2="18" y2="24" stroke="#7aa"/>`,"0 0 32 32",s),
  recycle:(s=32)=>svg(`<path d="M8 10 h16 l-2 18 a2 2 0 0 1 -2 2 h-8 a2 2 0 0 1 -2 -2 z" fill="#e8f4fb" stroke="#5a8db8" opacity=".92"/><ellipse cx="16" cy="10" rx="8" ry="2.6" fill="#cfe6f5" stroke="#5a8db8"/><path d="M13 15 l2 3 -2 3 M19 15 l-2 3 2 3" stroke="#2e7d32" fill="none" stroke-width="1.6"/>`,"0 0 32 32",s),
  ie:(s=32)=>svg(`<circle cx="16" cy="16" r="11" fill="#2f9be8"/><path d="M9 16 a7 7 0 0 1 14 0 h-4 a3 3 0 0 0 -6 0 z" fill="#fff"/><path d="M9 16 h4 a3 3 0 0 0 6 0 h4 a7 7 0 0 1 -14 0z" fill="#cfeaff"/><path d="M3 21 q7 6 18 1 q6 -3 8 -9 q1 8 -6 13 q-9 6 -17 0 q-2 -2 -3 -5z" fill="#f5b400"/>`,"0 0 32 32",s),
  notepad:(s=32)=>svg(`<rect x="7" y="3" width="18" height="26" fill="#fff" stroke="#7a7a7a"/><line x1="10" y1="9" x2="22" y2="9" stroke="#88a"/><line x1="10" y1="13" x2="22" y2="13" stroke="#88a"/><line x1="10" y1="17" x2="22" y2="17" stroke="#88a"/><line x1="10" y1="21" x2="18" y2="21" stroke="#88a"/><path d="M22 24 l5 -5 2 2 -5 5 -3 1z" fill="#f7cd58" stroke="#b8860b"/>`,"0 0 32 32",s),
  mine:(s=32)=>svg(`<circle cx="16" cy="17" r="8" fill="#222"/><line x1="16" y1="5" x2="16" y2="29" stroke="#222" stroke-width="2"/><line x1="4" y1="17" x2="28" y2="17" stroke="#222" stroke-width="2"/><line x1="8" y1="9" x2="24" y2="25" stroke="#222" stroke-width="2"/><line x1="24" y1="9" x2="8" y2="25" stroke="#222" stroke-width="2"/><circle cx="13" cy="14" r="2.4" fill="#fff"/>`,"0 0 32 32",s),
  paint:(s=32)=>svg(`<path d="M16 4 a12 11 0 1 0 0 22 c-4 -3 -2 -6 1 -6 h4 a7 7 0 0 0 7 -7 c0 -5 -5 -9 -12 -9z" fill="#e8e4da" stroke="#7a7a7a"/><circle cx="10" cy="12" r="2.2" fill="#e33e2b"/><circle cx="16" cy="9" r="2.2" fill="#2f6fd6"/><circle cx="22" cy="12" r="2.2" fill="#6cb33f"/><circle cx="9" cy="18" r="2.2" fill="#f5b400"/>`,"0 0 32 32",s),
  calc:(s=32)=>svg(`<rect x="6" y="3" width="20" height="26" rx="2" fill="#d6e4f0" stroke="#5a7a9a"/><rect x="9" y="6" width="14" height="5" fill="#eaf6e8" stroke="#888"/><g fill="#4a6a8a">${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${9+c*5}" y="${14+r*5}" width="4" height="4" rx="1"/>`).join("")).join("")}</g>`,"0 0 32 32",s),
  cmd:(s=32)=>svg(`<rect x="3" y="5" width="26" height="22" rx="2" fill="#000" stroke="#888"/><rect x="3" y="5" width="26" height="4" rx="2" fill="#d6d3ce"/><path d="M7 13 l4 4 -4 4" stroke="#ccc" fill="none" stroke-width="2"/><line x1="13" y1="21" x2="19" y2="21" stroke="#ccc" stroke-width="2"/>`,"0 0 32 32",s),
  display:(s=32)=>svg(`<rect x="3" y="4" width="26" height="18" rx="2" fill="#d6d3ce" stroke="#5a5a5a"/><rect x="6" y="7" width="20" height="12" fill="url(#dg)"/><defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4aa3e8"/><stop offset="1" stop-color="#7bd06a"/></linearGradient></defs><rect x="12" y="24" width="8" height="3" fill="#b8b4ae"/><rect x="8" y="27" width="16" height="3" rx="1" fill="#d6d3ce" stroke="#5a5a5a"/>`,"0 0 32 32",s),
  cards:(s=32)=>svg(`<rect x="5" y="7" width="14" height="20" rx="2" fill="#fff" stroke="#888" transform="rotate(-8 12 17)"/><rect x="13" y="6" width="14" height="20" rx="2" fill="#fff" stroke="#888" transform="rotate(7 20 16)"/><path d="M20 12 c-2 -3 -6 0 0 5 c6 -5 2 -8 0 -5z" fill="#d22" transform="rotate(7 20 16)"/>`,"0 0 32 32",s),
  user:(s=32)=>svg(`<rect width="32" height="32" fill="#e8a33d"/><circle cx="16" cy="12" r="6" fill="#fff2dd"/><path d="M4 32 q12 -14 24 0z" fill="#fff2dd"/>`,"0 0 32 32",s),
  speaker:(s=16)=>svg(`<path d="M3 12 v8 h5 l7 6 v-20 l-7 6z" fill="#fff"/><path d="M19 10 q6 6 0 12 M22 6 q9 10 0 20" stroke="#fff" fill="none" stroke-width="2"/>`,"0 0 32 32",s),
  net:(s=16)=>svg(`<rect x="4" y="18" width="10" height="8" fill="#fff"/><rect x="18" y="6" width="10" height="8" fill="#9fd0ff"/><path d="M14 22 h6 v-8" stroke="#fff" fill="none" stroke-width="2"/>`,"0 0 32 32",s),
  shield:(s=32)=>svg(`<path d="M16 3 l11 4 v9 c0 8 -5 12 -11 14 c-6 -2 -11 -6 -11 -14 v-9z" fill="url(#sg)"/><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9d423"/><stop offset=".5" stop-color="#2f6fd6"/><stop offset="1" stop-color="#e33e2b"/></linearGradient></defs>`,"0 0 32 32",s),
  power:(s=16)=>svg(`<circle cx="16" cy="18" r="10" fill="none" stroke="#fff" stroke-width="3"/><line x1="16" y1="4" x2="16" y2="16" stroke="#fff" stroke-width="3"/>`,"0 0 32 32",s),
};

/* ---------- fake filesystem ---------- */
const FS={
  "C:":{type:"drive",kids:{
    "Documents and Settings":{type:"folder",kids:{
      [USER]:{type:"folder",kids:{
        "My Documents":{type:"folder",kids:{
          "My Pictures":{type:"folder",kids:{}},
          "My Music":{type:"folder",kids:{}},
          "notes.txt":{type:"txt",body:"remember: escalator ack emojis,\nnasoclear @ every hour,\nship the SigNoz worker."},
          "todo.txt":{type:"txt",body:"1. graze more bullets\n2. beat wave 10\n3. touch grass"},
        }},
        "Desktop":{type:"folder",kids:{}},
      }},
    }},
    "Program Files":{type:"folder",kids:{
      "Internet Explorer":{type:"folder",kids:{"iexplore.exe":{type:"exe",app:"ie"}}},
      "Windows NT":{type:"folder",kids:{}},
      "VoidGraze":{type:"folder",kids:{"voidgraze.exe":{type:"exe",app:null}}},
    }},
    "WINDOWS":{type:"folder",kids:{
      "system32":{type:"folder",kids:{"cmd.exe":{type:"exe",app:"cmd"},"calc.exe":{type:"exe",app:"calc"},"mspaint.exe":{type:"exe",app:"paint"},"notepad.exe":{type:"exe",app:"notepad"},"winmine.exe":{type:"exe",app:"mine"}}},
      "Fonts":{type:"folder",kids:{}},
    }},
    "pagefile.sys":{type:"sys"},
  }},
  "A:":{type:"floppy",kids:{}},
  "D:":{type:"cd",kids:{}},
};
function fsResolve(path){
  const parts=path.split("\\").filter(Boolean);
  let node={kids:FS}, walked=[];
  for(const p of parts){
    const key=Object.keys(node.kids||{}).find(k=>k.toLowerCase()===p.toLowerCase());
    if(!key) return null;
    node=node.kids[key]; walked.push(key);
  }
  return {node, path:walked.join("\\")};
}

/* ---------- screens ---------- */
const SCREENS=["bootmenu","bootscreen","login","desktop","bsod","offscreen"];
function showScreen(id){ for(const s of SCREENS) $(s).classList.toggle("hidden", s!==id); }

/* ---------- boot menu (NTLDR homage) ---------- */
let bmSel=0, bmTimer=null, bmCount=15;
function bootMenu(){
  showScreen("bootmenu");
  bmSel = state.os==="vista" ? 1 : 0; bmCount=15;
  renderBootMenu();
  clearInterval(bmTimer);
  bmTimer=setInterval(()=>{ bmCount--; if(bmCount<=0){ pickOS(); } else renderBootMenu(); },1000);
}
function renderBootMenu(){
  const items=["Microsoft Windows XP Professional","Microsoft Windows Vista (TM) Ultimate"];
  $("bootmenu").innerHTML=
    `<div class="bm-title">Please select the operating system to start:</div>`+
    items.map((t,i)=>`<div class="bm-item ${i===bmSel?"sel":""}" data-i="${i}">    ${t}</div>`).join("")+
    `<div class="bm-help">Use the up and down arrow keys to move the highlight to your choice.<br>Press ENTER to choose.</div>`+
    `<div class="bm-count">Seconds until highlighted choice will be started automatically: ${bmCount}</div>`;
  $("bootmenu").querySelectorAll(".bm-item").forEach(n=>{
    n.onclick=()=>{ bmSel=+n.dataset.i; pickOS(); };
    n.onmouseenter=()=>{ bmSel=+n.dataset.i; renderBootMenu(); };
  });
}
addEventListener("keydown",e=>{
  if($("bootmenu").classList.contains("hidden"))return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){ bmSel=1-bmSel; bmCount=15; renderBootMenu(); }
  if(e.key==="Enter") pickOS();
});
function pickOS(){
  clearInterval(bmTimer);
  state.os = bmSel===1 ? "vista":"xp"; save();
  bootScreen();
}

/* ---------- boot screen ---------- */
function bootScreen(){
  showScreen("bootscreen");
  const bs=$("bootscreen");
  if(state.os==="xp"){
    bs.innerHTML=`<div class="bootlogo">
      <div class="flag">${IC.flag(96)}</div>
      <div class="l1">Microsoft<sup>®</sup></div>
      <div class="l2">Windows <span style="color:#f60">XP</span></div></div>
      <div class="bootbar"><div class="blocks"><i style="background:#3a6ff0"></i><i style="background:#4a80f5"></i><i style="background:#5a90fa"></i></div></div>
      <div class="bootcopy"><span>Copyright © VoidSoft Simulation</span><span>For nostalgia only</span></div>`;
  }else{
    bs.innerHTML=`<div style="flex:1"></div>
      <div class="vista-bar"><i></i></div>
      <div style="color:#9a9a9a;font-size:13px;margin-top:6px">© VoidSoft Simulation — Vista mode</div>
      <div style="flex:1"></div>`;
  }
  setTimeout(loginScreen, state.os==="xp"?3400:3000);
}

/* ---------- login ---------- */
function loginScreen(){
  showScreen("login");
  const lg=$("login"); lg.className="fullscreen "+(state.os==="xp"?"xp-login":"vista-login");
  if(state.os==="xp"){
    lg.innerHTML=`<div class="band-top"></div>
      <div class="mid">
        <div class="hello"><div class="h1">Welcome</div><div>To begin, click your user name</div></div>
        <div class="divider"></div>
        <div class="userTile" id="tile"><div class="avatar">${IC.user(52)}</div><div><div class="name">${USER}</div><div class="hint">Logged off</div></div></div>
      </div>
      <div class="band-bot"><div class="turnoff" id="lgoff"><div class="pwr">${IC.power(14)}</div> Turn off computer</div></div>`;
    lg.querySelector("#tile").onclick=doLogin;
    lg.querySelector("#lgoff").onclick=shutdown;
  }else{
    lg.innerHTML=`<div class="avatar">${IC.user(110)}</div>
      <div class="name">${USER}</div>
      <div style="display:flex;gap:8px;align-items:center">
        <input id="pw" type="password" placeholder="Password">
        <button class="go" id="go">→</button>
      </div>
      <div class="footer"><div style="display:flex;align-items:center;gap:8px">${IC.power(18)} <span id="lgoff" style="cursor:pointer">Shut down</span></div>
      <div>Windows Vista™ Ultimate — simulation</div></div>`;
    const go=()=>doLogin();
    lg.querySelector("#go").onclick=go;
    lg.querySelector("#pw").addEventListener("keydown",e=>{if(e.key==="Enter")go()});
    lg.querySelector("#lgoff").onclick=shutdown;
    setTimeout(()=>lg.querySelector("#pw").focus(),50);
  }
}
function doLogin(){
  Snd.unlock();
  const lg=$("login");
  lg.innerHTML=`<div class="${state.os==="xp"?"mid":""}" style="display:flex;align-items:center;justify-content:center;height:100%"><div class="welcome-msg"><div class="spinner"></div> Welcome</div></div>`;
  if(state.os==="xp") lg.className="fullscreen xp-login";
  setTimeout(()=>{ Snd.startup(); enterDesktop(); }, 1600);
}

/* =====================================================================
   DESKTOP
   ===================================================================== */
const desk=$("desktop");
function setTheme(){
  desk.className="fullscreen "+(state.os==="xp"?"os-xp":"os-vista");
  document.body.style.fontFamily = state.os==="xp" ? 'Tahoma,Verdana,sans-serif' : '"Segoe UI",Tahoma,sans-serif';
  applyWall();
  buildTaskbar(); buildIcons(); buildStartMenu();
}
const WALLS={
  bliss:`linear-gradient(180deg,#2f7ae5 0%,#5fa3ef 38%,#8cc0f5 52%,#7ab648 60%,#4e9427 78%,#2e7315 100%)`,
  azul:`linear-gradient(200deg,#0b3c8c 0%,#1e63d6 45%,#4aa3e8 80%,#9fd0ff 100%)`,
  aurora:`radial-gradient(130% 110% at 22% 18%,#1f5e46 0%,#0e3a44 40%,#092233 70%,#04121e 100%)`,
  ember:`linear-gradient(210deg,#3d1635 0%,#7a2144 45%,#c4503a 85%,#e8933d 100%)`,
  slate:`linear-gradient(180deg,#3a4a5a,#141c26)`,
};
function applyWall(){
  const key=state.wall[state.os] || (state.os==="xp"?"bliss":"aurora");
  const wp=$("wallpaper");
  wp.style.background=WALLS[key]||WALLS.bliss;
  wp.innerHTML="";
  if(key==="bliss"){
    wp.innerHTML=`<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100" style="position:absolute;inset:0">
      <ellipse cx="18" cy="18" rx="14" ry="4.5" fill="rgba(255,255,255,.75)"/>
      <ellipse cx="30" cy="14" rx="10" ry="3.4" fill="rgba(255,255,255,.6)"/>
      <ellipse cx="72" cy="24" rx="16" ry="4" fill="rgba(255,255,255,.55)"/>
      <path d="M0 62 Q 28 47 55 60 T 100 58 V100 H0 Z" fill="rgba(70,140,30,.55)"/>
      <path d="M0 74 Q 40 60 100 72 V100 H0 Z" fill="rgba(38,96,14,.5)"/></svg>`;
  }
  if(key==="aurora"){
    wp.innerHTML=`<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100" style="position:absolute;inset:0">
      <path d="M-5 78 C 25 40 45 88 70 52 S 100 40 108 26" stroke="rgba(90,220,160,.28)" stroke-width="10" fill="none"/>
      <path d="M-5 85 C 30 55 55 92 80 60 S 102 48 108 38" stroke="rgba(60,180,220,.2)" stroke-width="16" fill="none"/>
      <path d="M-5 70 C 20 34 50 80 75 46 S 100 30 108 18" stroke="rgba(140,240,190,.14)" stroke-width="26" fill="none"/></svg>`;
  }
}

/* ---------- window manager ---------- */
let zTop=10, windows=[], winSeq=0;
function createWindow(opts){
  const w={
    id:++winSeq, title:opts.title, icon:opts.icon||IC.notepad(16),
    el:el("div","window opening"), minimized:false, maxed:false, prev:null,
    onclose:opts.onclose||null,
  };
  const width=opts.width||520, height=opts.height||400;
  const off=(windows.length%7)*26;
  w.el.style.cssText=`width:${width}px;height:${height}px;left:${clamp(60+off, 4, innerWidth-width-8)}px;top:${clamp(46+off, 4, innerHeight-height-60)}px;z-index:${++zTop}`;
  const tbar=el("div","tbar");
  tbar.innerHTML=`<span class="ticon">${w.icon}</span><span class="ttitle">${opts.title}</span>`;
  const btns=el("div","tbtns");
  const bmin=el("button","","–"), bmax=el("button","","❐"), bclose=el("button","bclose","✕");
  if(opts.noMax) bmax.style.display="none";
  btns.append(bmin,bmax,bclose); tbar.append(btns);
  const body=el("div","wbody");
  w.el.append(tbar,body, el("div","rs"), el("div","rs-e"), el("div","rs-s"));
  $("winlayer").append(w.el);
  windows.push(w);

  // taskbar button
  w.tb=el("div","taskbtn");
  w.tb.innerHTML=`<span class="ticon" style="width:16px;height:16px;flex:none">${w.icon}</span><span>${opts.title}</span>`;
  $("taskbtns").append(w.tb);
  w.tb.onclick=()=>{ Snd.click();
    if(w.minimized){ restoreWin(w); }
    else if(isActive(w)){ minimizeWin(w); }
    else focusWin(w);
  };

  // interactions
  w.el.addEventListener("pointerdown",()=>focusWin(w));
  bmin.onclick=e=>{e.stopPropagation();Snd.click();minimizeWin(w)};
  bmax.onclick=e=>{e.stopPropagation();Snd.click();toggleMax(w)};
  bclose.onclick=e=>{e.stopPropagation();Snd.click();closeWin(w)};
  tbar.addEventListener("dblclick",e=>{ if(!opts.noMax && !e.target.closest("button")) toggleMax(w) });
  dragify(w,tbar);
  resizify(w);
  setTimeout(()=>w.el.classList.remove("opening"),200);
  focusWin(w);
  w.body=body; w.setTitle=t=>{tbar.querySelector(".ttitle").textContent=t; w.tb.querySelector("span:last-child").textContent=t;};
  if(opts.build) opts.build(body,w);
  return w;
}
function isActive(w){ return !w.minimized && +w.el.style.zIndex===zTop }
function focusWin(w){
  w.el.style.zIndex=++zTop;
  windows.forEach(x=>{ x.el.classList.toggle("inactive", x!==w); x.tb.classList.toggle("active", x===w && !x.minimized); });
}
function minimizeWin(w){ w.minimized=true; w.el.classList.add("hidden"); w.tb.classList.remove("active");
  const next=windows.filter(x=>!x.minimized).sort((a,b)=>+b.el.style.zIndex - +a.el.style.zIndex)[0];
  if(next) focusWin(next);
}
function restoreWin(w){ w.minimized=false; w.el.classList.remove("hidden"); focusWin(w); }
function toggleMax(w){
  if(!w.maxed){ w.prev=w.el.style.cssText; w.maxed=true; w.el.classList.add("maxed");
    const tb= state.os==="xp"?32:40;
    w.el.style.cssText=`left:0;top:0;width:${innerWidth}px;height:${innerHeight-tb}px;z-index:${++zTop}`;
  } else { w.maxed=false; w.el.classList.remove("maxed"); w.el.style.cssText=w.prev; focusWin(w); }
}
function closeWin(w){
  if(w.onclose) w.onclose();
  w.el.remove(); w.tb.remove();
  windows=windows.filter(x=>x!==w);
  const next=windows.filter(x=>!x.minimized).sort((a,b)=>+b.el.style.zIndex - +a.el.style.zIndex)[0];
  if(next) focusWin(next);
}
function dragify(w,handle){
  handle.addEventListener("pointerdown",e=>{
    if(e.target.closest("button")||w.maxed) return;
    const sx=e.clientX-w.el.offsetLeft, sy=e.clientY-w.el.offsetTop;
    const move=ev=>{ w.el.style.left=clamp(ev.clientX-sx,-w.el.offsetWidth+80,innerWidth-40)+"px";
                     w.el.style.top=clamp(ev.clientY-sy,0,innerHeight-70)+"px"; };
    const up=()=>{ removeEventListener("pointermove",move); removeEventListener("pointerup",up); };
    addEventListener("pointermove",move); addEventListener("pointerup",up);
  });
}
function resizify(w){
  const start=(e,dw,dh)=>{
    e.stopPropagation();
    const sw=w.el.offsetWidth, sh=w.el.offsetHeight, sx=e.clientX, sy=e.clientY;
    const move=ev=>{ if(dw)w.el.style.width=Math.max(240,sw+ev.clientX-sx)+"px";
                     if(dh)w.el.style.height=Math.max(140,sh+ev.clientY-sy)+"px"; };
    const up=()=>{ removeEventListener("pointermove",move); removeEventListener("pointerup",up); };
    addEventListener("pointermove",move); addEventListener("pointerup",up);
  };
  w.el.querySelector(".rs").addEventListener("pointerdown",e=>start(e,1,1));
  w.el.querySelector(".rs-e").addEventListener("pointerdown",e=>start(e,1,0));
  w.el.querySelector(".rs-s").addEventListener("pointerdown",e=>start(e,0,1));
}

/* ---------- dialogs ---------- */
function dialog({title,icon,text,buttons}){
  Snd.error();
  const d=el("div","dlg");
  d.style.cssText=`left:${innerWidth/2-190+rndi(-40,40)}px;top:${innerHeight/2-120+rndi(-30,30)}px;z-index:${++zTop+50}`;
  d.innerHTML=`<div class="tbar">${title}</div>
    <div class="dbody"><div style="flex:none">${icon||IC.shield(34)}</div><div style="padding-top:4px;line-height:1.5">${text}</div></div>
    <div class="dbtns"></div>`;
  const bt=d.querySelector(".dbtns");
  (buttons||["OK"]).forEach(b=>{
    const btn=el("button","",b);
    btn.onclick=()=>{Snd.click();d.remove()};
    bt.append(btn);
  });
  desk.append(d);
  dragify({el:d,maxed:false}, d.querySelector(".tbar"));
}
const rndi=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

/* ---------- UAC (Vista only) ---------- */
function withUAC(appName, fn){
  if(state.os!=="vista"){ fn(); return; }
  Snd.ding();
  const u=$("uac"); u.classList.remove("hidden");
  u.innerHTML=`<div class="uacbox">
    <div class="uhead">User Account Control</div>
    <div class="ubody">${IC.shield(40)}<div><b>Windows needs your permission to continue</b><br><br>If you started this action, continue.<br><span style="color:#555">${appName} — VoidSoft Simulation</span></div></div>
    <div class="ubtns"><button id="uok">Continue</button><button id="uno">Cancel</button></div></div>`;
  u.querySelector("#uok").onclick=()=>{u.classList.add("hidden");Snd.click();fn()};
  u.querySelector("#uno").onclick=()=>{u.classList.add("hidden");Snd.click()};
}

/* ---------- taskbar ---------- */
let clockTimer=null;
function buildTaskbar(){
  const sb=$("startbtn");
  sb.innerHTML = state.os==="xp" ? `${IC.flag(20)} start` : `<div id="orb">${IC.flag(18)}</div>`;
  sb.onclick=e=>{ e.stopPropagation(); Snd.click(); toggleStart(); };
  const ql=$("quicklaunch");
  ql.innerHTML="";
  const qls=[["ie","Internet Explorer",IC.ie(20)],["desktopShow","Show desktop",IC.computer(20)],["mine","Minesweeper",IC.mine(18)]];
  for(const [app,tip,icon] of qls){
    const q=el("div","ql",icon); q.title=tip;
    q.onclick=()=>{ Snd.click(); if(app==="desktopShow"){ windows.forEach(minimizeWin); } else openApp(app); };
    ql.append(q);
  }
  const tray=$("systray");
  tray.innerHTML=`<span class="tico" id="tvol" title="Volume">${IC.speaker(16)}</span>
    <span class="tico" title="Network — Connected: 100.0 Mbps">${IC.net(16)}</span>
    <span id="clock"></span>`;
  tray.querySelector("#tvol").onclick=e=>{e.stopPropagation(); trayPop();};
  clearInterval(clockTimer);
  const tick=()=>{
    const d=new Date();
    let h=d.getHours(), m=String(d.getMinutes()).padStart(2,"0");
    const ap=h>=12?"PM":"AM"; h=h%12||12;
    $("clock").textContent=`${h}:${m} ${ap}`;
    $("clock").title=d.toDateString();
  };
  tick(); clockTimer=setInterval(tick,5000);
}
function trayPop(){
  const p=$("traypop");
  if(!p.classList.contains("hidden")){p.classList.add("hidden");return}
  p.classList.remove("hidden");
  p.style.cssText=`right:8px;bottom:${state.os==="xp"?36:44}px;left:auto;padding:10px;width:60px;text-align:center`;
  p.innerHTML=`<div style="margin-bottom:6px">Volume</div><input type="range" min="0" max="100" value="60" style="writing-mode:vertical-lr;direction:rtl;height:90px">`;
}

/* ---------- balloon tip ---------- */
let balloonShown=false;
function scheduleBalloon(){
  if(balloonShown) return;
  setTimeout(()=>{
    if($("desktop").classList.contains("hidden"))return;
    balloonShown=true; Snd.balloon();
    const b=$("balloon"); b.classList.remove("hidden");
    b.innerHTML=`<span class="bx">✕</span><b>${state.os==="xp"?"Windows Update":"Windows Security Center"}</b>
      ${state.os==="xp"?"Updates are ready for your computer. Click here to install these updates.":"Norton AntiVirus 2007 trial has expired 4,213 days ago."}`;
    b.querySelector(".bx").onclick=()=>b.classList.add("hidden");
    b.onclick=()=>{ b.classList.add("hidden"); dialog({title:"Automatic Updates",text:"Simulation says: you're already running the latest nostalgia.<br>No updates required.",icon:IC.shield(36)}); };
    setTimeout(()=>b.classList.add("hidden"),12000);
  }, 25000);
}

/* ---------- start menu ---------- */
function toggleStart(){ const sm=$("startmenu"); sm.classList.toggle("hidden"); }
function closeStart(){ $("startmenu").classList.add("hidden"); }
function smItem(icon,label,sub,fn){
  const it=el("div","smitem");
  it.innerHTML=`<span class="ic">${icon}</span><div>${sub?`<b>${label}</b><br><span style="opacity:.75">${sub}</span>`:label}</div>`;
  it.onclick=()=>{ Snd.click(); closeStart(); fn&&fn(); };
  return it;
}
function buildStartMenu(){
  const sm=$("startmenu"); sm.innerHTML="";
  const apps=[
    [IC.ie(24),"Internet Explorer",()=>openApp("ie")],
    [IC.notepad(24),"Notepad",()=>openApp("notepad")],
    [IC.paint(24),"Paint",()=>openApp("paint")],
    [IC.calc(24),"Calculator",()=>openApp("calc")],
    [IC.mine(24),"Minesweeper",()=>openApp("mine")],
    [IC.cards(24),"Solitaire",()=>solitaireCrash()],
    [IC.cmd(24),"Command Prompt",()=>withUAC("Windows Command Processor",()=>openApp("cmd"))],
  ];
  if(state.os==="xp"){
    sm.append(el("div","xpsm-head",`<div class="avatar">${IC.user(40)}</div>${USER}`));
    const cols=el("div","xpsm-cols");
    const L=el("div","xpsm-left"), R=el("div","xpsm-right");
    apps.forEach(([i,l,f])=>L.append(smItem(i,`<b>${l}</b>`,null,f)));
    L.append(el("div","smsep"));
    L.append(smItem(IC.folder(24),"All Programs <b>▸</b>",null,()=>dialog({title:"All Programs",text:"That's… pretty much all the programs, honestly.",icon:IC.folder(34)})));
    R.append(smItem(IC.mydocs(24),"<b>My Documents</b>",null,()=>openApp("explorer","C:\\Documents and Settings\\"+USER+"\\My Documents")));
    R.append(smItem(IC.computer(24),"<b>My Computer</b>",null,()=>openApp("explorer","")));
    R.append(el("div","smsep"));
    R.append(smItem(IC.display(24),"Control Panel",null,()=>openApp("display")));
    R.append(smItem(IC.cmd(24),"Run...",null,()=>withUAC("Windows Command Processor",()=>openApp("cmd"))));
    cols.append(L,R); sm.append(cols);
    const foot=el("div","xpsm-foot");
    const off=el("div","fbtn",`${IC.user(18)} Log Off`), sd=el("div","fbtn",`<div class="pwr" style="width:18px;height:18px;border-radius:3px;background:linear-gradient(180deg,#e88b70,#c94b26);display:flex;align-items:center;justify-content:center">${IC.power(11)}</div> Turn Off Computer`);
    off.onclick=()=>{closeStart();logOff()}; sd.onclick=()=>{closeStart();shutdownDialog()};
    foot.append(off,sd); sm.append(foot);
  }else{
    const cols=el("div","vsm-cols");
    const L=el("div","vsm-left"), R=el("div","vsm-right");
    apps.forEach(([i,l,f])=>L.append(smItem(i,l,null,f)));
    L.append(el("div","smsep"));
    L.append(smItem(IC.display(24),"Control Panel",null,()=>withUAC("Display Settings",()=>openApp("display"))));
    R.innerHTML=`<div class="avatar">${IC.user(76)}</div>`;
    [[IC.mydocs(20),"Documents",()=>openApp("explorer","C:\\Documents and Settings\\"+USER+"\\My Documents")],
     [IC.computer(20),"Computer",()=>openApp("explorer","")],
     [IC.folder(20),"Recent Items",()=>dialog({title:"Recent Items",text:"You were just here. That's pretty recent.",icon:IC.folder(34)})],
    ].forEach(([i,l,f])=>R.append(smItem(i,l,null,f)));
    const pw=el("div","vsm-power");
    const p1=el("button","",""); p1.innerHTML=IC.power(14); p1.title="Shut down"; p1.onclick=()=>{closeStart();shutdown();};
    const p2=el("button","lock","🔒"); p2.title="Log off"; p2.onclick=()=>{closeStart();logOff();};
    pw.append(p1,p2);
    R.append(el("div","smsep"), pw);
    cols.append(L,R); sm.append(cols);
    const search=el("div","vsm-search",`<input placeholder="Start Search">`);
    const inp=search.querySelector("input");
    inp.addEventListener("input",()=>{
      const q=inp.value.toLowerCase();
      L.querySelectorAll(".smitem").forEach(n=>n.style.display = n.textContent.toLowerCase().includes(q)?"":"none");
    });
    sm.append(search);
  }
}
addEventListener("pointerdown",e=>{
  if(!e.target.closest("#startmenu")&&!e.target.closest("#startbtn")) closeStart();
  if(!e.target.closest("#traypop")&&!e.target.closest("#tvol")) $("traypop").classList.add("hidden");
  if(!e.target.closest("#ctxmenu")) $("ctxmenu").classList.add("hidden");
});

/* ---------- desktop icons ---------- */
const DESKICONS=[
  {label:"My Computer",icon:()=>IC.computer(34),open:()=>openApp("explorer","")},
  {label:"My Documents",icon:()=>IC.mydocs(34),open:()=>openApp("explorer","C:\\Documents and Settings\\"+USER+"\\My Documents")},
  {label:"Recycle Bin",icon:()=>IC.recycle(34),open:()=>dialog({title:"Recycle Bin",text:"The Recycle Bin is empty.<br>Your regrets, however, are permanent.",icon:IC.recycle(36)})},
  {label:"Internet Explorer",icon:()=>IC.ie(34),open:()=>openApp("ie")},
  {label:"Notepad",icon:()=>IC.notepad(34),open:()=>openApp("notepad")},
  {label:"Minesweeper",icon:()=>IC.mine(30),open:()=>openApp("mine")},
  {label:"Solitaire",icon:()=>IC.cards(34),open:()=>solitaireCrash()},
  {label:"Paint",icon:()=>IC.paint(34),open:()=>openApp("paint")},
];
function buildIcons(){
  const di=$("deskicons"); di.innerHTML="";
  DESKICONS.forEach(d=>{
    const n=el("div","dicon");
    n.innerHTML=`${d.icon()}<span class="lbl">${d.label}</span>`;
    n.onclick=e=>{ document.querySelectorAll(".dicon").forEach(x=>x.classList.remove("sel")); n.classList.add("sel"); };
    n.ondblclick=()=>{ Snd.click(); d.open(); };
    di.append(n);
  });
}
function solitaireCrash(){
  dialog({title:"solitaire.exe",icon:IC.cards(36),
    text:"<b>Solitaire has encountered a problem and needs to close.</b><br>We are sorry for the inconvenience.<br><br>If you were in the middle of something, the information you were working on might be lost.",
    buttons:["Send Error Report","Don't Send"]});
}

/* marquee selection */
(()=>{
  let sx=0,sy=0,on=false;
  desk.addEventListener("pointerdown",e=>{
    const onDesk = e.target===desk || e.target.closest("#wallpaper") || e.target.id==="deskicons";
    if(!onDesk) return;
    if(e.button!==0) return;
    on=true; sx=e.clientX; sy=e.clientY;
    document.querySelectorAll(".dicon").forEach(x=>x.classList.remove("sel"));
  });
  addEventListener("pointermove",e=>{
    if(!on)return;
    const m=$("marquee");
    m.style.display="block";
    m.style.left=Math.min(sx,e.clientX)+"px"; m.style.top=Math.min(sy,e.clientY)+"px";
    m.style.width=Math.abs(e.clientX-sx)+"px"; m.style.height=Math.abs(e.clientY-sy)+"px";
    const r=m.getBoundingClientRect();
    document.querySelectorAll(".dicon").forEach(x=>{
      const b=x.getBoundingClientRect();
      x.classList.toggle("sel", !(b.right<r.left||b.left>r.right||b.bottom<r.top||b.top>r.bottom));
    });
  });
  addEventListener("pointerup",()=>{ on=false; $("marquee").style.display="none"; });
})();

/* desktop context menu */
desk.addEventListener("contextmenu",e=>{
  if(e.target.closest(".window")||e.target.closest("#taskbar"))return;
  e.preventDefault();
  const m=$("ctxmenu"); m.classList.remove("hidden");
  m.style.left=Math.min(e.clientX,innerWidth-190)+"px"; m.style.top=Math.min(e.clientY,innerHeight-160)+"px";
  m.innerHTML="";
  [["Refresh",()=>{desk.style.opacity=.6;setTimeout(()=>desk.style.opacity=1,90)}],
   null,
   ["Personalize / Properties",()=>openApp("display")],
   ["Switch operating system…",()=>rebootTo(state.os==="xp"?"vista":"xp")],
   null,
   ["About this simulation",()=>dialog({title:"About WinSim",icon:IC.flag(36),text:"A loving browser homage to two operating systems<br>that raised a generation.<br><br>Not affiliated with Microsoft. Everything here is CSS, JS<br>and nostalgia — nothing leaves the page."})],
  ].forEach(item=>{
    if(!item){m.append(el("div","csep"));return}
    const ci=el("div","ci",item[0]); ci.onclick=()=>{m.classList.add("hidden");Snd.click();item[1]()};
    m.append(ci);
  });
});

/* =====================================================================
   APPS
   ===================================================================== */
function openApp(name,arg){
  switch(name){
    case "notepad": return appNotepad(arg);
    case "explorer": return appExplorer(arg);
    case "ie": return appIE();
    case "mine": return appMine();
    case "calc": return appCalc();
    case "paint": return appPaint();
    case "cmd": return appCmd();
    case "display": return appDisplay();
  }
}

/* ----- Notepad ----- */
function appNotepad(preset){
  const w=createWindow({title:"Untitled - Notepad",icon:IC.notepad(16),width:520,height:380,build(body,w){
    const menu=el("div","menubar",`<span data-m="file">File</span><span data-m="edit">Edit</span><span data-m="help">Help</span>`);
    body.parentElement.insertBefore(menu, body);
    const ta=el("textarea","np-text");
    ta.value = preset||"";
    ta.spellcheck=false;
    body.append(ta);
    menu.querySelector('[data-m="file"]').onclick=()=>{
      const name=prompt("Save as (name):","note-"+Object.keys(state.notes).length);
      if(name){ state.notes[name]=ta.value; save(); w.setTitle(name+" - Notepad"); }
    };
    menu.querySelector('[data-m="edit"]').onclick=()=>{
      const names=Object.keys(state.notes);
      if(!names.length){ dialog({title:"Notepad",text:"No saved notes yet. File saves, Edit opens.",icon:IC.notepad(32)}); return; }
      const pick=prompt("Open which note?\n"+names.join(", "), names[0]);
      if(pick && state.notes[pick]!==undefined){ ta.value=state.notes[pick]; w.setTitle(pick+" - Notepad"); }
    };
    menu.querySelector('[data-m="help"]').onclick=()=>dialog({title:"About Notepad",icon:IC.notepad(32),text:"Notepad, faithfully unhelpful since 1985.<br>File = save · Edit = open (this is a simulation, we improvise)."});
  }});
  return w;
}

/* ----- Explorer ----- */
function appExplorer(startPath){
  const w=createWindow({title:"My Computer",icon:IC.computer(16),width:640,height:440,build(body,w){
    let cur=startPath||"";
    const tb=el("div","exp-toolbar");
    const back=el("button","","⬅ Back"), up=el("button","","⬆ Up");
    const addr=el("div","exp-addr");
    tb.append(back,up,addr);
    const main=el("div","exp-main");
    const side=el("div","exp-side"), items=el("div","exp-items");
    main.append(side,items);
    const status=el("div","exp-status","");
    body.append(tb,main,status);
    body.style.overflow="hidden";
    let hist=[];
    back.onclick=()=>{ if(hist.length){ cur=hist.pop(); render(); } };
    up.onclick=()=>{ if(!cur)return; hist.push(cur); cur=cur.split("\\").slice(0,-1).join("\\"); render(); };

    function go(p){ hist.push(cur); cur=p; render(); }
    function render(){
      addr.innerHTML=`${IC.folder(14)} <span>${cur||"My Computer"}</span>`;
      w.setTitle(cur? cur.split("\\").pop() : "My Computer");
      side.innerHTML=`<div class="exp-task"><h4>System Tasks</h4>
        <div data-t="disp">View system information</div><div data-t="cp">Control Panel</div></div>
        <div class="exp-task"><h4>Other Places</h4><div data-t="docs">My Documents</div><div data-t="root">My Computer</div></div>`;
      side.querySelector('[data-t="disp"]').onclick=()=>dialog({title:"System Properties",icon:IC.computer(34),text:`${state.os==="xp"?"Windows XP Professional<br>Version 2002, SP3":"Windows Vista™ Ultimate<br>Version 6.0, SP2"}<br><br>VoidSoft Virtual PC<br>Imagination™ CPU @ 60 fps<br>RAM: yes`});
      side.querySelector('[data-t="cp"]').onclick=()=>openApp("display");
      side.querySelector('[data-t="docs"]').onclick=()=>go("C:\\Documents and Settings\\"+USER+"\\My Documents");
      side.querySelector('[data-t="root"]').onclick=()=>go("");
      items.innerHTML="";
      let list;
      if(!cur){ list=Object.keys(FS).map(k=>[k,FS[k]]); }
      else{ const r=fsResolve(cur); list=r&&r.node.kids ? Object.entries(r.node.kids) : []; }
      for(const [name,node] of list){
        const icon = node.type==="drive"?IC.computer(34) : node.type==="cd"?IC.display(34) : node.type==="floppy"?IC.calc(34)
          : node.type==="folder"?IC.folder(34) : node.type==="txt"?IC.notepad(34) : node.type==="exe"?IC.cmd(34) : IC.notepad(34);
        const it=el("div","exp-item",`${icon}<span>${name}${node.type==="drive"?" (Local Disk)":""}</span>`);
        it.ondblclick=()=>{
          Snd.click();
          if(node.kids) go(cur?cur+"\\"+name:name);
          else if(node.type==="txt") appNotepad(node.body);
          else if(node.type==="exe"&&node.app) openApp(node.app);
          else if(node.type==="exe") dialog({title:name,text:"This program requires more nostalgia than is currently installed.",icon:IC.cmd(32)});
          else dialog({title:name,text:"Access is denied. (It's a system file. Also it's fake.)",icon:IC.shield(32)});
        };
        items.append(it);
      }
      status.textContent=`${list.length} object(s)`;
    }
    render();
  }});
  return w;
}

/* ----- Internet Explorer ----- */
function appIE(){
  const HOME="http://www.vsn.com/";
  const w=createWindow({title:"VSN Portal - Microsoft Internet Explorer",icon:IC.ie(16),width:720,height:520,build(body,w){
    const tb=el("div","exp-toolbar");
    const back=el("button","","⬅"), fwd=el("button","","➡"), rf=el("button","","⟳"), hm=el("button","","🏠");
    const addr=el("div","exp-addr");
    const inp=el("input"); inp.style.cssText="flex:1;border:0;outline:none;font:11px Tahoma";
    const go=el("button","","Go");
    addr.append(el("span","",IC.ie(14)),inp,go);
    tb.append(back,fwd,rf,hm,addr);
    const page=el("div","ie-page");
    body.append(tb,page); body.style.overflow="hidden"; page.style.height="calc(100% - 32px)";
    function nav(url){
      inp.value=url;
      if(url===HOME||/vsn\.com/.test(url)){ renderPortal(); w.setTitle("VSN Portal - Microsoft Internet Explorer"); }
      else{ renderErr(url); w.setTitle("Cannot find server - Microsoft Internet Explorer"); }
    }
    function renderPortal(){
      page.innerHTML=`<div class="portal">
        <div class="phead">vsn<span style="color:#ffb92e">.</span> <span style="font-size:12px;font-style:normal;font-weight:400">it's better with the butterfly-shaped void</span></div>
        <div class="pnav"><span>Home</span><span>Mail</span><span>Messenger</span><span>News</span><span>Weather</span><span>Games</span></div>
        <div class="pbody">
          <div class="pcol"><div class="pbox"><h3>Today's Headlines — ${new Date().toDateString()}</h3>
            <div>Local engineer builds two operating systems inside a browser tab</div>
            <div>Graze-based weaponry "surprisingly effective," say scientists</div>
            <div>DevOps team acknowledges request before escalation; historians stunned</div>
            <div>Nasal drops administered on schedule for 8th consecutive day</div></div>
          <div class="pbox"><h3>Weather</h3><div>Space: clear, 2.7 K, light solar wind</div><div>Your room: probably fine</div></div></div>
          <div class="pcol"><div class="pbox"><h3>Featured Downloads</h3>
            <div data-x="mine">Minesweeper — free!</div><div data-x="paint">Paint — unleash the artist</div><div data-x="calc">Calculator Deluxe</div></div>
          <div class="pbox"><h3>Search the Web</h3><div style="display:flex;gap:6px;padding:8px"><input style="flex:1;border:1px solid #7f9db9;padding:3px 6px;font:11px Tahoma" placeholder="e.g. how to exit vim"><button>Search</button></div></div></div>
        </div></div>`;
      page.querySelectorAll("[data-x]").forEach(n=>n.onclick=()=>openApp(n.dataset.x));
      const sb=page.querySelector(".pbox button");
      sb.onclick=()=>nav("http://search.thevoid.com/results");
    }
    function renderErr(url){
      page.innerHTML=`<div class="ie-err"><h2>The page cannot be displayed</h2>
        <p>The page you are looking for is currently unavailable. The Web site might be experiencing technical difficulties, or it may be 2007 somewhere.</p>
        <hr style="margin:12px 0;border:0;border-top:1px solid #ddd">
        <p>Please try the following:</p>
        <p>• Click the <b>🏠 Home</b> button and stay there.<br>• Check that this is a simulation with exactly one website.<br>• Cannot find server or DNS Error — <b>${url.replace(/</g,"&lt;")}</b></p></div>`;
    }
    back.onclick=fwd.onclick=()=>Snd.click();
    rf.onclick=()=>{Snd.click();nav(inp.value)};
    hm.onclick=()=>{Snd.click();nav(HOME)};
    go.onclick=()=>nav(inp.value);
    inp.addEventListener("keydown",e=>{if(e.key==="Enter")nav(inp.value)});
    nav(HOME);
  }});
  return w;
}

/* ----- Minesweeper ----- */
function appMine(){
  const R=9,C=9,M=10;
  const w=createWindow({title:"Minesweeper",icon:IC.mine(16),width:262,height:352,noMax:true,build(body,w){
    body.style.background="#c0c0c0"; body.style.overflow="hidden";
    let grid,opened,flags,mines,started,dead,won,time,timer;
    const frame=el("div","ms-frame bevel-out");
    const top=el("div","ms-top bevel-in");
    const lcdM=el("div","ms-lcd","010"), face=el("div","ms-face bevel-out","🙂"), lcdT=el("div","ms-lcd","000");
    top.append(lcdM,face,lcdT);
    const gridEl=el("div","ms-grid bevel-in");
    frame.append(top,gridEl); body.append(frame);
    face.onclick=()=>reset();
    function reset(){
      grid=[...Array(R)].map(()=>Array(C).fill(0));
      opened=[...Array(R)].map(()=>Array(C).fill(false));
      flags=[...Array(R)].map(()=>Array(C).fill(false));
      mines=[]; started=false; dead=false; won=false; time=0;
      clearInterval(timer); lcdT.textContent="000"; lcdM.textContent="010"; face.textContent="🙂";
      draw();
    }
    function plant(sr,sc){
      let n=0;
      while(n<M){
        const r=rndi(0,R-1),c=rndi(0,C-1);
        if(grid[r][c]===9||(Math.abs(r-sr)<=1&&Math.abs(c-sc)<=1))continue;
        grid[r][c]=9; mines.push([r,c]); n++;
      }
      for(let r=0;r<R;r++)for(let c=0;c<C;c++){
        if(grid[r][c]===9)continue;
        let k=0;
        for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){
          const rr=r+dr,cc=c+dc;
          if(rr>=0&&rr<R&&cc>=0&&cc<C&&grid[rr][cc]===9)k++;
        }
        grid[r][c]=k;
      }
      timer=setInterval(()=>{time=Math.min(999,time+1);lcdT.textContent=String(time).padStart(3,"0")},1000);
    }
    function reveal(r,c){
      if(r<0||r>=R||c<0||c>=C||opened[r][c]||flags[r][c])return;
      opened[r][c]=true;
      if(grid[r][c]===0){for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)reveal(r+dr,c+dc)}
    }
    function draw(){
      gridEl.innerHTML="";
      for(let r=0;r<R;r++)for(let c=0;c<C;c++){
        const cell=el("div","ms-cell");
        if(opened[r][c]){
          cell.classList.add("open");
          const v=grid[r][c];
          if(v===9){cell.textContent="✳";cell.classList.add("boom")}
          else if(v>0){cell.textContent=v;cell.classList.add("c"+v)}
        } else if(flags[r][c]) cell.textContent="🚩";
        else if(dead&&grid[r][c]===9) {cell.textContent="✳";cell.classList.add("open")}
        cell.oncontextmenu=e=>{e.preventDefault();
          if(dead||won||opened[r][c])return;
          flags[r][c]=!flags[r][c];
          lcdM.textContent=String(M-flags.flat().filter(Boolean).length).padStart(3,"0");
          draw();
        };
        cell.onclick=()=>{
          if(dead||won||flags[r][c])return;
          if(!started){started=true;plant(r,c)}
          if(grid[r][c]===9){ dead=true; opened[r][c]=true; face.textContent="😵"; clearInterval(timer); Snd.error(); draw(); return; }
          reveal(r,c);
          const left=R*C - opened.flat().filter(Boolean).length;
          if(left===M){ won=true; face.textContent="😎"; clearInterval(timer); Snd.ding(); }
          draw();
        };
        gridEl.append(cell);
      }
    }
    reset();
  }});
  return w;
}

/* ----- Calculator ----- */
function appCalc(){
  const w=createWindow({title:"Calculator",icon:IC.calc(16),width:250,height:280,noMax:true,build(body){
    body.innerHTML="";
    const box=el("div","calc-body");
    const lcd=el("div","calc-lcd","0");
    const grid=el("div","calc-grid");
    box.append(lcd,grid); body.append(box);
    let cur="0",acc=null,op=null,fresh=true;
    const show=()=>lcd.textContent=cur.length>14?Number(cur).toExponential(8):cur;
    const apply=()=>{
      if(op===null||acc===null)return;
      const a=parseFloat(acc),b=parseFloat(cur);
      let r = op==="+"?a+b : op==="-"?a-b : op==="*"?a*b : b===0?NaN:a/b;
      cur=String(Number(r.toPrecision(12))); if(cur==="NaN")cur="Cannot divide by zero";
      acc=null;op=null;fresh=true;show();
    };
    const keys=["7","8","9","/","C","4","5","6","*","√","1","2","3","-","%","0",".","±","+","="];
    keys.forEach(k=>{
      const b=el("button", "+-*/=%√C±".includes(k)?"op":"", k);
      b.onclick=()=>{ Snd.click();
        if(/\d/.test(k)){ cur = fresh||cur==="0" ? k : cur+k; fresh=false; }
        else if(k==="."){ if(fresh){cur="0.";fresh=false} else if(!cur.includes("."))cur+="."; }
        else if(k==="C"){ cur="0";acc=null;op=null;fresh=true; }
        else if(k==="±"){ cur=String(-parseFloat(cur)||0); }
        else if(k==="√"){ cur=String(Math.sqrt(parseFloat(cur))); fresh=true; }
        else if(k==="%"){ cur=String(parseFloat(cur)/100); }
        else if(k==="="){ apply(); }
        else { if(op)apply(); acc=cur; op=k; fresh=true; }
        show();
      };
      grid.append(b);
    });
  }});
  return w;
}

/* ----- Paint ----- */
function appPaint(){
  const w=createWindow({title:"untitled - Paint",icon:IC.paint(16),width:640,height:480,build(body){
    body.innerHTML=""; body.style.overflow="hidden";
    const wrap=el("div","paint-body");
    const tools=el("div","paint-tools");
    const cvWrap=el("div","paint-cv");
    const cv=el("canvas"); cv.width=560; cv.height=380;
    const g=cv.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,cv.width,cv.height);
    cvWrap.append(cv); wrap.append(tools,cvWrap); body.append(wrap);
    let tool="pen", col="#000000", size=3, drawing=false, lx=0, ly=0;
    const bPen=el("button","on","✏️"), bErase=el("button","","🧽"), bFill=el("button","","🪣");
    const cIn=el("input"); cIn.type="color";
    const sIn=el("input"); sIn.type="range"; sIn.min=1; sIn.max=24; sIn.value=3;
    const bClear=el("button","","🗑");
    [bPen,bErase,bFill].forEach(b=>b.onclick=()=>{
      [bPen,bErase,bFill].forEach(x=>x.classList.remove("on")); b.classList.add("on");
      tool = b===bPen?"pen":b===bErase?"erase":"fill";
    });
    cIn.oninput=()=>col=cIn.value; sIn.oninput=()=>size=+sIn.value;
    bClear.onclick=()=>{g.fillStyle="#fff";g.fillRect(0,0,cv.width,cv.height)};
    tools.append(bPen,bErase,bFill,cIn,sIn,bClear);
    const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    cv.addEventListener("pointerdown",e=>{
      const[x,y]=pos(e);
      if(tool==="fill"){ g.fillStyle=col; g.fillRect(0,0,cv.width,cv.height); return; }
      drawing=true;[lx,ly]=[x,y];
    });
    addEventListener("pointermove",e=>{
      if(!drawing)return;
      const[x,y]=pos(e);
      g.strokeStyle= tool==="erase" ? "#fff" : col;
      g.lineWidth= tool==="erase" ? size*3 : size;
      g.lineCap="round";
      g.beginPath();g.moveTo(lx,ly);g.lineTo(x,y);g.stroke();
      [lx,ly]=[x,y];
    });
    addEventListener("pointerup",()=>drawing=false);
  }});
  return w;
}

/* ----- Command Prompt ----- */
function appCmd(){
  const w=createWindow({title:"C:\\WINDOWS\\system32\\cmd.exe",icon:IC.cmd(16),width:620,height:380,build(body,w){
    body.innerHTML="";
    const cb=el("div","cmd-body");
    body.append(cb);
    let cwd="C:\\Documents and Settings\\"+USER;
    const ver = state.os==="xp" ? "Microsoft Windows XP [Version 5.1.2600]" : "Microsoft Windows [Version 6.0.6002]";
    print(ver+"\n(C) Copyright — VoidSoft simulation. Type HELP.\n");
    prompt();
    function print(t){ const p=el("div"); p.textContent=t; p.style.whiteSpace="pre-wrap"; cb.append(p); cb.scrollTop=cb.scrollHeight; }
    function prompt(){
      const row=el("div","in");
      const lab=el("span","",""); lab.textContent=cwd+">";
      const inp=el("input");
      row.append(lab,inp); cb.append(row);
      inp.focus();
      cb.onclick=()=>inp.focus();
      inp.addEventListener("keydown",e=>{
        if(e.key!=="Enter")return;
        const line=inp.value; inp.disabled=true;
        run(line.trim());
      });
    }
    function run(line){
      const [cmd,...rest]=line.split(/\s+/); const arg=rest.join(" ");
      const c=(cmd||"").toLowerCase();
      if(c==="")           {}
      else if(c==="help")  print("Supported: DIR CD TYPE ECHO CLS VER DATE TIME IPCONFIG TREE COLOR EXIT BSOD\n(and yes, BSOD does what you hope)");
      else if(c==="cls")   cb.querySelectorAll("div:not(.in)").forEach(n=>n.remove());
      else if(c==="ver")   print("\n"+ver+"\n");
      else if(c==="echo")  print(arg||"ECHO is on.");
      else if(c==="date")  print("The current date is: "+new Date().toDateString());
      else if(c==="time")  print("The current time is: "+new Date().toLocaleTimeString());
      else if(c==="exit")  { closeWin(w); return; }
      else if(c==="color") print("Nice try. It's green-on-black in our hearts already.");
      else if(c==="ipconfig") print("\nWindows IP Configuration\n\nEthernet adapter Local Area Connection:\n\n   IP Address. . . . . . : 192.168.1.37\n   Subnet Mask . . . . . : 255.255.255.0\n   Default Gateway . . . : 192.168.1.1\n   Vibes  . . . . . . . .: immaculate\n");
      else if(c==="bsod")  { bsod(); return; }
      else if(c==="dir"){
        const r=fsResolve(cwd);
        if(r&&r.node.kids){
          let out=`\n Directory of ${cwd}\n\n`;
          for(const [k,v] of Object.entries(r.node.kids))
            out+= v.kids? `    <DIR>          ${k}\n` : `           ${String((v.body||"").length||1024).padStart(6)} ${k}\n`;
          print(out);
        } else print("File Not Found");
      }
      else if(c==="cd"){
        if(!arg||arg==="."){ }
        else if(arg===".."){ const up=cwd.split("\\").slice(0,-1).join("\\"); if(up.includes("\\")||up.endsWith(":"))cwd=up; }
        else{
          const target=arg.includes(":")?arg:cwd+"\\"+arg;
          const r=fsResolve(target);
          if(r&&r.node.kids)cwd=r.path;
          else print("The system cannot find the path specified.");
        }
      }
      else if(c==="type"){
        const r=fsResolve(cwd+"\\"+arg);
        if(r&&r.node.type==="txt")print("\n"+r.node.body+"\n");
        else print("The system cannot find the file specified.");
      }
      else if(c==="tree") print("C:.\n├── Documents and Settings\n│   └── "+USER+"\n│       ├── My Documents\n│       └── Desktop\n├── Program Files\n└── WINDOWS\n    └── system32");
      else print(`'${cmd}' is not recognized as an internal or external command,\noperable program or batch file.`);
      prompt();
    }
  }});
  return w;
}

/* ----- Display properties / theme switcher ----- */
function appDisplay(){
  const w=createWindow({title:state.os==="xp"?"Display Properties":"Personalization",icon:IC.display(16),width:460,height:420,noMax:true,build(body,w){
    body.innerHTML="";
    const d=el("div","disp-body");
    body.append(d);
    let tab="desktop";
    function render(){
      d.innerHTML="";
      const tabs=el("div","disp-tabs");
      [["desktop","Desktop"],["themes","Operating System"]].forEach(([k,l])=>{
        const t=el("span",k===tab?"on":"",l); t.onclick=()=>{tab=k;render()}; tabs.append(t);
      });
      const pane=el("div","disp-pane");
      if(tab==="desktop"){
        pane.innerHTML="<h4>Background</h4>";
        const wg=el("div","wallgrid");
        const choices = state.os==="xp" ? ["bliss","azul","ember","slate"] : ["aurora","ember","azul","slate"];
        choices.forEach(k=>{
          const p=el("div","wp"+(state.wall[state.os]===k?" on":""));
          p.style.background=WALLS[k]; p.title=k;
          p.onclick=()=>{ state.wall[state.os]=k; save(); applyWall(); render(); };
          wg.append(p);
        });
        pane.append(wg);
      }else{
        pane.innerHTML="<h4>Switch operating system</h4><div>Switching performs a (simulated) reboot. Your notes and wallpaper survive.</div>";
        const row=el("div","osrow");
        [["xp","Windows XP","Luna. Green hills. Optimism."],["vista","Windows Vista","Glass. Glow. UAC prompts."]].forEach(([k,name,desc])=>{
          const c=el("div","oscard"+(state.os===k?" on":""),`<b>${name}</b><br><span style="color:#666">${desc}</span>`);
          c.onclick=()=>{ if(state.os!==k) rebootTo(k); };
          row.append(c);
        });
        pane.append(row);
      }
      d.append(tabs,pane);
    }
    render();
  }});
  return w;
}

/* =====================================================================
   power flows
   ===================================================================== */
function closeAllWindows(){ [...windows].forEach(closeWin); closeStart(); }
function rebootTo(os){
  state.os=os; save();
  closeAllWindows();
  Snd.shutdown();
  showScreen("offscreen");
  $("offscreen").innerHTML=`<div style="color:#ccc;font-size:16px">Restarting…</div>`;
  setTimeout(bootScreen, 1400);
}
function logOff(){
  closeAllWindows();
  Snd.shutdown();
  setTimeout(loginScreen, 700);
}
function shutdownDialog(){
  dialog({title:"Turn off computer",icon:IC.power(30),text:"What do you want the computer to do?",buttons:["Stand By","Turn Off","Restart","Cancel"]});
  // wire the real actions onto the dialog we just made (last .dlg)
  const dl=[...document.querySelectorAll(".dlg")].pop();
  const [sb,off,rs]=dl.querySelectorAll("button");
  off.onclick=()=>{dl.remove();shutdown()};
  rs.onclick=()=>{dl.remove();rebootTo(state.os)};
  sb.onclick=()=>{dl.remove();dialog({title:"Stand By",text:"The computer pretends to sleep.<br>It is, in fact, a browser tab and cannot sleep.",icon:IC.display(32)})};
}
function shutdown(){
  closeAllWindows();
  Snd.shutdown();
  showScreen("offscreen");
  $("offscreen").innerHTML=state.os==="xp"
    ? `<div>It is now safe to turn off<br>your computer.</div><div class="again" id="pon">Power on</div>`
    : `<div style="color:#9db8c8;font-size:18px">Shutting down…</div>`;
  if(state.os!=="xp") setTimeout(()=>{ $("offscreen").innerHTML=`<div style="color:#444;font-size:15px">■</div><div class="again" id="pon">Power on</div>`; hookPon(); },1800);
  else hookPon();
  function hookPon(){ const p=$("offscreen").querySelector("#pon"); if(p)p.onclick=bootMenu; }
}
function bsod(){
  closeAllWindows();
  showScreen("bsod");
  $("bsod").textContent =
`A problem has been detected and Windows has been shut down to prevent damage
to your computer.

NOSTALGIA_OVERFLOW_IN_NONPAGED_AREA

If this is the first time you've seen this Stop error screen,
restart your computer. If this screen appears again, follow
these steps:

Check to make sure any new hardware or software is properly installed.
This is a simulation: no actual damage has occurred, or ever will.

Technical information:

*** STOP: 0x0000007B (0xC0000034, 0x00000000, 0x00000000, 0x00000000)

Beginning dump of physical memory
Physical memory dump complete.
Contact your system administrator (that's you) for further assistance.

                         Press any key or click to restart`;
  const once=()=>{ removeEventListener("keydown",once); $("bsod").onclick=null; bootScreen(); };
  setTimeout(()=>{ addEventListener("keydown",once,{once:true}); $("bsod").onclick=once; },600);
}

/* ---------- enter desktop ---------- */
function enterDesktop(){
  showScreen("desktop");
  setTheme();
  balloonShown=false;
  scheduleBalloon();
  if(state.os==="vista" && !sessionStorage.getItem("welcomed")){
    sessionStorage.setItem("welcomed","1");
    setTimeout(()=>dialog({title:"Welcome Center",icon:IC.flag(36),
      text:"<b>Welcome to Windows Vista™ (simulated)</b><br><br>Everything is glass now. Some things will ask<br>for your permission. This was considered progress."}),900);
  }
}

/* ---------- go ---------- */
addEventListener("pointerdown",()=>Snd.unlock(),{once:true});
bootMenu();
