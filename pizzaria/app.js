const items = [["Margherita", "Mussarela, tomate fresco e folhas de manjericão.", 3990], ["Calabresa", "Calabresa fatiada, mussarela e cebola.", 4290], ["Quatro queijos", "Mussarela, parmesão, provolone e gorgonzola.", 4690]];
const panel=document.querySelector('dialog'), box=document.querySelector('#content');
const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const cart=[0,0,0];
function choose(i){cart[i]++;openPanel()}
function adjust(i,v){cart[i]=Math.max(0,cart[i]+v);openPanel()}
function openPanel(){
 const total=cart.reduce((sum,q,i)=>sum+q*items[i][2],0);
 document.querySelector('#count').textContent=cart.reduce((a,b)=>a+b);
 box.innerHTML=total?cart.map((q,i)=>q?`<div class="row"><span>${items[i][0]}<br>${money(items[i][2]*q)}</span><button aria-label="Diminuir ${items[i][0]}" onclick="adjust(${i},-1)">−</button>${q}<button aria-label="Aumentar ${items[i][0]}" onclick="adjust(${i},1)">+</button></div>`:'').join('')+`<div class="row">Total <strong>${money(total)}</strong></div><button class="btn" onclick="finish()">Simular pedido para retirada</button><button class="btn" onclick="more()">Escolher mais sabores</button>`:'<p>Sua sacola está vazia.</p><button class="btn" onclick="more()">Ver cardápio</button>';
 if(!panel.open)panel.showModal()
}
function more(){panel.close();location.hash='menu';document.querySelector('#menu').scrollIntoView()}
function finish(){
 const summary=cart.map((q,i)=>q?q+' × '+items[i][0]:'').filter(Boolean).join(', ');
 const total=box.querySelector('strong').textContent;
 cart.fill(0);document.querySelector('#count').textContent='0';
 box.innerHTML=`<p>${summary}<br>Retirada · ${total}<br><br>Simulação concluída. Nenhum pedido foi enviado e não houve cobrança.</p><a class="btn" href="../index.html#contato">Quero um site assim ↗</a>`;
}
