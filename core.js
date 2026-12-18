const DS=(()=>{
 const slots=['09:00','10:30','14:00','15:30','17:00','18:30'],staff=['André','Rafael'];
 const menus={pizzaria:[['Margherita',3990],['Calabresa',4290],['Quatro queijos',4690]],barbearia:[['Corte masculino',4500],['Barba',3000],['Corte + barba',6500]]};
 function check(x,msg='Dados inválidos'){if(!x)throw Error(msg)}
 function date(n=0){return new Date(Date.now()-10800000+n*86400000).toISOString().slice(0,10)}
 function nowTime(){return new Date(Date.now()-10800000).toISOString().slice(11,16)}
 function dates(){let a=[];for(let i=0;a.length<12;i++)if(new Date(date(i)).getUTCDay())a.push(date(i));return a}
 function empty(shop){return {shop,open:true,orders:[],blocked:[],menu:menus[shop].map(([name,price])=>({name,price,active:true})),seq:100,rev:0}}
 const route=o=>o.food?['Novo','Em preparo',o.delivery?'Saiu para entrega':'Pronto','Entregue']:['Solicitado','Confirmado','Em atendimento','Concluído'];
 const ended=o=>o.status==='Cancelado'||o.status===route(o).at(-1);
 const key=o=>[o.date,o.time,o.person].join('/');
 function available(d,day,time,person,skip=0){
  return (day>date()||day===date()&&time>nowTime())&&!d.blocked.includes([day,time,person].join('/'))&&!d.orders.some(o=>o.id!==skip&&o.date===day&&o.time===time&&o.person===person&&o.status!=='Cancelado')
 }
 function slot(d,x,skip=0){
  check(dates().includes(x.date)&&slots.includes(x.time)&&[...staff,'Sem preferência'].includes(x.person),'Selecione um dia e um horário disponíveis.');
  const person=staff.find(p=>(x.person===p||x.person==='Sem preferência')&&available(d,x.date,x.time,p,skip));
  check(person,'Horário indisponível. Escolha outro horário ou profissional.');return {date:x.date,time:x.time,person}
 }
 function create(d,x,token,demo=false){
  const previous=d.orders.find(o=>o.token===token);if(previous)return previous;
  check(d.open,'Atendimento pausado. Tente mais tarde.');
  const food=d.shop==='pizzaria';
  const o={food,token,created:Date.now(),id:d.seq+1,name:demo?'Visitante '+(d.seq+1):String(x.name||'').trim(),phone:demo?'':String(x.phone||'').replace(/\D/g,''),notes:demo?'':String(x.notes||'').trim(),method:x.method,paid:false};
  check(o.name.length>=2&&o.name.length<=60&&o.notes.length<=240&&(demo||/^[1-9]\d{9,10}$/.test(o.phone)),'Informe nome e telefone com DDD.');
  check(['Pix','Cartão','Presencial'].includes(o.method));
  if(food){
   check(Array.isArray(x.cart)&&x.cart.length===d.menu.length&&x.cart.every(v=>Number.isInteger(v)&&v>=0&&v<=30)&&x.cart.some(Boolean),'Escolha de 1 a 30 unidades por sabor.');
   check(typeof x.delivery==='boolean'&&typeof x.crust==='boolean');
   o.delivery=x.delivery;o.address=x.delivery?(demo?'Endereço de exemplo':String(x.address||'').trim()):'';
   check(!x.delivery||(o.address.length>=6&&o.address.length<=180),'Informe o endereço de entrega.');
   const lines=[];o.total=x.delivery?700:0;
   x.cart.forEach((q,i)=>{if(q){let m=d.menu[i];check(m.active,m.name+' indisponível');lines.push(q+' × '+m.name);o.total+=(m.price+(x.crust?600:0))*q}});
   o.detail=lines.join(', ')+(x.crust?' · Borda de requeijão':' · Borda tradicional')+(x.delivery?' · Entrega':' · Retirada')
  }else{
   check(Number.isInteger(x.service)&&d.menu[x.service]?.active,'Serviço indisponível.');
   Object.assign(o,slot(d,x));o.detail=d.menu[x.service].name;o.total=d.menu[x.service].price
  }
  check(x.total===o.total,'O preço mudou. Atualize a página antes de continuar.');
  o.status=route(o)[0];d.seq++;d.orders.unshift(o);d.rev++;return o
 }
 function change(d,x){
  check(x.rev===d.rev,'A lista mudou. Atualize e tente de novo.');
  const o=d.orders.find(v=>v.id===x.id);
  switch(x.action){
   case 'link':{
    check(o&&!ended(o)&&!o.paid,'Pedido indisponível.');
    if(!x.url){delete o.link;break}
    let u;try{u=new URL(x.url)}catch{throw Error('Endereço inválido')}
    check(x.url.length<2048&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/(^|\.)(nubank\.com\.br|nu\.com\.br|nubank\.com)$/.test(u.hostname),'Use um link oficial HTTPS do Nubank.');
    o.link=u.href;break
   }
   case 'open':d.open=!d.open;break;
   case 'menu':check(Number.isInteger(x.index)&&d.menu[x.index]&&Number.isInteger(x.price)&&x.price>0&&x.price<=1000000&&typeof x.active==='boolean');Object.assign(d.menu[x.index],{price:x.price,active:x.active});break;
   case 'block':{
    check(d.shop==='barbearia'&&dates().includes(x.date)&&staff.includes(x.person)&&slots.includes(x.time));
    const k=key(x);if(d.blocked.includes(k))d.blocked=d.blocked.filter(t=>t!==k);else{check(available(d,x.date,x.time,x.person),'Horário ocupado');d.blocked.push(k)}break
   }
   default:
    check(o,'Registro não encontrado');
    if(x.action==='paid'){check(o.status!=='Cancelado');o.paid=!o.paid;delete o.link}
    else{
     check(!ended(o),'Atendimento encerrado');
     if(x.action==='next')o.status=route(o)[route(o).indexOf(o.status)+1];
     else if(x.action==='cancel'){o.status='Cancelado';delete o.link}
     else if(x.action==='move'){check(!o.food&&o.status!=='Em atendimento');Object.assign(o,slot(d,x,o.id))}
     else throw Error('Ação inválida')
    }
    o.updated=Date.now()
  }
  d.rev++
 }
 function catalog(d){return {menu:d.menu,open:d.open,dates:dates(),today:date(),time:nowTime(),busy:d.shop==='pizzaria'?[]:[...d.blocked,...d.orders.filter(o=>o.status!=='Cancelado'&&o.date>=date()).map(key)]}}
 function receipt(o){const {id,status,paid,person,date,time,total,detail,method,rating}=o;return {id,status,paid,person,date,time,total,detail,method,rating,link:o.link}}
 function rate(o,x){check(o&&Number.isInteger(x.stars)&&x.stars>=1&&x.stars<=5&&typeof x.text==='string'&&x.text.length<=280);o.rating={stars:x.stars,text:x.text}}
 return {slots,staff,date,dates,empty,create,change,route,ended,available,key,catalog,receipt,rate,check}
})();
if(typeof module!=='undefined') module.exports=DS;
