const $=id=>document.getElementById(id),key='geek-games-demo-v1',pad=n=>String(n).padStart(2,'0')
const date=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>date(new Date()),time=d=>pad(d.getHours())+':'+pad(d.getMinutes())
const cash=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const cents=v=>!v.trim()?0:/^\d{1,7}([,.]\d{1,2})?$/.test(v.trim())?Math.round(Number(v.trim().replace(',','.'))*100):NaN
const number=c=>(c/100).toFixed(2).replace('.',',')
const start=r=>new Date(r.date+'T'+r.start),end=r=>{if(!r.end)return Infinity;const d=new Date(r.date+'T'+r.end);if(r.end<r.start)d.setDate(d.getDate()+1);return d}
const duration=r=>{const m=Math.floor(((r.end?end(r):Date.now())-start(r))/60000);return m>=0?Math.floor(m/60)+'h '+pad(m%60)+'min':''}
let data=[],filter=0,editing=null,seen='',timer
const fields=['tv','date','start','end','price','obs']
let sale=false
const titles=['Origem','Horário','Hora final','Valor do jogo','Obs.','Guloseimas','Total','Ações']
const setupKey='geek-games-config-v1'
const defaults={models:[{name:'XboxS',rate:800},{name:'PS5',rate:1000},{name:'PS4',rate:500},{name:'Nintendo Switch',rate:500}],tvs:[0,1,0,2,2,2,3],fee:100,rule:'session',billing:'minute'}
function settings(){try{return JSON.parse(localStorage.getItem(setupKey))||structuredClone(defaults)}catch{return structuredClone(defaults)}}
let cfg=settings(),draft,original,snapshot,record
const tvModel=(i,c=cfg)=>c.models[c.tvs[i]]
function mapTVs(){
 $('tvGrid').innerHTML=cfg.tvs.map((_,i)=>{
 const r=data.find(x=>x.tv===i+1&&!x.end),m=tvModel(i)
 return '<button data-tv="'+(i+1)+'" class="'+(r?'taken':'')+'"><b>TV '+pad(i+1)+'</b><span>'+esc(r?.plan?.name||m.name)+'</span><small>'+(r?'Em jogo · '+duration(r):'Livre · '+cash(m.rate)+'/h')+'</small></button>'
 }).join('')
}
$('tvGrid').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const n=Number(b.dataset.tv),r=data.find(x=>x.tv===n&&!x.end)
 if(r)return openSession(r)
 $('day').value=today();render();openSession(null,false,n)
}
function fillTVs(){
 const n=Math.max(cfg.tvs.length,record?.tv||0)
 $('tv').innerHTML=Array.from({length:n},(_,i)=>tvModel(i)||record?.tv===i+1?'<option value="'+(i+1)+'">'+pad(i+1)+' · '+esc(record?.tv===i+1?record.plan?.name||'Registro antigo':tvModel(i).name)+'</option>':'').join('')
}
function refreshPlan(){
 const n=Number($('tv').value)
 snapshot=record?.tv===n?record.plan||null:{...tvModel(n-1),fee:cfg.fee,rule:cfg.rule,billing:cfg.billing}
 $('method').value=record?.tv===n?record.method||'manual':snapshot.billing==='manual'?'manual':'auto'
 $('method').disabled=!snapshot
}
const minutes=r=>Math.max(0,Math.floor(((r.end?end(r):Date.now())-start(r))/60000))||0
function charge(rate,rule,m){return rule==='session'?rate:rule==='hour'?Math.ceil(m/60)*rate:Math.round(m*rate/60)}
function cost(r){
 if(r.method!=='auto'||!r.plan)return r.price
 const p=r.plan,m=minutes(r)
 if(r.players===2&&p.rule==='minute'&&p.billing==='minute')return charge(p.rate+p.fee,p.billing,m)
 return charge(p.rate,p.billing,m)+(r.players===2?charge(p.fee,p.rule,m):0)
}
function recalc(r){
 const p=r.plan,auto=r.method==='auto'
 $('price').readOnly=auto
 if(auto)$('price').value=number(r.price)
 $('rate').textContent=!p?'Registro anterior • valor manual':p.name+' • '+cash(p.rate)+'/h'+(auto?(p.billing==='hour'?' por hora iniciada':' proporcional')+(r.players===2?' + '+cash(p.fee)+({session:' por sessão',minute:'/h proporcional',hour:' por hora iniciada'})[p.rule]+' pela dupla':''):' • Informe o valor completo do jogo, incluindo o adicional da dupla.')
}
function drawAssign(){
 $('assign').innerHTML=draft.tvs.map((k,i)=>'<label>TV '+pad(i+1)+'<select data-index="'+i+'">'+draft.models.map((m,j)=>'<option value="'+j+'" '+(j===k?'selected':'')+'>'+esc(m.name||'Novo console')+'</option>').join('')+'</select></label>').join('')
}
function drawModels(){
 $('models').innerHTML=draft.models.map((m,i)=>'<div class="row"><input required maxlength="32" aria-label="Console '+(i+1)+'" placeholder="Nome" value="'+esc(m.name)+'"><input required aria-label="Preço '+(i+1)+'" inputmode="decimal" value="'+esc(m.text)+'"><button type="button" data-remove="'+i+'" aria-label="Remover console '+(i+1)+'">×</button></div>').join('')
 drawAssign()
}
$('settings').onclick=()=>{
 cfg=settings();original=JSON.stringify(cfg);draft=structuredClone(cfg)
 draft.models.forEach(m=>m.text=number(m.rate))
 $('fee').value=number(cfg.fee);$('rule').value=cfg.rule;$('billing').value=cfg.billing
 $('warning').textContent='';drawModels();$('config').showModal();$('config').scrollTop=0
}
$('dismiss').onclick=()=>$('config').close()
$('models').oninput=e=>{
 const i=Array.from($('models').children).indexOf(e.target.parentElement)
 if(e.target===e.target.parentElement.firstElementChild){draft.models[i].name=e.target.value.trim();drawAssign()}
 else draft.models[i].text=e.target.value
}
$('assign').onchange=e=>draft.tvs[Number(e.target.dataset.index)]=Number(e.target.value)
function warn(msg){$('warning').textContent=msg;$('warning').scrollIntoView({block:'nearest'})}
$('models').onclick=e=>{
 if(e.target.dataset.remove===undefined)return
 const i=Number(e.target.dataset.remove)
 if(draft.tvs.includes(i))return warn('Troque esse console nas TVs antes de removê-lo.')
 draft.models.splice(i,1);draft.tvs=draft.tvs.map(j=>j>i?j-1:j);drawModels()
}
$('plusModel').onclick=()=>{draft.models.push({name:'',text:''});drawModels();$('models').lastElementChild.firstElementChild.focus()}
$('plusTV').onclick=()=>{if(draft.tvs.length>=999)return;draft.tvs.push(0);drawAssign();$('assign').lastElementChild.lastElementChild.focus()}
$('minusTV').onclick=()=>{if(draft.tvs.length>1){draft.tvs.pop();drawAssign()}}
$('preferences').onsubmit=e=>{
 e.preventDefault()
 const names=new Set()
 for(const m of draft.models){
 const name=m.name.toLowerCase()
 if(!name||names.has(name)||!(cents(m.text)>0))return warn('Use nomes distintos e preços maiores que zero.')
 names.add(name)
 }
 const fee=cents($('fee').value)
 if(!Number.isFinite(fee))return warn('Confira o adicional da dupla.')
 if(JSON.stringify(settings())!==original)return warn('As configurações mudaram em outra aba. Abra novamente.')
 if(data.some(x=>!x.end&&x.tv>draft.tvs.length))return warn('Encerre a sessão antes de remover a TV.')
 const next={models:draft.models.map(m=>({name:m.name,rate:cents(m.text)})),tvs:draft.tvs,fee,rule:$('rule').value,billing:$('billing').value}
 try{localStorage.setItem(setupKey,JSON.stringify(next))}catch{return warn('O navegador bloqueou o salvamento.')}
 cfg=next;$('config').close();render();toast('TVs e preços atualizados.')
}

