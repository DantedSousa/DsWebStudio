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

// CONTATO VIA WHATSAPP
// Configure somente um número comercial autorizado.
const whatsappNumber = "";

const contactButton = document.querySelector("#contact-button");
const contactHint = document.querySelector("#contact-hint");

if (contactButton && contactHint) {
  if (/^[1-9]\d{7,14}$/.test(whatsappNumber)) {
    document.querySelector("#intro").textContent = "Conte um pouco sobre seu negócio e o site que você gostaria de criar.";
    const link = document.createElement("a");
    link.className = contactButton.className;
    link.id = contactButton.id;
    link.setAttribute("aria-describedby", "contact-hint");
    link.append(...contactButton.childNodes);
    contactButton.replaceWith(link);
    const message = encodeURIComponent(
      "Olá! Conheci a Ds WebStudio e gostaria de conversar sobre um site para meu negócio."
    );

    link.href = `https://wa.me/${whatsappNumber}?text=${message}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    contactHint.textContent = "Você será direcionado ao WhatsApp.";
  } else {
    contactButton.addEventListener("click", (event) => {
      event.preventDefault();

      contactHint.textContent =
        "Demonstração: o contato comercial ainda não foi configurado.";
    });
  }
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
