const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
});

mainNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

document.querySelector("#year").textContent = new Date().getFullYear();

// Antes de publicar para clientes, coloque um número de contato autorizado.
// Formato: código do país + DDD + número, somente dígitos (ex.: 5511999999999).
const whatsappNumber = "";
const contactButton = document.querySelector("#contact-button");
const contactHint = document.querySelector("#contact-hint");

if (whatsappNumber) {
  const message = encodeURIComponent(
    "Olá! Conheci a Ds WebStudio e gostaria de conversar sobre um site para meu negócio."
  );
  contactButton.href = `https://wa.me/${whatsappNumber}?text=${message}`;
  contactButton.target = "_blank";
  contactButton.rel = "noopener noreferrer";
  contactHint.textContent = "Você será direcionado ao WhatsApp.";
} else {
  contactButton.addEventListener("click", (event) => {
    event.preventDefault();
    contactHint.textContent = "Demonstração: configure seu número de WhatsApp no arquivo script.js para ativar este botão.";
  });
}