function toast(msg){clearTimeout(timer);$('notice').textContent=msg;timer=setTimeout(()=>$('notice').textContent='',4000)}
const stockKey='geek-games-register-v2'
let products=[],cart=[],legacy=null,selected=null,writing=false
function state(){
 const raw=localStorage.getItem(stockKey)
 return raw?JSON.parse(raw):{sessions:JSON.parse(localStorage.getItem(key)||'[]'),products:[]}
}
function sync(s){data=s.sessions;products=s.products;drawers=s.drawers||{}}
function persist(s){localStorage.setItem(stockKey,JSON.stringify(s));sync(s)}
function load(){
 cfg=settings()
 try{sync(state())}catch{toast('Não foi possível ler os registros. Confira o armazenamento.')}
 render()
 if($('inventory').open)catalog()
}
async function locked(fn,out){
 if(writing)return
 writing=true
 try{if(navigator.locks)await navigator.locks.request(stockKey,fn);else fn()}
 catch{$(out).textContent='Falha no armazenamento. Confira o espaço livre e tente novamente.'}
 finally{writing=false}
}
const norm=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const qty=(items,id)=>items?.find(i=>i.id===id)?.qty||0
function catalog(){
 const list=products.filter(p=>norm(p.name).includes(norm($('query').value)))
 $('inventoryCount').textContent=products.length+' produtos • '+products.reduce((s,p)=>s+p.stock,0)+' unidades • '+products.filter(p=>!p.stock).length+' esgotados'
 $('catalog').innerHTML=list.map(p=>'<div class="goods"><div><strong>'+esc(p.name)+'</strong><small>'+cash(p.price)+' / un.</small></div><span class="'+(p.stock?'on':'out')+'">'+(p.stock?p.stock+' un.':'Esgotado')+'</span><button data-id="'+p.id+'">Editar</button></div>').join('')||'<p class="hint">'+(products.length?'Nenhum produto encontrado.':'Cadastre o primeiro produto para registrar o consumo nas sessões.')+'</p>'
}
function inventory(){
 $('query').value='';catalog();$('inventory').showModal()
}
$('stock').onclick=inventory
$('manage').onclick=inventory
$('backStock').onclick=()=>$('inventory').close()
$('inventory').onclose=()=>{if($('editor').open){picker();update()}}
$('query').oninput=catalog
function product(p=null){
 selected=p
 $('productTitle').textContent=p?'Editar produto':'Novo produto'
 $('productName').value=p?.name||''
 $('unit').value=p?number(p.price):''
 $('stockQty').value=p?.stock??''
 $('productError').textContent=''
 $('product').showModal();$('productName').focus()
}
$('createProduct').onclick=()=>product()
$('catalog').onclick=e=>{if(e.target.dataset.id)product(products.find(p=>p.id===e.target.dataset.id))}
$('cancelProduct').onclick=()=>$('product').close()
$('productForm').onsubmit=e=>{
 e.preventDefault()
 const name=$('productName').value.trim(),price=cents($('unit').value),stock=Number($('stockQty').value)
 const fail=s=>$('productError').textContent=s
 if(!name||!(price>0)||!Number.isSafeInteger(stock)||stock<0)return fail('Confira nome, preço e estoque inteiro.')
 locked(()=>{
 const db=state()
 if(selected&&JSON.stringify(selected)!==JSON.stringify(db.products.find(p=>p.id===selected.id)))return fail('O estoque mudou. Reabra este produto antes de editar.')
 if(db.products.some(p=>p.id!==selected?.id&&norm(p.name)===norm(name)))return fail('Já existe um produto com esse nome.')
 const item={name,price,stock,id:selected?.id||crypto.randomUUID()}
 if(selected)db.products[db.products.findIndex(p=>p.id===item.id)]=item
 else db.products.push(item)
 persist(db);$('product').close();$('query').value='';catalog();render()
 },'productError')
}
function picker(){
 const list=products.filter(p=>norm(p.name).includes(norm($('searchSnack').value)))
 $('stockList').innerHTML=list.map(p=>{
 const line=cart.find(i=>i.id===p.id),n=line?.qty||0,max=p.stock+qty(record?.items,p.id),price=line?.price??p.price
 return '<div class="goods '+(n?'chosen':'')+'" data-item="'+p.id+'"><div><strong>'+esc(line?.name||p.name)+'</strong><small>'+cash(price)+' / un. · '+(max-n>0?(max-n)+' livres':'Sem saldo')+'</small></div><div class="step"><button type="button" aria-label="Retirar '+esc(p.name)+'" data-delta="-1" '+(!n?'disabled':'')+'>−</button><input type="number" min="0" max="'+max+'" aria-label="Quantidade de '+esc(p.name)+'" value="'+n+'" '+(!max?'disabled':'')+'><button type="button" aria-label="Adicionar '+esc(p.name)+'" data-delta="1" '+(n>=max?'disabled':'')+'>+</button></div></div>'
 }).join('')||'<p class="hint">'+(products.length?'Nenhum resultado.':'Use “Produtos” para cadastrar as guloseimas.')+'</p>'
 $('searchSnack').hidden=products.length<5&&!$('searchSnack').value
}
function setQty(row,n,typing=false){
 const id=row.dataset.item,p=products.find(i=>i.id===id)
 if(!p)return
 const max=p.stock+qty(record?.items,id)
 if(!Number.isInteger(n)||n<0||n>max){picker();$('cartError').textContent='Quantidade disponível para esta sessão: '+max;return}
 const old=cart.find(i=>i.id===id)||record?.items?.find(i=>i.id===id)
 cart=cart.filter(i=>i.id!==id)
 if(n)cart.push({id,qty:n,name:old?.name??p.name,price:old?.price??p.price})
 $('cartError').textContent=''
 if(typing){
 row.classList.toggle('chosen',n>0)
 row.querySelector('[data-delta="-1"]').disabled=!n
 row.querySelector('[data-delta="1"]').disabled=n>=max
 row.querySelector('small').textContent=cash(old?.price??p.price)+' / un. · '+(max-n>0?(max-n)+' livres':'Sem saldo')
 }else picker()
 update()
}
$('stockList').onclick=e=>{
 const delta=Number(e.target.dataset.delta)
 if(delta){const row=e.target.closest('[data-item]');setQty(row,qty(cart,row.dataset.item)+delta)}
}
$('stockList').onchange=e=>{if(!e.target.value)e.target.value='0'}
$('stockList').oninput=e=>{
 e.stopPropagation()
 if(e.target.validity.valid)setQty(e.target.closest('[data-item]'),Number(e.target.value),true)
 else $('cartError').textContent='Use uma quantidade inteira dentro do estoque disponível.'
}
$('searchSnack').oninput=picker
function consumption(r){
 r.items=cart;r.legacy=legacy
 r.extra=cart.reduce((s,i)=>s+i.qty*i.price,legacy?.extra||0)
 r.snacks=[legacy?.snacks,...cart.map(i=>i.qty+' × '+i.name)].filter(Boolean).join(', ')
 $('subtotal').textContent=cash(r.extra)
 $('receipt').textContent=[legacy?'Registro anterior · '+cash(legacy.extra):'',...cart.map(i=>i.qty+' × '+i.name+' · '+cash(i.price*i.qty))].filter(Boolean).join('\n')
}
function startCart(r){
 cart=structuredClone(r?.items||[])
 legacy=r?.legacy||(!r?.items&&(r?.snacks||r?.extra)?{snacks:r.snacks,extra:r.extra}:null)
 $('cartError').textContent='';$('searchSnack').value='';picker()
}
function saveCount(db,next,remove,fail){
 for(const p of db.products){
 const before=qty(record?.items,p.id),after=remove?0:qty(cart,p.id)
 const line=cart.find(i=>i.id===p.id)
 if(!remove&&!before&&line&&(line.price!==p.price||line.name!==p.name))return fail('Produto alterado. Retire e selecione novamente.')
 p.stock+=before-after
 if(p.stock<0)return fail('Estoque insuficiente para '+p.name+'. Confira a quantidade.')
 }
 if(!remove&&cart.some(i=>!db.products.some(p=>p.id===i.id)))return fail('Produto indisponível. Reabra o registro.')
 persist({...db,sessions:next});return true
}

