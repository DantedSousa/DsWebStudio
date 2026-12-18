const $=id=>document.getElementById(id),key='geek-games-demo-v1',pad=n=>String(n).padStart(2,'0')
const date=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>date(new Date()),time=d=>pad(d.getHours())+':'+pad(d.getMinutes())
const cash=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const cents=v=>!v.trim()?0:/^\d{1,7}([,.]\d{1,2})?$/.test(v.trim())?Math.round(Number(v.trim().replace(',','.'))*100):NaN
const number=c=>(c/100).toFixed(2).replace('.',',')
const start=r=>new Date(r.date+'T'+r.start),end=r=>{if(!r.end)return Infinity;const d=new Date(r.date+'T'+r.end);if(r.end<r.start)d.setDate(d.getDate()+1);return d}
const duration=r=>{const m=Math.floor(((r.end?end(r):Date.now())-start(r))/60000);return m>=0?Math.floor(m/60)+'h '+pad(m%60)+'min':''}
let data=[],filter=0,editing=null,seen='',timer
const fields=['tv','date','start','end','price','snacks','extra','obs']
const titles=['TV','Hora inicial','Hora final','Valor do jogo','Obs.','Guloseimas','Total','Ações']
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
function load(){cfg=settings();try{data=JSON.parse(localStorage.getItem(key)||'[]')}catch{toast('Armazenamento indisponível. Verifique o navegador.')}render()}
function store(next){try{localStorage.setItem(key,JSON.stringify(next));data=next;return true}catch{$('error').textContent='O navegador bloqueou o salvamento.';return false}}
function daily(){return data.filter(r=>r.date===$('day').value).sort((a,b)=>Number(!!a.end)-Number(!!b.end)||start(b)-start(a))}
function render(){
 mapTVs()
 const d=$('day').value||today();$('day').value=d
 const day=daily(),live=data.filter(r=>!r.end),closed=day.filter(r=>r.end),list=day.filter(r=>filter===0||(filter===1?!r.end:!!r.end))
 $('dayTitle').textContent=d===today()?'Hoje':new Date(d+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'short'})
 $('active').textContent=day.length-closed.length
 $('done').textContent=closed.length
 $('snackSum').textContent=cash(closed.reduce((s,r)=>s+r.extra,0))
 $('amount').textContent=cash(closed.reduce((s,r)=>s+r.price+r.extra,0))
 $('active').textContent=live.length;const other=live.filter(r=>r.date!==d)
 $('elsewhere').hidden=!other.length
 if(other.length){$('elsewhere').textContent='TV '+other[0].tv+' em jogo desde '+start(other[0]).toLocaleDateString('pt-BR')+' • Ver sessão ↗';$('elsewhere').onclick=()=>openSession(other[0])}
 Array.from($('filters').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===filter)))
 $('rows').innerHTML=list.map(o=>{const r={...o,price:cost(o)};return '<tr>'+[
 'TV '+pad(r.tv)+'<small>'+esc(r.plan?.name||'')+(r.players===2?' · Dupla':'')+'</small>',r.start+'<small>'+duration(r)+'</small>',r.end?r.end+(r.end<r.start?' <small>+1 dia</small>':''):'<span class="on">● Em jogo</span>',cash(r.price),esc(r.obs||'—'),esc(r.snacks||'—')+(r.extra?'<small>'+cash(r.extra)+'</small>':''),'<strong>'+cash(r.price+r.extra)+'</strong>',
 '<button data-edit="'+r.id+'">Editar</button>'+(!r.end?'<button class="finish" data-finish="'+r.id+'">Encerrar</button>':'')
 ].map((v,i)=>'<td data-title="'+titles[i]+'">'+v+'</td>').join('')+'</tr>'}).join('')
 $('empty').innerHTML=list.length?'':day.length?'<strong>Nenhuma sessão neste filtro.</strong>':'<strong>Nenhuma sessão neste dia</strong><p>Informe a TV e o horário para começar.</p><button id="first">＋ Registrar sessão</button>'
 if($('first'))$('first').onclick=()=>openSession()
}
function read(){
 let r=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]))
 r.players=Number($('players').value);r.plan=snapshot;r.method=$('method').value
 r.tv=Number(r.tv);r.price=cents(r.price);r.extra=cents(r.extra)
 r.price=cost(r)
 return r
}
function update(){
 const r=read();recalc(r)
 $('sum').textContent=Number.isFinite(r.price+r.extra)?cash(r.price+r.extra):'—'
 $('duration').textContent=r.start&&r.date?(r.end?'Duração '+duration(r)+(r.end<r.start?' • dia seguinte':''):'Em jogo • '+duration(r)):''
 $('save').textContent=r.end?'Salvar e encerrar':'Salvar sessão'
 $('error').textContent=''
}
function finishNow(){
 const r=read(),n=new Date()
 $('end').value=time(n);update()
 if(!r.start||date(end({...r,end:time(n)}))!==today()||start(r)>n){$('end').value='';update();$('error').textContent='Informe a hora final manualmente. Cada sessão deve durar menos de 24 horas.'}
 if(!$('price').readOnly)$('price').focus()
}
function openSession(r=null,finish=false,tv){
 record=r;fillTVs()
 editing=r?.id||null;seen=JSON.stringify(r)
 $('form').reset();$('heading').textContent=finish?'Encerrar sessão':r?'Editar sessão':'Nova sessão'
 $('del').hidden=!r
 if(r)for(const k of fields)$(k).value=['price','extra'].includes(k)?(r[k]||r.end?number(r[k]):''):r[k]
 else{$('date').value=$('day').value;$('start').value=time(new Date())}
 if(!r)$('tv').value=tv||cfg.tvs.findIndex((_,i)=>!data.some(x=>!x.end&&x.tv===i+1))+1||1
 $('players').value=r?.players||1;refreshPlan()
 update();$('editor').showModal();$('editor').scrollTop=0
 if(finish)finishNow();else $('tv').focus()
}
function commit(remove=false){
 const fail=s=>$('error').textContent=s
 let current
 try{current=JSON.parse(localStorage.getItem(key)||'[]')}catch{return fail('Não foi possível ler as sessões.')}
 if(editing&&JSON.stringify(current.find(r=>r.id===editing))!==seen)return fail('A sessão mudou em outra aba. Feche e abra novamente.')
 const next=current.filter(r=>r.id!==editing),r=read()
 if(!remove){
 if(!Number.isFinite(r.price+r.extra))return fail('Informe valores positivos em reais, como 12,50.')
 if(r.end&&!$('price').value.trim())return fail('Informe o valor do jogo ou digite 0 se for gratuito.')
 if(r.end===r.start&&!confirm('Início e fim no mesmo minuto. Encerrar como uma sessão de menos de um minuto?'))return
 if(start(r)>Date.now()||r.end&&end(r)>Date.now())return fail('Confira os horários. O fim anterior ao início conta como dia seguinte.')
 if(next.some(x=>x.tv===r.tv&&start(r)<Math.max(+end(x),+start(x)+1000)&&start(x)<Math.max(+end(r),+start(r)+1000)))return fail('Essa TV já tem uma sessão nesse horário. Confira o início e o fim.')
 next.push({...r,id:editing||crypto.randomUUID()})
 }
 if(!store(next))return
 if(!remove)$('day').value=r.date
 $('editor').close();filter=0;render();toast(remove?'Sessão excluída.':r.end?'Sessão encerrada • '+cash(r.price+r.extra):'Sessão salva.')
}
$('add').onclick=()=>openSession()
$('close').onclick=()=>$('editor').close()
$('now').onclick=finishNow
$('del').onclick=()=>{if(confirm('Excluir esta sessão do registro?'))commit(true)}
$('form').oninput=e=>{if(e.target.id==='tv')refreshPlan();update()}
$('form').onchange=e=>{if(e.target.id==='tv')refreshPlan();update()}
$('form').onsubmit=e=>{e.preventDefault();commit()}
$('filters').onclick=e=>{const i=Array.from($('filters').children).indexOf(e.target);if(i>=0){filter=i;render()}}
$('rows').onclick=e=>{const {edit,finish}=e.target.dataset;if(edit||finish)openSession(data.find(x=>x.id===(edit||finish)),!!finish)}
$('day').onchange=()=>{filter=0;render()}
$('today').onclick=()=>{$('day').value=today();$('day').onchange()}
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{const d=new Date($('day').value+'T12:00');d.setDate(d.getDate()+n);$('day').value=date(d);$('day').onchange()}
$('download').onclick=()=>{
 const day=daily();if(!day.length)return toast('Nenhuma sessão para exportar neste dia.')
 const quote=v=>'"'+String(v).replace(/^(?=[=+@-])/,"'").replaceAll('"','""')+'"'
 const lines=[['Data','TV','Console','Jogadores','Tarifa por hora','Início','Data final','Fim','Jogo (R$)','Obs.','Guloseimas','Extras (R$)','Total (R$)'],...day.map(o=>{const r={...o,price:cost(o)};return [r.date,r.tv,r.plan?.name||'',r.players||1,r.plan?number(r.plan.rate):'',r.start,r.end?date(end(r)):'',r.end||'Em jogo',number(r.price),r.obs,r.snacks,number(r.extra),number(r.price+r.extra)]})]
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(l=>l.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Geek-Games-'+$('day').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('day').value=today();load();window.addEventListener('storage',load)
function tick(){$('clock').textContent=time(new Date())}
tick();setInterval(tick,10000);setInterval(()=>{if(!$('editor').open)render();else if(!$('end').value)update()},60000)
