const groupNames=['Avestruz','Águia','Burro','Borboleta','Cachorro','Cabra','Carneiro','Camelo','Cobra','Coelho','Cavalo','Elefante','Galo','Gato','Jacaré','Leão','Macaco','Porco','Pavão','Peru','Touro','Tigre','Urso','Veado','Vaca'];
const groupIcons=['🐦','🦅','🐴','🦋','🐶','🐐','🐏','🐫','🐍','🐇','🐎','🐘','🐓','🐈','🐊','🦁','🐒','🐖','🦚','🦃','🐂','🐅','🐻','🦌','🐄'];
const $=id=>document.getElementById(id), money=v=>Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let bolao,picks=[],games=[];
function renderPicks(){
  $('picks').innerHTML=picks.map((g,i)=>`<button class="bolao-pick" data-i="${i}" title="Remover">${String(g).padStart(2,'0')}</button>`).join('');
  $('count').textContent=picks.length===10?'Cartela completa — pronta para adicionar':`${picks.length} de 10 bichos escolhidos`;
  $('count').classList.toggle('complete',picks.length===10);
  document.querySelectorAll('.bolao-group').forEach(button=>{const g=Number(button.dataset.g),qty=picks.filter(item=>item===g).length;button.classList.toggle('chosen',qty>0);const counter=button.querySelector('.choice-count');if(counter)counter.textContent=qty;});
  $('addGame').disabled=picks.length!==10||bolao?.closed;
  $('continue').disabled=!games.length||bolao?.closed;
  document.querySelectorAll('.bolao-pick').forEach(b=>b.onclick=()=>{picks.splice(Number(b.dataset.i),1);renderPicks();});
}
function renderGames(){
  $('games').innerHTML=games.length?games.map((game,i)=>`<div class="saved-game"><b>Cartela ${i+1}</b><span>${game.map(g=>String(g).padStart(2,'0')).join(', ')}</span><button class="secondary" data-remove="${i}">Remover</button></div>`).join(''):'<p>Nenhuma cartela adicionada.</p>';
  $('gamesCount').textContent=games.length;
  $('total').textContent=bolao?money(bolao.price*games.length):money(0);
  $('continue').disabled=!games.length||bolao?.closed;
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{games.splice(Number(b.dataset.remove),1);renderGames();});
}
function choose(group){
  if(picks.length>=10||bolao.closed)return;
  if(picks.filter(item=>item===group).length>=2){
    $('msg').textContent='Esse bicho já foi escolhido 2 vezes. Escolha outro.';
    return;
  }
  picks.push(group);renderPicks();
}
async function init(){
  const id=new URLSearchParams(location.search).get('id');
  const r=await fetch('/api/bolao/'+encodeURIComponent(id||''));
  if(!r.ok){$('title').textContent='Bolão não disponível';return;}
  bolao=await r.json();$('title').textContent=bolao.title;
  const sellerFromLink=new URLSearchParams(location.search).get('vendedor');
  if(sellerFromLink){$('seller').value=sellerFromLink.slice(0,80);$('seller').readOnly=true;}
  const storageKey='bolaoTickets:'+bolao.id;
  const savedIds=JSON.parse(localStorage.getItem(storageKey)||'[]');
  $('myTickets').onclick=()=>{
    if(!savedIds.length){$('msg').textContent='Nenhuma cartela foi guardada neste aparelho ainda.';return;}
    location.href='/meus-bilhetes-bolao.html?ids='+encodeURIComponent(savedIds.join(','));
  };
  $('info').textContent=`Bilhete ${money(bolao.price)} • fecha ${bolao.date.split('-').reverse().join('/')} às ${bolao.closeTime}`;
  $('groups').innerHTML=groupNames.map((name,i)=>`<button class="ticket bolao-group" data-g="${i+1}" aria-label="Grupo ${String(i+1).padStart(2,'0')} ${name}"><span class="choice-count">0</span><span class="animal-icon">${groupIcons[i]}</span><span class="group-number">${String(i+1).padStart(2,'0')}</span><small>${name}</small></button>`).join('');
  document.querySelectorAll('.bolao-group').forEach(b=>b.onclick=()=>choose(Number(b.dataset.g)));
  $('random').onclick=()=>{
    const options=Array.from({length:50},(_,i)=>(i%25)+1);
    for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
    picks=options.slice(0,10);renderPicks();
  };
  $('addGame').onclick=()=>{
    if(picks.length!==10)return;
    games.push([...picks]);picks=[];renderPicks();renderGames();
    $('msg').textContent=`Cartela ${games.length} adicionada. Monte outra ou preencha seus dados para finalizar.`;
    document.querySelector('.cart')?.scrollIntoView({behavior:'smooth',block:'start'});
  };
  $('continue').onclick=async()=>{
    $('msg').textContent='Gerando seus bilhetes de teste...';
    const response=await fetch('/api/bolao/'+encodeURIComponent(bolao.id)+'/test-tickets',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        games,name:$('customerName').value,phone:$('customerPhone').value,seller:$('seller').value
      })
    });
    const data=await response.json();
    if(!response.ok){$('msg').textContent=data.error||'Não foi possível gerar o bilhete.';return;}
    const newIds=data.tickets.map(t=>t.id),allIds=[...new Set([...savedIds,...newIds])];
    localStorage.setItem(storageKey,JSON.stringify(allIds));
    location.href='/meus-bilhetes-bolao.html?ids='+encodeURIComponent(allIds.join(','));
  };
  if(bolao.closed){$('msg').textContent='Este bolão já está fechado.';$('random').disabled=true;}
  renderPicks();renderGames();
}
init().catch(()=>{$('title').textContent='Não foi possível carregar agora.';});
