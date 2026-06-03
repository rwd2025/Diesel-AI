const SUPABASE_URL = 'https://uxpkqwcmvtqvubibbrek.supabase.co';
const AUTH_USER_ID = localStorage.getItem('rwd_auth_user_id') || '11111111-1111-1111-1111-111111111111';
const view = document.getElementById('view');
const tabs = document.querySelectorAll('.bottom-nav button');
const templates = {
  home: 'homeTemplate', dashboard: 'dashboardTemplate', schedule: 'scheduleTemplate', clock: 'clockTemplate', more: 'moreTemplate'
};

function render(tab='home'){
  tabs.forEach(b=>b.classList.toggle('active', b.dataset.tab===tab));
  const t = document.getElementById(templates[tab] || 'homeTemplate');
  view.innerHTML = t.innerHTML;
  if(tab==='dashboard') initDashboard();
  if(tab==='clock') initClocks();
  if(tab==='home') initHome();
}

tabs.forEach(b=>b.addEventListener('click',()=>render(b.dataset.tab)));
document.addEventListener('click', e=>{
  const mod = e.target.closest('[data-module]')?.dataset.module;
  if(mod==='dashboard'||mod==='clock'||mod==='schedule') render(mod);
  if(mod && !['dashboard','clock','schedule'].includes(mod)) alert(`${mod} screen will connect to Supabase function next.`);
});

async function callFn(name, body){
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  return await res.json();
}

async function initDashboard(){
  drawChart([0,0,0,1559.92,0,0,0]);
  try{
    const d = await callFn('get-dashboard', {auth_user_id: AUTH_USER_ID});
    if(d.success){
      dashCustomers.textContent=d.counts.customers; dashTrucks.textContent=d.counts.trucks;
      dashQuotes.textContent=d.counts.quotes; dashInvoices.textContent=d.counts.invoices;
      weeklyTotal.textContent = money(d.money.invoiced_total);
      freeInvoices.textContent = `${d.subscription.remaining_free_invoices} / ${d.subscription.free_invoice_limit}`;
    }
  }catch(err){ console.log(err); }
}
function drawChart(vals){
  const max = Math.max(...vals,1); weeklyChart.innerHTML='';
  vals.forEach(v=>{const b=document.createElement('div'); b.className='bar'; b.style.height=`${Math.max(8,(v/max)*120)}px`; weeklyChart.appendChild(b);});
}
function money(n){return Number(n||0).toLocaleString('en-US',{style:'currency',currency:'USD'});}

function initHome(){
  document.getElementById('askBtn').addEventListener('click', async()=>{
    const text = document.getElementById('aiInput').value.trim();
    const out = document.getElementById('aiOutput');
    if(!text){out.textContent='Type, speak, scan, or attach something first.'; return;}
    out.textContent='RW AI is thinking...';
    if(/water pump|x15|part|oem/i.test(text)){
      try{ const r = await callFn('oracle-parts-search', {query:text}); out.textContent = r.answer || JSON.stringify(r.data||r,null,2); }
      catch{ out.textContent='Parts lookup failed. Check function/JWT settings.'; }
    } else if(/dashboard/i.test(text)) render('dashboard');
    else if(/start job|clock/i.test(text)) render('clock');
    else out.textContent='General AI brain will route here. Diesel tools are already wired for parts/dashboard/clock commands.';
  });
}

const clockState = JSON.parse(localStorage.getItem('rwd_clocks')||'{}');
function initClocks(){
  const list = document.getElementById('clockList');
  ['A','B','C'].forEach(id=>{
    if(!clockState[id]) clockState[id]={elapsed:0,running:false,start:null};
    const card=document.createElement('section'); card.className='clock-card'; card.innerHTML=`<div class="eyebrow">Job ${id}</div><div class="clock-display" id="clock${id}">00:00:00</div><div class="clock-actions"><button class="start">Start</button><button class="pause">Pause</button><button class="stop">Stop</button></div>`;
    const [start,pause,stop]=card.querySelectorAll('button');
    start.onclick=()=>{const s=clockState[id]; if(!s.running){s.running=true;s.start=Date.now(); saveClocks();}};
    pause.onclick=()=>{const s=clockState[id]; if(s.running){s.elapsed += Date.now()-s.start; s.running=false; s.start=null; saveClocks();}};
    stop.onclick=()=>{const s=clockState[id]; if(s.running){s.elapsed += Date.now()-s.start;} const hours=(s.elapsed/3600000).toFixed(2); alert(`Job ${id} stopped. Labor time: ${hours} hrs. Apply to Quote / Invoice / Work Order next.`); clockState[id]={elapsed:0,running:false,start:null}; saveClocks(); updateClocks();};
    list.appendChild(card);
  });
  setInterval(updateClocks,1000); updateClocks();
}
function saveClocks(){localStorage.setItem('rwd_clocks',JSON.stringify(clockState));}
function updateClocks(){
  ['A','B','C'].forEach(id=>{const el=document.getElementById(`clock${id}`); if(!el)return; const s=clockState[id]; let ms=s.elapsed+(s.running?Date.now()-s.start:0); el.textContent=fmt(ms);});
}
function fmt(ms){let t=Math.floor(ms/1000),h=Math.floor(t/3600),m=Math.floor((t%3600)/60),s=t%60; return [h,m,s].map(x=>String(x).padStart(2,'0')).join(':');}

render('home');
