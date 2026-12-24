const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

// MENU MOBILE
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Fechar menu" : "Abrir menu"
    );
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu");
    });
  });
}

// ANO AUTOMÁTICO NO RODAPÉ
const yearElement = document.querySelector("#year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

function closeMenu() {
  if (mainNav.classList.contains("open")) menuToggle.click();
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && mainNav.classList.contains("open")) {
    closeMenu();
    menuToggle.focus();
  }
});
for (const type of ["click", "focusin"]) {
  document.addEventListener(type, event => {
    if (!mainNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
}
matchMedia("(max-width: 680px)").addEventListener("change", closeMenu);

;(() => {
 const form=document.getElementById('quoteForm')
 if(!form)return
 const feedback=document.getElementById('quoteFeedback'),button=form.querySelector('button')
 document.querySelectorAll('[data-project]').forEach(link=>link.addEventListener('click',()=>{
  form.elements.project.value=link.dataset.project
  form.dispatchEvent(new Event('input'))
 }))
 let token=crypto.randomUUID()
 form.addEventListener('input',()=>{token=crypto.randomUUID();feedback.textContent=''})
 form.addEventListener('submit',async e=>{
 e.preventDefault()
 if(button.disabled)return
 const data=Object.fromEntries(new FormData(form))
 if(!/^(?:55)?[0-9]{10,11}$/.test(data.phone.replace(/\D/g,''))){feedback.textContent='Confira o WhatsApp com DDD.';return}
 if(data.name.trim().length<2||data.description.trim().length<8){feedback.textContent='Confira seu nome e inclua mais detalhes do projeto.';return}
 if(data.project)data.description='Projeto · '+data.project+'\n'+data.description
 delete data.project
 button.disabled=true;form.inert=true;feedback.textContent='Enviando…'
 try{
 const res=await fetch('https://ds-studio-painel.brisa-7cd329af.workers.dev/quote',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,token}),signal:AbortSignal.timeout(17000)})
 if(res.status===429){feedback.textContent='Muitas solicitações. Tente mais tarde ou use o WhatsApp abaixo.';return}
 if(!res.ok||!(await res.json()).ok)throw Error()
 form.reset();token=crypto.randomUUID()
 feedback.textContent='Pedido recebido! Vou responder pelo WhatsApp informado.'
 }catch{feedback.textContent='Não consegui confirmar o envio. Tente novamente ou fale comigo pelo WhatsApp abaixo.'}
 finally{button.disabled=false;form.inert=false}
 })
})()