const methods=['Dinheiro','Pix','Cartão']
const divided='Dividido'
const partId=i=>'part'+i
$('parts').innerHTML=methods.map((name,i)=>'<div class="portion"><label for="'+partId(i)+'">'+name+'</label><input id="'+partId(i)+'" inputmode="decimal" autocomplete="off" placeholder="0,00"><button type="button" data-fill="'+i+'" aria-label="Completar com '+name+'">Completar</button></div>').join('')
const splitValues=()=>methods.map((_,i)=>cents($(partId(i)).value))
const sumOf=values=>values.reduce((s,n)=>s+n,0)
function splitState(total){
 const amounts=splitValues(),remaining=total-sumOf(amounts)
 const issue=!Number.isSafeInteger(remaining)?'Confira os valores em reais.':remaining>0?'Faltam '+cash(remaining):remaining<0?'Excedeu '+cash(-remaining):amounts.filter(v=>v>0).length<2?'Use pelo menos duas formas de pagamento.':''
 return {amounts,remaining,issue}
}
function showSplit(r){
 const visible=!$('paybox').hidden&&$('form').elements.payment.value===divided
 $('split').hidden=!visible
 if(!visible)return
 const {issue,amounts,remaining}=splitState(r.price+r.extra)
 $('balance').textContent=issue||'✓ Total conferido · '+cash(r.price+r.extra)
 $('balance').classList.toggle('matched',!issue)
 $('parts').querySelectorAll('button').forEach((b,i)=>b.disabled=!Number.isSafeInteger(remaining)||remaining===0||amounts[i]+remaining<0)
}
$('parts').onclick=e=>{
 const i=e.target.dataset.fill
 if(i===undefined)return
 const r=read(),{amounts,remaining}=splitState(r.price+r.extra)
 const value=amounts[i]+remaining
 if(Number.isSafeInteger(value)&&value>=0)$(partId(i)).value=number(value)
 update()
}
const paymentName=r=>!r.end?'Em aberto':r.price+r.extra===0?'Sem cobrança':r.payment===divided&&r.parts?divided:methods.includes(r.payment)?r.payment:'Não informado'
const businessDate=r=>r.end&&!r.sale?date(end(r)):r.date
function received(r,name){
 const method=paymentName(r)
 if(method===divided)return r.parts[name]||0
 return method===name?r.price+r.extra:0
}
function cashState(r){
 const mode=$('form').elements.payment.value
 const due=mode==='Dinheiro'?r.price+r.extra:mode===divided?splitValues()[0]:0
 const tender=cents($('tender').value)
 return {due,tender,change:tender-due}
}
function showChange(r){
 const {due,change}=cashState(r)
 const hidden=$('paybox').hidden||!(due>0)||!Number.isSafeInteger(due)
 $('cashBox').hidden=hidden
 $('tender').disabled=hidden
 if(hidden)return
 $('cashDue').textContent=cash(due)
 const buttons=[due,...[500,1000,2000,5000,10000,20000].filter(n=>n>due).slice(0,3)]
 const html=buttons.map((n,i)=>'<button type="button" data-note="'+n+'">'+(i?'R$ '+n/100:'Valor exato')+'</button>').join('')
 if($('notes').innerHTML!==html)$('notes').innerHTML=html
 const empty=!$('tender').value.trim()
 $('change').classList.toggle('short',!empty&&!(change>=0))
 $('change').textContent=empty?'Troco: —':!Number.isSafeInteger(change)?'Confira o valor recebido.':change<0?'Faltam '+cash(-change):'Troco: '+cash(change)
}
$('notes').onclick=e=>{
 if(!e.target.dataset.note)return
 $('tender').value=number(Number(e.target.dataset.note));update()
}
function paymentDetail(r){
 const label=paymentLabel(r)
 return r.tender==null?label:label+'<br>Recebido em dinheiro: '+cash(r.tender)+'<br>Troco: '+cash(r.change)
}
function paymentLabel(r){
 if(paymentName(r)!==divided)return paymentName(r)
 return methods.filter(m=>received(r,m)>0).map(m=>m+' '+cash(received(r,m))).join('<br>')
}
function totals(closed){
 const groups=methods.concat('Não informado').map(name=>{
 const entries=closed.filter(r=>received(r,name)>0)
 return {name,count:entries.length,value:entries.reduce((sum,r)=>sum+received(r,name),0)}
 })
 return groups.filter((g,i)=>i<3||g.count)
}
let drawers={},drawerDay,drawerMode,drawerStamp
const dateLabel=d=>d.split('-').reverse().join('/')
const hourLabel=iso=>time(new Date(iso))
function till(d,rows=data){
 const day=rows.filter(r=>businessDate(r)===d)
 const net=day.reduce((sum,r)=>sum+(r.end?received(r,'Dinheiro'):0),0)
 const unknown=day.some(r=>paymentName(r)==='Não informado')
 const active=day.filter(r=>!r.end).length
 return {net,unknown,active}
}
const resultLabel=diff=>diff===0?'Caixa conferido':(diff>0?'Sobra de ':'Falta de ')+cash(Math.abs(diff))
const movement=mode=>mode==='out'||mode==='in'
function balanceOf(box,net){
 const entries=box?.moves||[]
 const sum=kind=>entries.reduce((v,m)=>v+(m.kind===kind?m.amount:0),0)
 const added=sum('in'),taken=sum('out')
 return {added,taken,expected:(box?.initial||0)+net+added-taken}
}
function showHistory(box){
 const entries=box?.moves||[]
 $('cashHistory').innerHTML=entries.length?'<h3>Movimentações de caixa</h3>'+entries.slice().reverse().map(m=>{
 const added=m.kind==='in'
 return '<div class="cashLine"><time>'+hourLabel(m.at)+'</time><div><b>'+(added?'Reforço':'Sangria')+'</b><small>'+esc(m.reason)+'</small></div><strong class="'+(added?'on':'difference')+'">'+(added?'+ ':'− ')+cash(m.amount)+'</strong></div>'
 }).join(''):''
}
function paintDrawer(){
 const d=$('day').value,box=drawers[d],{net,unknown,active}=till(d)
 const closed=!!box?.closedAt
 $('drawerStatus').textContent=closed?'Fechado às '+hourLabel(box.closedAt):box?'Aberto às '+hourLabel(box.openedAt):'Sem abertura'
 $('drawerStatus').className=box&&!closed?'on':''
 $('drawerActions').innerHTML=d>today()?'':!box?'<button data-mode="open" class="primary">Abrir caixa</button>':closed?'<button data-mode="reopen">Reabrir caixa</button>':'<button data-mode="out">− Sangria</button><button data-mode="in">＋ Reforço</button><button data-mode="edit">Corrigir abertura</button><button data-mode="close" class="primary">Fechar caixa</button>'
 const {added,taken,expected}=balanceOf(box,net)
 showHistory(box)
 const info=box?[['Dinheiro inicial',box.initial],['Vendas em dinheiro',net],['Reforços (+)',added],['Sangrias (−)',taken],['Saldo esperado',expected]]:[]
 if(closed)info.push(['Dinheiro contado',box.counted])
 $('drawerAmounts').innerHTML=info.map(([name,v])=>'<div>'+name+'<strong>'+cash(v)+'</strong></div>').join('')
 const message=$('drawerMessage')
 message.className='hint'
 if(closed){
 const delta=box.counted-expected
 message.textContent=resultLabel(delta);message.className=delta?'difference':'on'
 }else if(!box)message.textContent=d>today()?'Selecione hoje ou uma data anterior.':'Informe o dinheiro inicial. Os pagamentos já registrados nesta data também entram na conferência.'
 else if(unknown)message.textContent='Informe o pagamento dos registros antigos antes de fechar.'
 else if(active)message.textContent='Há sessões em jogo nesta data. Encerre-as antes de fechar.'
 else message.textContent='Saldo esperado = abertura + vendas em dinheiro (já descontado o troco) + reforços − sangrias.'
}
function previewCount(){
 const field=$('drawerValue'),n=cents(field.value),out=$('checkCount')
 const valid=field.value.trim()&&Number.isSafeInteger(n)
 const {expected}=balanceOf(drawers[drawerDay],till(drawerDay).net)
 const delta=n-expected
 out.textContent=valid&&drawerMode==='close'?resultLabel(delta):''
 out.className=delta?'difference':'on'
 if(valid&&movement(drawerMode)){
 const projected=expected+(drawerMode==='in'?n:-n)
 out.textContent='Saldo após o lançamento: '+cash(projected)
 out.className=projected<0?'difference':'on'
 }
 $('drawerError').textContent=''
}
$('drawerActions').onclick=e=>{
 const mode=e.target.dataset.mode
 if(!mode)return
 const d=$('day').value,box=drawers[d],flow=till(d)
 if(mode==='close'&&(flow.active||flow.unknown))return toast(flow.active?'Encerre as sessões desta data antes de fechar.':'Confira os pagamentos não informados.')
 drawerDay=d;drawerMode=mode;drawerStamp=JSON.stringify([box,flow])
 const title={out:'Registrar sangria',in:'Registrar reforço',open:'Abrir caixa',edit:'Corrigir abertura',close:'Fechar caixa',reopen:'Reabrir caixa'}[mode]
 $('drawerTitle').textContent=title
 $('drawerConfirm').textContent=title
 $('drawerInfo').textContent=dateLabel(d)+' • '+(mode==='reopen'?'O fechamento será desfeito. Os lançamentos e a abertura serão mantidos. Será necessário contar o dinheiro novamente.':mode==='close'?'Saldo esperado de '+cash(balanceOf(box,flow.net).expected)+'. Conte as notas e moedas, incluindo o dinheiro da abertura.':'Informe quanto havia em notas e moedas antes da primeira venda.')
 $('drawerField').hidden=mode==='reopen'
 $('drawerLabel').textContent=mode==='close'?'Dinheiro contado (R$)':'Dinheiro inicial (R$)'
 $('reasonField').hidden=$('reason').disabled=!movement(mode)
 $('reason').value=''
 if(movement(mode)){
 $('drawerInfo').textContent=dateLabel(d)+' • Saldo esperado agora: '+cash(balanceOf(box,flow.net).expected)
 $('drawerLabel').textContent=mode==='in'?'Dinheiro colocado no caixa (R$)':'Dinheiro retirado do caixa (R$)'
 $('reason').placeholder=mode==='in'?'Ex. Reposição de troco':'Ex. Retirada para o cofre'
 }
 $('drawerValue').value=mode==='edit'?number(box.initial):''
 previewCount();$('drawerDialog').showModal()
 if(mode!=='reopen')$('drawerValue').focus()
}
$('drawerCancel').onclick=()=>$('drawerDialog').close()
$('drawerValue').oninput=previewCount
$('drawerForm').onsubmit=e=>{
 e.preventDefault()
 const mode=drawerMode,d=drawerDay,value=$('drawerValue').value.trim(),n=cents(value)
 const fail=s=>$('drawerError').textContent=s
 if(mode!=='reopen'&&(!value||!Number.isSafeInteger(n)))return fail('Informe uma quantia válida. Se o caixa estiver vazio, digite 0.')
 locked(()=>{
 const db=state(),flow=till(d,db.sessions)
 db.drawers??={}
 const box=db.drawers[d]
 if(d>today()||JSON.stringify([box,flow])!==drawerStamp)return fail('O movimento mudou. Feche esta janela e confira o saldo atualizado.')
 const now=new Date().toISOString()
 if(movement(mode)){
 const reason=$('reason').value.trim()
 if(!box||box.closedAt)return fail('Abra o caixa para registrar movimentações.')
 if(n<=0)return fail('Informe um valor maior que zero.')
 if(!reason)return fail('Informe o motivo da movimentação.')
 if(mode==='out'&&n>balanceOf(box,flow.net).expected)return fail('A sangria ultrapassa o saldo esperado em dinheiro.')
 box.moves??=[]
 box.moves.push({kind:mode,amount:n,reason,at:now})
 }
 if(mode==='open')db.drawers[d]={initial:n,openedAt:now}
 if(mode==='edit')box.initial=n
 if(mode==='close'){
 if(flow.active||flow.unknown)return fail('Confira os lançamentos pendentes.')
 box.counted=n;box.closedAt=now
 }
 if(mode==='reopen'){delete box.counted;delete box.closedAt}
 persist(db);$('drawerDialog').close();render()
 toast(mode==='close'?resultLabel(n-balanceOf(box,flow.net).expected):'Caixa atualizado.')
 },'drawerError')
}
function exportDrawer(lines,d){
 const box=drawers[d]
 if(!box)return
 const net=till(d).net,{added,taken,expected}=balanceOf(box,net)
 lines.push([],['Caixa',dateLabel(d)],['Abertura',hourLabel(box.openedAt)],['Dinheiro inicial',number(box.initial)],['Entradas líquidas em dinheiro',number(net)],['Reforços',number(added)],['Sangrias',number(taken)],['Saldo esperado',number(expected)])
 if(box.moves?.length){
 lines.push([],['Horário','Movimentação','Motivo','Valor (R$)'])
 for(const m of box.moves)lines.push([hourLabel(m.at),m.kind==='in'?'Reforço':'Sangria',m.reason,number(m.amount)])
 lines.push([])
 }
 if(box.closedAt)lines.push(['Fechamento',hourLabel(box.closedAt)],['Dinheiro contado',number(box.counted)],['Diferença',number(box.counted-expected)],['Conferência',resultLabel(box.counted-expected)])
}

