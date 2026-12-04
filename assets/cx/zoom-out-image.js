/* Zoom Out Image · cx-zoom-out-image
   Três cópias da mesma foto empilhadas: a de trás preenche (levemente desfocada);
   no hover a do meio recua para 90% e a da frente para 80%, formando molduras
   da própria foto, e um selo aparece. Em telas de toque, o efeito liga ao entrar na tela.
   Uso: <a data-cx="zoom-out-image" href="#" data-imagem="foto.webp" data-alt="..." data-selo="Abrir galeria"></a> */
(function () {
  "use strict";
  var toque = window.matchMedia("(hover: none)").matches;

  function iniciar(el) {
    if (el.__cx) return; el.__cx = 1;
    var d = el.dataset;
    el.classList.add("cx-zoom-out-image");
    if (d.raio) el.style.setProperty("--cx-zo-raio", /^\d+(\.\d+)?$/.test(d.raio) ? d.raio + "px" : d.raio);
    if (d.duracao) el.style.setProperty("--cx-zo-dur", d.duracao + "s");
    if (d.escalaMeio) el.style.setProperty("--cx-zo-meio", d.escalaMeio);
    if (d.escalaFrente) el.style.setProperty("--cx-zo-frente", d.escalaFrente);
    if (d.posicao) el.style.setProperty("--cx-zo-pos", d.posicao);
    ["tras", "meio", "frente"].forEach(function (c) {
      var i = document.createElement("img"); i.src = d.imagem; i.alt = c === "frente" ? (d.alt || "") : "";
      i.className = "cx-zo-" + c; i.decoding = "async"; i.loading = "lazy";
      if (c !== "frente") i.setAttribute("aria-hidden", "true");
      el.appendChild(i);
    });
    if (d.selo !== "nao") {
      var s = document.createElement("span"); s.className = "cx-zo-selo"; s.textContent = d.selo || "Abrir galeria"; el.appendChild(s);
    }
    var gat = d.gatilho || (toque ? "visivel" : "hover");
    if (gat === "visivel" && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { el.classList.toggle("cx-zo-on", es[0].isIntersecting); }, { threshold: .55 }).observe(el);
    } else if (gat === "sempre") el.classList.add("cx-zo-on");
  }

  function tudo() { document.querySelectorAll('[data-cx="zoom-out-image"]').forEach(iniciar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tudo); else tudo();
  window.cxZoomOutImage = iniciar;
})();
