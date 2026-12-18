const items = [["Corte masculino", "45 min · Tesoura, máquina e acabamento na navalha.", 4500], ["Barba", "30 min · Desenho, aparo e toalha quente.", 3000], ["Corte + barba", "70 min · Corte completo e barba alinhada.", 6500]];
const panel=document.querySelector('dialog'),box=document.querySelector('#content');
const food=document.body.classList.contains('food');
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function screen(title,body,step=0){
 document.querySelector('#title').textContent=title;
 box.innerHTML=(step?'<div class="progress" aria-label="Etapa '+step+' de 3">'+[1,2,3].map(i=>'<b class="'+(i<=step?'active':'')+'"></b>').join('')+'</div>':'')+body;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
 const heading=document.querySelector('#title');
 heading.tabIndex=-1;heading.focus({preventScroll:true})
}
function options(name,title,values,selected,style=''){
 return `<fieldset><legend>${title}</legend><div class="options ${style}">${values.map((v,i)=>`<label><input type="radio" name="${name}" value="${i}" ${i===selected?'checked':''}><span>${v}</span></label>`).join('')}</div></fieldset>`
}
const cart=items.map(()=>0);
const state={service:0,day:0,time:0,staff:0,delivery:0,crust:0,method:0};
const times=['09:00','10:30','14:00','15:30','17:00','18:30'];
const team=['Sem preferência','André','Rafael'];
const days=[];
for(let i=1;days.length<6;i++){
 const day=new Date();day.setDate(day.getDate()+i);
 if(day.getDay())days.push(day.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'}))
}
function choose(i){
 if(food)cart[i]++;else state.service=i;
 begin()
}
function count(){return cart.reduce((a,b)=>a+b,0)}
function adjust(i,v){cart[i]=Math.max(0,cart[i]+v);begin()}
function more(){panel.close();document.querySelector('#menu').scrollIntoView()}
function total(){
 return food?cart.reduce((a,q,i)=>a+q*(items[i][2]+state.crust*600),0)+state.delivery*700:items[state.service][2]
}
function openPanel(){
 let form='';
 if(food){
  document.querySelector('#count').textContent=count();
  if(!count())return screen('Sua sacola','<p>Sua sacola está vazia.</p><button class="btn" onclick="more()">Ver cardápio</button>');
  form=cart.map((q,i)=>q?`<div class="row"><span>${items[i][0]}<br>${money(items[i][2]*q)}</span><button type="button" aria-label="Diminuir ${items[i][0]}" onclick="adjust(${i},-1)">−</button>${q}<button type="button" aria-label="Aumentar ${items[i][0]}" onclick="adjust(${i},1)">+</button></div>`:'').join('');
  form+=options('crust','Borda de todas as pizzas',['Tradicional','Requeijão<em>+ R$ 6 por pizza</em>'],state.crust);
  form+=options('delivery','Como receber?',['Retirada<em>Sem taxa</em>','Entrega<em>+ R$ 7 por pedido</em>'],state.delivery);
 }else{
  form='<label>Serviço<select name="service">'+items.map(([name,desc,price],i)=>`<option value="${i}" ${state.service===i?'selected':''}>${name} · ${desc.split(' · ')[0]} · ${money(price)}</option>`).join('')+'</select></label>';
  form+=options('staff','Profissional',team,state.staff,'days')+options('day','Próximos dias',days,state.day,'days')+options('time','Horários',times,state.time,'days');
 }
 screen(food?'Sua sacola':'Seu horário',`<form>${form}<div class="row">Total <strong aria-live="polite">${money(total())}</strong></div><button class="btn">Revisar e escolher pagamento →</button></form>${food?'<button class="back" onclick="more()">Adicionar outro sabor</button>':''}`,1);
 const formEl=box.querySelector('form');
 formEl.onchange=e=>{state[e.target.name]=Number(e.target.value);box.querySelector('strong').textContent=money(total());if(!food)checkSlots()};
 formEl.onsubmit=e=>{e.preventDefault();checkout()}
}
function ticket(){
 const line=(name,value)=>`<div class="row"><span>${name}</span><b>${value}</b></div>`;
 return '<div class="ticket">'+(food?
 cart.map((q,i)=>q?line(q+' × '+items[i][0],money(q*items[i][2])):'').join('')+
 (state.crust?line('Borda de requeijão',money(count()*600)):'')+
 (state.delivery?line('Entrega',money(700)):line('Retirada','Sem taxa')):
 line(items[state.service][0],items[state.service][1].split(' · ')[0])+line(team[state.staff],times[state.time])+days[state.day])+
 line('Total',money(total()))+'</div>'
}
