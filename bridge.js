const shop=location.pathname.includes('/pizzaria/')?'pizzaria':'barbearia';
const demo=!document.querySelector('meta[name="privado"]');
const storeKey='ds-shop-4-'+shop, receiptKey='ds-last-'+shop;
const idKey=()=>crypto.randomUUID();
const fmt=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const shortDay=day=>day.split('-').reverse().slice(0,2).join('/');
const safe=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
function newDemo(){
 const d=DS.empty(shop);
 for(let i=0;i<3;i++){
 const pizza=shop==='pizzaria',x={cart:[+(i===0),+(i===1),+(i===2)],crust:false,delivery:i===1,method:['Pix','Cartão','Presencial'][i],service:i,date:DS.dates()[1],time:DS.slots[i],person:DS.staff[i%2],total:d.menu[i].price+(pizza&&i===1?700:0)};
 const o=DS.create(d,x,idKey(),true);o.name=['Marina Lima','Caio Melo','Bruno Reis'][i];o.created-=(35-i*14)*60000;o.status=DS.route(o)[2-i];o.paid=i===0;
 }
 return d
}
async function api(path,payload){
 if(!demo){
  const r=await fetch('/api/'+shop+'/'+path,{method:payload?'POST':'GET',headers:payload?{'Content-Type':'application/json'}:{},body:payload?JSON.stringify(payload):undefined,cache:'no-store'});
  const json=await r.json();if(!r.ok){const err=new Error(json.error);err.code=r.status;throw err}return json
 }
 const run=()=>{
  let raw=localStorage.getItem(storeKey),d=raw?JSON.parse(raw):newDemo();
  if(!raw)localStorage.setItem(storeKey,JSON.stringify(d));
  if(path==='catalog')return DS.catalog(d);
  if(path==='list')return d;
  let out=d;
  if(path==='create')out=DS.receipt(DS.create(d,payload,payload.token,true));
  else if(path==='update')DS.change(d,payload);
  else if(path==='reset')out=d=newDemo();
  else{
   const order=d.orders.find(o=>o.token===payload.token);
   if(!order)throw Error('Solicitação não encontrada.');
   if(path==='track')return DS.receipt(order);
   if(path==='rate'){DS.rate(order,payload);d.rev++;out=DS.receipt(order)}
  }
  localStorage.setItem(storeKey,JSON.stringify(d));return out
 };
 return navigator.locks?navigator.locks.request(storeKey,run):run()
}
