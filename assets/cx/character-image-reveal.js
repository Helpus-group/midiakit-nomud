/* Character Image Reveal · cx-character-image-reveal
   Título em que cada letra, sob o cursor, some e dá lugar a uma foto do tamanho da letra
   (as fotos se revezam letra a letra). Só em telas com mouse; no toque fica o texto puro.
   Uso: <h2 data-cx="character-image-reveal" data-imagens="a.webp, b.webp, c.webp">Sets</h2> */
(function () {
  "use strict";
  var mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function iniciar(el) {
    if (el.__cx) return; el.__cx = 1;
    var d = el.dataset;
    var imgs = (d.imagens || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    el.classList.add("cx-character-image-reveal");
    if (d.tamanho) el.style.setProperty("--cx-cir-tam", /^\d+(\.\d+)?$/.test(d.tamanho) ? d.tamanho + "px" : d.tamanho);
    if (d.deslocX) el.style.setProperty("--cx-cir-dx", d.deslocX + "px");
    if (d.deslocY) el.style.setProperty("--cx-cir-dy", d.deslocY + "px");
    if (!mouse || !imgs.length) return;
    imgs.forEach(function (s) { var p = new Image(); p.src = s; });   // pré-carrega
    var rotulo = el.textContent.replace(/\s+/g, " ").trim();
    if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", rotulo);
    var n = 0;
    (function partir(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment(), palavra = null;
          Array.from(c.textContent).forEach(function (ch) {
            if (/\s/.test(ch)) { palavra = null; frag.appendChild(document.createTextNode(ch)); return; }
            if (!palavra) { palavra = document.createElement("span"); palavra.className = "cx-cir-palavra"; frag.appendChild(palavra); }
            var s = document.createElement("span"); s.className = "cx-cir-letra"; s.setAttribute("aria-hidden", "true");
            var t = document.createElement("span"); t.className = "cx-cir-car"; t.textContent = ch; s.appendChild(t);
            s.__img = imgs[n++ % imgs.length]; palavra.appendChild(s);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== "BR") partir(c);
      });
    })(el);
    el.addEventListener("pointerover", function (e) {
      var s = e.target.closest && e.target.closest(".cx-cir-letra"); if (!s || !el.contains(s)) return;
      if (!s.__el) { var i = document.createElement("img"); i.src = s.__img; i.alt = ""; i.className = "cx-cir-img"; s.appendChild(i); s.__el = i; void i.offsetWidth; }
      s.classList.add("cx-cir-on");
    });
    el.addEventListener("pointerout", function (e) {
      var s = e.target.closest && e.target.closest(".cx-cir-letra"); if (!s) return;
      if (e.relatedTarget && s.contains(e.relatedTarget)) return;
      s.classList.remove("cx-cir-on");
    });
  }

  function tudo() { document.querySelectorAll('[data-cx="character-image-reveal"]').forEach(iniciar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tudo); else tudo();
  window.cxCharacterImageReveal = iniciar;
})();
