const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>String(n).padStart(2,'0');
async function init(){
  const id=new URLSearchParams(location.search).get('id');
  const r=await fetch('/api/bolao/'+encodeURIComponent(id||'')+'/public-dashboard');
  const data=await r.json();
  if(!r.ok){$('title').textContent='Concurso não encontrado';$('tickets').innerHTML='<p>Não foi possível abrir esta lista.</p>';return;}
  const b=data.bolao;
  $('title').textContent=b.title;
  $('summary').textContent='Concurso '+String(b.contestNumber||1).padStart(3,'0')+' • '+String(b.date||'').split('-').reverse().join('/');
  if(!data.salesClosed){
    $('tickets').innerHTML='<div class="msg"><b>Lista ainda protegida.</b><br>As apostas serão publicadas automaticamente quando as vendas fecharem.</div>';
    return;
  }
  const tickets=data.tickets||[];
  $('tickets').innerHTML=tickets.length?'<div class="customer-table">'+tickets.map((t,i)=>`<article><div><b>Cartela ${i+1} — ${esc(t.name)}</b><small>Vendedor: ${esc(t.seller)}</small></div><strong>${t.score||0} acerto(s)</strong><span>Rei ${fmt(t.king)}</span><small>${t.picks.map(fmt).join(' - ')}</small></article>`).join('')+'</div>':'<p>Nenhuma aposta registrada neste concurso.</p>';
}
init().catch(()=>{$('title').textContent='Não foi possível carregar';$('tickets').innerHTML='<p>Tente novamente em alguns instantes.</p>';});