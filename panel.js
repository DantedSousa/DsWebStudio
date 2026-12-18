const $=id=>document.getElementById(id),food=shop==='pizzaria',dialog=document.querySelector('dialog');
const brand=food?'Bella Napoli':'Obsidian',names=food?['Pedidos','Cardápio','Avaliações']:['Atendimentos','Agenda','Serviços','Avaliações'];
const msg=s=>$('msg').textContent=s;
let d,tab=0,scheduleDay=DS.dates()[demo?1:0],audio,pending=false,logged=false;
document.body.classList.toggle('dark',!food);
document.title=$('brand').textContent=brand+' · Gestão';
$('mode').textContent=demo?'Demo · Neste navegador':'Acesso privado';
$('exit').textContent=demo?'Reiniciar demo':'Sair';
$('title').textContent=food?'Pedidos da cozinha':'Agenda da equipe';
$('status').innerHTML=['Todos','Em aberto','A receber',...new Set([...DS.route({food}),...DS.route({food,delivery:true}),'Cancelado'])].map(s=>'<option>'+s+'</option>').join('');
const button=(label,fn,cls='')=>'<button class="'+cls+'" onclick="'+fn+'">'+label+'</button>';
const time=o=>new Date(o.created).toLocaleString('pt-BR',{timeZone:'America/Fortaleza',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const when=o=>o.food?time(o):shortDay(o.date)+' · '+o.time+' · '+o.person;
const dateOf=o=>o.date||new Date(o.created-10800000).toISOString().slice(0,10);
function filtered(){
 const q=$('search').value.trim().toLowerCase(),status=$('status').value;
 return d.orders.filter(o=>(!$('day').value||dateOf(o)===$('day').value)&&
 [o.id,o.name,o.detail,o.person,o.phone].join(' ').toLowerCase().includes(q)&&
 (status==='Todos'||status===o.status||status==='Em aberto'&&!DS.ended(o)||status==='A receber'&&!o.paid&&o.status!=='Cancelado'))
 .sort((a,b)=>Number(DS.ended(a))-Number(DS.ended(b))||(food?b.id-a.id:(a.date+a.time).localeCompare(b.date+b.time)))
}
function render(){
 $('desk').hidden=false;$('login').hidden=true;$('exit').hidden=false;
 const active=d.orders.filter(o=>o.status!=='Cancelado'),sum=list=>fmt(list.reduce((a,o)=>a+o.total,0));
 const stats=[['Aguardando',active.filter(o=>o.status===DS.route(o)[0]).length],['Em andamento',active.filter(o=>!DS.ended(o)&&o.status!==DS.route(o)[0]).length],['A receber',sum(active.filter(o=>!o.paid))],['Recebido',sum(active.filter(o=>o.paid))]];
 $('stats').innerHTML=stats.map(([k,v])=>'<article><small>'+k+'</small><strong>'+v+'</strong></article>').join('');
 $('tabs').innerHTML=names.map((n,i)=>button(n,'goTab('+i+')',i===tab?'selected':'')).join('');
 $('toggle').textContent=d.open?'● Pausar atendimento':'Retomar atendimento';
 $('toggle').className=d.open?'good':'primary';
 $('filters').hidden=tab!==0;
 const view=$('view');
 if(!tab){
 view.innerHTML='<div class="grid">'+filtered().map(o=>{
 const next=DS.route(o)[DS.route(o).indexOf(o.status)+1];
 return `<article class="card"><div class="row"><small>#${o.id}</small><span class="tag">${o.status}</span></div>
 <div><h2>${safe(o.name)}</h2><small>${when(o)}</small></div>
 <p>${safe(o.detail)}</p>${o.notes?'<p>Obs. '+safe(o.notes)+'</p>':''}
 <div class="row bottom"><strong>${fmt(o.total)}</strong><small class="${o.paid?'good':''}">${o.method} · ${o.paid?(o.status==='Cancelado'?'Conferir estorno':'Pago'):'Pendente'}</small></div>
 <div class="group">${button('Detalhes','details('+o.id+')')}${!DS.ended(o)?button('→ '+next,'changeStatus('+o.id+')','primary'):''}</div></article>`
 }).join('')+'</div>';
 if(!filtered().length)view.innerHTML='<article class="empty">Nenhum registro aqui. Novas solicitações aparecem automaticamente.</article>'
 }else if(names[tab]==='Agenda'){
 const cells=DS.slots.map(t=>'<span>'+t+'</span>'+DS.staff.map((p,i)=>{
 const o=d.orders.find(v=>v.date===scheduleDay&&v.time===t&&v.person===p&&v.status!=='Cancelado');
 const blocked=d.blocked.includes([scheduleDay,t,p].join('/'));
 if(!o&&!blocked&&!DS.available(d,scheduleDay,t,p))return '<span>Encerrado</span>';
 return o?button(safe(o.name)+' · '+o.status,'details('+o.id+')','taken'):button(blocked?'Bloqueado':'Livre','blockSlot('+i+','+DS.slots.indexOf(t)+')',blocked?'blocked':'good')
 }).join('')).join('');
 view.innerHTML='<div class="group"><select aria-label="Data da agenda" onchange="scheduleDay=this.value;render()">'+DS.dates().map(day=>'<option '+(day===scheduleDay?'selected':'')+' value="'+day+'">'+shortDay(day)+'</option>').join('')+'</select> Selecione um horário livre para bloquear ou um bloqueado para liberar.</div><div class="schedule"><span></span><strong>André</strong><strong>Rafael</strong>'+cells+'</div>'
 }else if(names[tab]==='Avaliações'){
 const rated=d.orders.filter(o=>o.rating);
 view.innerHTML=rated.length?'<div class="grid">'+rated.map(o=>'<article class="card"><small>#'+o.id+' · '+safe(o.name)+'</small><h2 class="bad">'+'★'.repeat(o.rating.stars)+'</h2><p>'+safe(o.rating.text)+'</p></article>').join('')+'</div>':'<article class="empty">As avaliações enviadas após cada atendimento aparecerão aqui.</article>'
 }else view.innerHTML='<div class="grid">'+d.menu.map((m,i)=>'<article class="card"><h2>'+safe(m.name)+'</h2><p>'+fmt(m.price)+' · '+(m.active?'Disponível':'Indisponível')+'</p>'+button('Editar preço e disponibilidade','edit('+i+')')+'</article>').join('')+'</div>';
}
function goTab(i){tab=i;render()}
function modal(html){$('popup').innerHTML=html;if(!dialog.open)dialog.showModal()}
$('close').onclick=()=>dialog.close();
function details(id){
 const o=d.orders.find(v=>v.id===id);
 const whatsapp=o.phone?'<a class="link" rel="noreferrer" target="_blank" href="https://wa.me/55'+o.phone+'?text='+encodeURIComponent(brand+' · #'+id+' · '+o.status+' · '+when(o))+'">WhatsApp ↗</a>':'';
 modal(`<small>#${id} · ${o.status}</small><h2>${safe(o.name)}</h2><p class="space">${when(o)}<br>${safe(o.detail)}<br>${safe(o.address)}<br>${safe(o.phone)}<br>${safe(o.notes)}</p><strong>${fmt(o.total)} · ${o.method} · ${o.paid?'Pago':'Pendente'}</strong>
 <p class="space sub">Conferência manual. Marcar como pago não movimenta dinheiro. Cancelar não faz estorno.</p>
 <div class="group">${whatsapp}${!demo&&!o.paid&&!DS.ended(o)?button(o.link?'Editar cobrança':'Vincular cobrança Nubank','attach('+id+')'):''}${button('Imprimir','window.print()')}${o.status!=='Cancelado'?button(o.paid?'Reabrir pagamento':'Marcar pago','mark('+id+')'):''}
 ${!DS.ended(o)?button('Cancelar','cancelOrder('+id+')','bad')+(!food&&o.status!=='Em atendimento'?button('Reagendar','move('+id+')','primary'):''):''}</div>`)
}
function attach(id){
 const o=d.orders.find(v=>v.id===id);
 modal('<h2>Cobrança #'+id+'</h2><p class="space">Gere no Nu Empresas um link exclusivo de '+fmt(o.total)+'. Verifique o valor e o recebedor. O link fica disponível no acompanhamento deste cliente.</p><form><label>Link do Nubank<input name="url" type="url" maxlength="2048" value="'+safe(o.link)+'"></label><button class="primary">Salvar link</button></form><p class="space sub">Salve em branco para retirar o link. A remoção não cancela a cobrança no banco.</p>');
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();mutate({action:'link',id,url:new FormData(e.target).get('url').trim()})}
}
function edit(i){
 const m=d.menu[i];
 modal('<h2>'+safe(m.name)+'</h2><form><label>Preço em reais<input type="number" min="0.01" step="0.01" max="10000" name="price" value="'+(m.price/100).toFixed(2)+'" required></label><label><input type="checkbox" name="active" '+(m.active?'checked':'')+'> Disponível</label><button class="primary">Salvar</button></form>');
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);mutate({action:'menu',index:i,price:Math.round(Number(f.get('price'))*100),active:f.has('active')})}
}
function move(id){
 const o=d.orders.find(v=>v.id===id);
 const sel=(title,name,values,v)=>'<label>'+title+'<select name="'+name+'">'+values.map(x=>'<option value="'+x+'" '+(x===v?'selected':'')+'>'+(name==='date'?shortDay(x):x)+'</option>').join('')+'</select></label>';
 modal('<h2>Reagendar #'+id+'</h2><form>'+sel('Dia','date',DS.dates(),o.date)+sel('Profissional','person',DS.staff,o.person)+sel('Horário','time',DS.slots,o.time)+'<button class="primary">Salvar horário</button></form>');
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();mutate({action:'move',id,...Object.fromEntries(new FormData(e.target))})}
}
function mark(id){if(confirm('Conferiu o recebimento? Alterar apenas o registro financeiro?'))mutate({id,action:'paid'})}
function cancelOrder(id){if(confirm('Cancelar #'+id+'? Não há estorno automático.'))mutate({id,action:'cancel'})}
function changeStatus(id){mutate({id,action:'next'})}
function blockSlot(i,j){mutate({action:'block',date:scheduleDay,person:DS.staff[i],time:DS.slots[j]})}
$('toggle').onclick=()=>mutate({action:'open'});
$('search').oninput=$('status').onchange=$('day').onchange=render;
$('clear').onclick=()=>{$('day').value=$('search').value='';$('status').selectedIndex=0;render()};
$('csv').onclick=()=>{
 const rows=[['ID','Nome','Data','Detalhe','Situação','Total em reais','Forma','Pago'],...filtered().map(o=>[o.id,o.name,when(o),o.detail,o.status,(o.total/100).toFixed(2).replace('.',','),o.method,o.paid?'sim':'não'])];
 const csv=rows.map(row=>row.map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));a.download=shop+'-'+DS.date()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
