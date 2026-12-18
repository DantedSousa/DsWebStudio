const items = [["Corte masculino", "45 min · Tesoura, máquina e acabamento na navalha.", 4500], ["Barba", "30 min · Desenho, aparo e toalha quente.", 3000], ["Corte + barba", "70 min · Corte completo e barba alinhada.", 6500]];
const panel=document.querySelector('dialog'), box=document.querySelector('#content');
function choose(i){openPanel(i)}
function openPanel(index=0){
 const dates=[];
 for(let i=1;dates.length<6;i++){
  const day=new Date();day.setDate(day.getDate()+i);
  if(day.getDay())dates.push(day.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'}));
 }
 box.innerHTML=`<form><label>Serviço<select name="service">${items.map(([name,desc,price],i)=>'<option '+(index===i?'selected':'')+'>'+name+' · R$ '+price/100+' · '+desc.split(' · ')[0]+'</option>').join('')}</select></label>
 <label>Dia<select name="day">${dates.map(v=>'<option>'+v+'</option>').join('')}</select></label>
 <label>Horário<select name="time"><option>09:00</option><option>10:30</option><option>14:00</option><option>15:30</option><option>17:00</option></select></label>
 <button class="btn">Simular agendamento ↗</button></form>`;
 box.querySelector('form').onsubmit=e=>{
  e.preventDefault();const f=new FormData(e.target);
  box.innerHTML=`<p>${f.get('service')}<br>${f.get('day')} às ${f.get('time')}<br><br>Simulação concluída. Nenhum horário foi reservado.</p><button class="btn" onclick="openPanel()">Simular outro horário</button><a class="btn" href="../index.html#contato">Quero um site assim ↗</a>`;
 };
 panel.showModal()
}
