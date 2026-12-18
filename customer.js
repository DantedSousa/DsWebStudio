let info,requestId=idKey(),last,loading=false,tracking=false;
const monitor=document.querySelector('#monitor'),notice=document.querySelector('#notice');
async function catalog(){
 try{
 const data=await api('catalog');info=data;
 if(!food&&data.dates[0]===data.today&&DS.slots.every(t=>t<=data.time))data.dates.shift();
 days.splice(0,days.length,...data.dates.slice(0,6).map(shortDay));
 document.querySelectorAll('.cards article').forEach((el,i)=>{
 const item=data.menu[i];
 items[i][2]=item.price;
 el.querySelector('strong').textContent=fmt(item.price);
 const btn=el.querySelector('button');btn.disabled=!item.active||!data.open;
 btn.textContent=!item.active?'Indisponível':!data.open?'Pausado':food?'Adicionar +':'Agendar ↗'
 });
 notice.textContent=data.open?'':'Atendimento pausado. Volte mais tarde.';
 if(!food&&box.querySelector('[name=staff]'))checkSlots()
 }catch{notice.textContent='Sem conexão com a loja. Tente novamente.'}
}
function checkSlots(){
 if(!info||food)return;
 const choices=[...box.querySelectorAll('[name=time]')];
 const possible=choices.filter(el=>{
 const free=(info.dates[state.day]!==info.today||times[el.value]>info.time)&&DS.staff.some(p=>(!state.staff||p===team[state.staff])&&!info.busy.includes([info.dates[state.day],times[el.value],p].join('/')));
 el.disabled=!free;return free
 });
 const submit=box.querySelector('form button.btn');if(!submit)return;
 submit.disabled=!possible.length;
 submit.textContent=possible.length?'Revisar e escolher pagamento →':'Dia cheio · escolha outro dia';
 if(possible.length&&!possible.some(el=>el.checked)){possible[0].checked=true;state.time=Number(possible[0].value)}
}
function begin(){
 tracking=false;
 if(!info?.open){screen('Atendimento indisponível','<p>Aguarde a reabertura da loja ou atualize a página.</p>');return}
 openPanel();if(!food)checkSlots()
}
function checkout(){
 const customer=demo?'<p class="muted">Esta simulação entra no painel de exemplo somente neste navegador. Use dados fictícios.</p>':
 '<label>Nome<input name="name" autocomplete="name" required minlength="2" maxlength="60"></label><label>WhatsApp com DDD<input type="tel" name="phone" autocomplete="tel-national" required maxlength="18"></label>'+
 (food&&state.delivery?'<label>Endereço, número e bairro<input name="address" required minlength="6" maxlength="180"></label>':'')+
 '<label>Observações (opcional)<textarea name="notes" maxlength="240"></textarea></label><p class="muted">Ao enviar, você compartilha estes dados com a loja para atender sua solicitação. A loja confirma disponibilidade e pagamento separadamente.</p>';
 screen('Revise o total','<form>'+ticket()+customer+options('method',demo?'Pagamento simulado':'Preferência de pagamento',['Pix','Cartão',food?(state.delivery?'Na entrega':'Na retirada'):'Na loja'],state.method,'days')+
 '<p class="muted" id="explain"></p><p class="error" role="alert"></p><button class="btn" id="finish">'+(demo?'Concluir simulação':'Enviar solicitação')+'</button><button type="button" class="back" onclick="begin()">Voltar e editar</button></form>',2);
 const explanation=()=>box.querySelector('#explain').textContent=demo?'Nenhuma cobrança será feita.':state.method===2?'Pagamento presencial.':'Aguarde a loja enviar a cobrança. Não envie senhas ou dados de cartão.';
 explanation();box.querySelector('fieldset').onchange=e=>{state.method=Number(e.target.value);explanation()};
 box.querySelector('form').onsubmit=async e=>{
 e.preventDefault();if(loading)return;loading=true;
 const btn=box.querySelector('#finish');btn.disabled=true;
 const input={...Object.fromEntries(new FormData(e.target)),token:requestId,method:['Pix','Cartão','Presencial'][state.method],total:total(),cart:[...cart],crust:!!state.crust,delivery:!!state.delivery,service:state.service,date:info.dates[state.day],time:times[state.time],person:team[state.staff]};
 try{
  last=await api('create',input);
  try{localStorage.setItem(receiptKey,requestId)}catch{}
  latestToken=requestId;requestId=idKey();
  if(food){cart.fill(0);document.querySelector('#count').textContent='0'}
  state.delivery=state.crust=state.method=0;showReceipt();catalog()
 }catch(err){const p=box.querySelector('.error');if(p)p.textContent=err.message;btn.disabled=false;catalog()}
 finally{loading=false}
 }
}
let latestToken;try{latestToken=localStorage.getItem(receiptKey)}catch{}
function showReceipt(){
 tracking=true;
 monitor.hidden=false;monitor.textContent='#'+last.id+' · '+last.status+' →';
 screen((demo?'Simulação':'Solicitação')+' #'+last.id,'<div class="done">✓</div><h3>'+safe(last.status)+'</h3><div class="ticket">'+safe(last.detail)+'<br>'+(food?'':shortDay(last.date)+' · '+last.time+' · '+safe(last.person)+'<br>')+fmt(last.total)+' · '+last.method+' · '+(last.paid?'Pago':'Pendente')+'</div><p class="muted">'+(demo?'Exemplo local, sem cobrança ou atendimento real.':'Acompanhe o andamento aqui. O pagamento é conferido pela loja.')+'</p>'+(!demo&&last.link?'<a class="btn" target="_blank" rel="noreferrer" href="'+safe(last.link)+'">Abrir cobrança Nubank ↗</a><p class="muted">Confira o valor e o recebedor antes de pagar.</p>':'')+'<button class="btn" onclick="review()">'+(last.rating?'Editar avaliação':'Avaliar a experiência ☆')+'</button>'+(demo?'<a class="back" href="painel.html">Ver no painel do dono ↗</a>':''),3)
}
async function follow(){
 if(!latestToken)return;
 try{
 const result=await api('track',{token:latestToken});
 const changed=JSON.stringify(last)!==JSON.stringify(result);last=result;
 monitor.hidden=false;monitor.textContent='#'+last.id+' · '+last.status+' →';
 if(changed&&tracking&&panel.open)showReceipt()
 }catch{monitor.textContent='Atualização indisponível'}
}
monitor.onclick=()=>{if(last)showReceipt();follow()};
panel.addEventListener('close',()=>{tracking=false});
function review(){
 tracking=false;
 if(!last)return screen('Avaliações','<p>Para avaliar, conclua primeiro '+(demo?'uma simulação.':'uma solicitação.')+'</p><button class="btn" onclick="begin()">Começar →</button>');
 screen('Sua avaliação','<form><fieldset><legend>Como foi sua experiência?</legend><div class="stars">'+[1,2,3,4,5].map(i=>'<label><input type="radio" required name="rating" value="'+i+'" '+(last.rating?.stars===i?'checked':'')+' aria-label="'+i+' de 5"><span>★</span></label>').join('')+'</div></fieldset><label>Comentário opcional<textarea name="comment" maxlength="280">'+safe(last.rating?.text)+'</textarea></label><p class="muted">'+(demo?'Somente no painel de exemplo deste navegador. Não use dados pessoais.':'Somente o responsável pela loja recebe sua opinião.')+'</p><p class="error" role="alert"></p><button class="btn">Salvar avaliação</button></form>');
 box.querySelector('form').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 try{last=await api('rate',{token:latestToken,stars:Number(f.get('rating')),text:f.get('comment')});showReceipt();box.querySelector('.muted').textContent='Avaliação salva no painel. Obrigado!'}
 catch(err){box.querySelector('.error').textContent=err.message}
 }
}
catalog();follow();setInterval(()=>{if(!document.hidden){follow();if(!panel.open)catalog()}},8000);window.addEventListener('storage',()=>{follow();if(!panel.open)catalog()});