$('sound').onclick=async()=>{if(audio){await audio.close();audio=null;$('sound').textContent='Ativar som'}else{audio=new AudioContext();await audio.resume();beep();$('sound').textContent='Som ligado'}};
function beep(){if(audio){const osc=audio.createOscillator(),gain=audio.createGain();gain.gain.value=.08;osc.frequency.value=760;osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.22)}}
function locked(){logged=false;d=null;dialog.close();$('desk').hidden=$('exit').hidden=true;$('login').hidden=false;$('view').innerHTML=$('popup').innerHTML=$('stats').innerHTML=''}
async function refresh(force=false){
 if(pending||(!force&&!logged))return;
 try{
 const data=await api('list');if(pending||(!force&&!logged))return;
 if(dialog.open&&!force)return;
 if(d&&data.seq>d.seq){beep();msg('Nova solicitação #'+data.seq+' · confira os filtros.')}
 if(!d)msg(demo?'Dados fictícios. Use a loja neste navegador para testar o painel.':'Sessão iniciada. Os totais incluem o histórico sem cancelamentos.');
 logged=true;
 if(force||!d||data.rev!==d.rev){d=data;render()}
 $('clock').textContent='ATUALIZADO ÀS '+new Date().toLocaleTimeString('pt-BR')+' · '+(data.open?'ABERTO':'PAUSADO')
 }catch(e){if(e.code===401)locked();msg(e.message)}
}
async function mutate(x){
 if(pending)return;pending=true;
 try{d=await api('update',{...x,rev:d.rev});dialog.close();render();msg('Alteração salva.')}
 catch(e){if(e.code===401)locked();else dialog.close();msg(e.message)}
 finally{pending=false;refresh()}
}
$('login').onsubmit=async e=>{e.preventDefault();try{await api('login',{password:new FormData(e.target).get('password')});e.target.reset();refresh(true)}catch(e){msg(e.message)}};
$('exit').onclick=async()=>{
 if(demo){if(confirm('Restaurar os exemplos desta loja neste navegador?')){await api('reset',{});localStorage.removeItem(receiptKey);location.reload()}}
 else{await api('logout',{});locked();msg('Sessão encerrada.')}
};
$('exit').hidden=true;refresh(true);setInterval(()=>refresh(),5000);window.addEventListener('storage',()=>refresh());