function closing(closed){
 paintDrawer()
 const groups=totals(closed)
 $('closeDate').textContent=$('day').value.split('-').reverse().join('/')
 $('payments').innerHTML=groups.map(g=>'<div><span>'+g.name+'</span><strong>'+cash(g.value)+'</strong><small>'+g.count+(g.count===1?' lançamento':' lançamentos')+'</small></div>').join('')
 $('oldPayments').hidden=groups.length===3
}
function daily(){return data.filter(r=>businessDate(r)===$('day').value).sort((a,b)=>Number(!!a.end)-Number(!!b.end)||start(b)-start(a))}
function render(){
 mapTVs()
 const d=$('day').value||today();$('day').value=d
 const day=daily(),live=data.filter(r=>!r.end),closed=day.filter(r=>r.end),list=day.filter(r=>filter===0||(filter===1?!r.end:filter===2?r.end&&!r.sale:r.sale))
 $('dayTitle').textContent=d===today()?'Hoje':new Date(d+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'short'})

 $('done').textContent=closed.filter(r=>!r.sale).length
 $('snackSum').textContent=cash(closed.reduce((s,r)=>s+r.extra,0))
 closing(closed)
 $('amount').textContent=cash(closed.reduce((s,r)=>s+r.price+r.extra,0))
 $('active').textContent=live.length;const other=live.filter(r=>r.date!==d)
 $('elsewhere').hidden=!other.length
 if(other.length){$('elsewhere').textContent='TV '+other[0].tv+' em jogo desde '+start(other[0]).toLocaleDateString('pt-BR')+' • Ver sessão ↗';$('elsewhere').onclick=()=>openSession(other[0])}
 Array.from($('filters').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===filter)))
 $('rows').innerHTML=list.map(o=>{const r={...o,price:cost(o)};return '<tr>'+[
 r.sale?'<span class="counter">Avulsa</span>':'TV '+pad(r.tv)+'<small>'+esc(r.plan?.name||'')+(r.players===2?' · Dupla':'')+'</small>',r.sale?r.start:r.start+'<small>'+(businessDate(r)!==r.date?'Dia anterior · ':'')+duration(r)+'</small>',r.sale?'—':r.end?r.end:'<span class="on">● Em jogo</span>',r.sale?'—':cash(r.price),esc(r.obs||'—'),esc(r.snacks||'—')+(r.extra?'<small>'+cash(r.extra)+'</small>':''),'<strong>'+cash(r.price+r.extra)+'</strong><small>'+paymentDetail(r)+'</small>',
 '<button data-edit="'+r.id+'">Editar</button>'+(!r.end?'<button class="finish" data-finish="'+r.id+'">Encerrar</button>':'')
 ].map((v,i)=>'<td data-title="'+titles[i]+'">'+v+'</td>').join('')+'</tr>'}).join('')
 $('empty').innerHTML=list.length?'':day.length?'<strong>Nenhum registro neste filtro.</strong>':'<strong>Nenhum registro neste dia</strong><p>Abra uma sessão ou registre uma venda no balcão.</p><button id="first">＋ Registrar sessão</button>'
 if($('first'))$('first').onclick=()=>openSession()
}
function read(){
 if(sale){
 const n=new Date(),stamp=record?.start||time(n)
 const r={sale:true,date:record?.date||date(n),start:stamp,end:stamp,price:0,obs:$('obs').value.trim()}
 consumption(r)
 return r
 }
 let r=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]))
 r.players=Number($('players').value);r.plan=snapshot;r.method=$('method').value
 r.tv=Number(r.tv);r.price=cents(r.price);consumption(r)
 r.price=cost(r)
 return r
}
function update(){
 const r=read();if(!sale)recalc(r)
 $('paybox').hidden=$('paybox').disabled=!r.end||r.price+r.extra===0&&!sale
 showSplit(r)
 showChange(r)
 $('sum').textContent=Number.isFinite(r.price+r.extra)?cash(r.price+r.extra):'—'
 $('duration').textContent=r.start&&r.date?(r.end?'Duração '+duration(r)+(r.end<r.start?' • dia seguinte':''):'Em jogo • '+duration(r)):''
 $('save').textContent=sale?(editing?'Salvar venda':'Finalizar venda'):r.end?'Salvar e encerrar':'Salvar sessão'
 $('error').textContent=''
}
function finishNow(){
 const r=read(),n=new Date()
 $('end').value=time(n);update()
 if(!r.start||date(end({...r,end:time(n)}))!==today()||start(r)>n){$('end').value='';update();$('error').textContent='Informe a hora final manualmente. Cada sessão deve durar menos de 24 horas.'}
 if(!$('price').readOnly)$('price').focus()
}
function openSession(r=null,finish=false,tv,standalone=false){
 sale=!!(standalone||r?.sale)
 $('game').hidden=$('game').disabled=sale
 $('saleHint').hidden=!sale
 $('sumLabel').textContent=sale?'Total da venda':'Total da sessão'
 $('del').textContent=sale?'Cancelar venda':'Excluir'
 $('obs').placeholder=sale?'Opcional':'Ex. Segundo controle'
 record=r;fillTVs()
 editing=r?.id||null;seen=JSON.stringify(r)
 $('form').reset();$('heading').textContent=finish?'Encerrar sessão':r?'Editar sessão':'Nova sessão'
 methods.forEach((name,i)=>$(partId(i)).value=r?.parts?.[name]?number(r.parts[name]):'')
 $('tender').value=r?.tender!=null?number(r.tender):''
 $('del').hidden=!r
 $('form').elements.payment.value=r?.payment||''
 if(sale){
 $('heading').textContent=r?'Editar venda avulsa':'Venda avulsa'
 $('saleHint').textContent=r?'Venda de '+start(r).toLocaleDateString('pt-BR')+' às '+r.start:'Selecione os produtos. Ao finalizar, o valor entra no faturamento de hoje e as unidades saem do estoque.'
 $('obs').value=r?.obs||''
 startCart(r);update();$('editor').showModal();$('editor').scrollTop=0
 return
 }
 if(r)for(const k of fields)$(k).value=['price','extra'].includes(k)?(r[k]||r.end?number(r[k]):''):r[k]
 else{$('date').value=$('day').value;$('start').value=time(new Date())}
 if(!r)$('tv').value=tv||cfg.tvs.findIndex((_,i)=>!data.some(x=>!x.end&&x.tv===i+1))+1||1
 $('players').value=r?.players||1;refreshPlan();startCart(r)
 update();$('editor').showModal();$('editor').scrollTop=0
 if(finish)finishNow();else $('tv').focus()
}
function commit(remove=false){
 const fail=s=>$('error').textContent=s
 let current,db
 try{db=state();current=db.sessions}catch{return fail('Não foi possível ler as sessões.')}
 if(editing&&JSON.stringify(current.find(r=>r.id===editing))!==seen)return fail('O registro mudou em outra aba. Feche e abra novamente.')
 const next=current.filter(r=>r.id!==editing),r=read()
 if(!remove){
 if(sale){
 if(!cart.length)return fail('Selecione pelo menos um produto para finalizar a venda.')
 }else{
 if(!Number.isFinite(r.price+r.extra))return fail('Informe valores positivos em reais, como 12,50.')
 if(r.end&&!$('price').value.trim())return fail('Informe o valor do jogo ou digite 0 se for gratuito.')
 if(r.end===r.start&&!confirm('Início e fim no mesmo minuto. Encerrar como uma sessão de menos de um minuto?'))return
 if(start(r)>Date.now()||r.end&&end(r)>Date.now())return fail('Confira os horários. O fim anterior ao início conta como dia seguinte.')
 if(next.some(x=>x.tv===r.tv&&start(r)<Math.max(+end(x),+start(x)+1000)&&start(x)<Math.max(+end(r),+start(r)+1000)))return fail('Essa TV já tem uma sessão nesse horário. Confira o início e o fim.')
 }
 if(r.end&&r.price+r.extra>0){
 r.payment=$('form').elements.payment.value
 if(r.payment===divided){
 const {issue,amounts}=splitState(r.price+r.extra)
 if(issue)return fail(issue)
 r.parts=Object.fromEntries(methods.map((name,i)=>[name,amounts[i]]))
 }else if(!methods.includes(r.payment))return fail('Selecione Dinheiro, Pix, Cartão ou Dividir para concluir.')
 const due=received(r,'Dinheiro')
 if(due>0){
 const tender=cents($('tender').value)
 if(!$('tender').value.trim())return fail('Informe o dinheiro recebido ou toque em Valor exato.')
 if(!Number.isSafeInteger(tender))return fail('Confira o dinheiro recebido.')
 if(tender<due)return fail('Faltam '+cash(due-tender)+' em dinheiro.')
 r.tender=tender;r.change=tender-due
 }
 }
 next.push({...r,id:editing||crypto.randomUUID()})
 }
 const dates=[...(record?[businessDate(record)]:[]),...(remove?[]:[businessDate(r)])]
 const frozen=dates.find(d=>db.drawers?.[d]?.closedAt)
 if(frozen)return fail('Caixa fechado em '+dateLabel(frozen)+'. Reabra o caixa dessa data para alterar o movimento.')
 if(!saveCount(db,next,remove,fail))return
 if(!remove)$('day').value=businessDate(r)
 $('editor').close();filter=0;render();toast(sale?(remove?'Venda cancelada. Estoque devolvido.':'Venda salva • '+cash(r.extra)):remove?'Sessão excluída.':r.end?'Sessão encerrada • '+cash(r.price+r.extra):'Sessão salva.')
}
$('sale').onclick=()=>openSession(null,false,null,true)
$('add').onclick=()=>openSession()
$('close').onclick=()=>$('editor').close()
$('now').onclick=finishNow
$('del').onclick=()=>{if(confirm(sale?'Cancelar a venda, retirar o valor do faturamento e devolver os produtos ao estoque?':'Excluir esta sessão e devolver os produtos ao estoque?'))locked(()=>commit(true),'error')}
$('form').oninput=e=>{if(e.target.id==='tv')refreshPlan();update()}
$('form').onchange=e=>{if(e.target.id==='tv')refreshPlan();update()}
$('form').onsubmit=e=>{e.preventDefault();locked(()=>commit(),'error')}
$('filters').onclick=e=>{const i=Array.from($('filters').children).indexOf(e.target);if(i>=0){filter=i;render()}}
$('rows').onclick=e=>{const {edit,finish}=e.target.dataset;if(edit||finish)openSession(data.find(x=>x.id===(edit||finish)),!!finish)}
$('day').onchange=()=>{filter=0;render()}
$('today').onclick=()=>{$('day').value=today();$('day').onchange()}
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{const d=new Date($('day').value+'T12:00');d.setDate(d.getDate()+n);$('day').value=date(d);$('day').onchange()}
$('download').onclick=()=>{
 const day=daily();if(!day.length&&!drawers[$('day').value])return toast('Nenhum movimento para exportar neste dia.')
 const quote=v=>'"'+String(v).replace(/^(?=[=+@-])/,"'").replaceAll('"','""')+'"'
 const lines=[['Data','Tipo','TV','Console','Jogadores','Tarifa por hora','Início','Data final','Fim','Jogo (R$)','Obs.','Guloseimas','Extras (R$)','Total (R$)','Pagamento',...methods.map(m=>m+' (R$)'),'Dinheiro recebido (R$)','Troco (R$)'],...day.map(o=>{const r={...o,price:cost(o)};return [r.date,r.sale?'Venda avulsa':'Sessão',r.tv||'',r.plan?.name||'',r.sale?'':r.players||1,r.plan?number(r.plan.rate):'',r.start,r.sale?'':r.end?date(end(r)):'',r.sale?'':r.end||'Em jogo',number(r.price),r.obs,r.snacks,number(r.extra),number(r.price+r.extra),paymentName(r),...methods.map(m=>number(received(r,m))),r.tender==null?'':number(r.tender),r.change==null?'':number(r.change)]})]
 const paid=day.filter(r=>r.end&&r.price+r.extra>0)
 lines.push([],['Fechamento',$('day').value],['Pagamento','Lançamentos','Valor (R$)'],...totals(paid).map(g=>[g.name,g.count,number(g.value)]),['Total',paid.length,number(paid.reduce((sum,r)=>sum+r.price+r.extra,0))])
 exportDrawer(lines,$('day').value)
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(l=>l.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Geek-Games-'+$('day').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('day').value=today();load();window.addEventListener('storage',load)
function tick(){$('clock').textContent=time(new Date())}
tick();setInterval(tick,10000);setInterval(()=>{if(!$('editor').open)render();else if(!sale&&!$('end').value)update()},60000)
