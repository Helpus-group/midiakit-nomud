/* Glitch Slices · cx-glitch-slices
   A foto se parte em fatias horizontais que pulam de lado (corte de sinal).
   Uso: <div data-cx="glitch-slices"><img src="..." alt="..."></div> */
(function () {
  "use strict";
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function iniciar(el) {
    if (el.__cx) return; el.__cx = 1;
    var img = el.querySelector("img"); if (!img) return;
    var d = el.dataset, num = function (k, p) { var v = parseFloat(d[k]); return isNaN(v) ? p : v; };
    var gatilho = d.gatilho || "hover",           // hover | sempre | ambos (sempre fraco, forte no hover)
        freq = num("frequencia", 70),             // ms entre atualizações
        modo = d.modo || "par",                   // par (faixas iguais) | aleatorio (tiras soltas)
        n = Math.max(1, num("fatias", 8) | 0),
        alt = num("alturaFatia", 5),              // % da altura (modo aleatorio)
        forca = num("forca", 3),                  // % da largura
        chance = num("chance", .5),
        segurar = Math.max(1, num("segurar", 3) | 0),
        suave = num("suavidade", .06),
        repouso = num("repouso", .35);            // no modo "ambos": fração da força/chance fora do hover

    el.classList.add("cx-glitch-slices");
    var camada = document.createElement("div"); camada.className = "cx-gs-camada"; camada.setAttribute("aria-hidden", "true");
    var base = img.cloneNode(); base.removeAttribute("id"); base.alt = ""; base.className = "cx-gs-base";
    camada.appendChild(base);
    var fatias = [];
    for (var i = 0; i < n; i++) {
      var s = img.cloneNode(); s.removeAttribute("id"); s.alt = ""; s.className = "cx-gs-fatia";
      s.style.transition = "transform " + suave + "s linear";
      if (modo === "par") {
        var h = 100 / n; s.style.clipPath = "inset(" + (h * i) + "% 0 " + (100 - h * i - h) + "% 0)";
      } else s.style.opacity = "0";
      camada.appendChild(s); fatias.push({ el: s, tx: 0, quadro: -99, topo: 0 });
    }
    el.appendChild(camada);

    var ativo = false, forte = false, raf = 0, ultimo = 0, tique = 0, visivel = true;
    function passo() {
      tique++;
      var f = forte ? 1 : repouso, ch = chance * (forte ? 1 : repouso);
      fatias.forEach(function (st) {
        if (tique - st.quadro < segurar && st.tx !== 0) return;
        if (Math.random() < ch) {
          st.tx = (Math.random() - .5) * forca * 2 * f; st.quadro = tique;
          if (modo !== "par") {
            st.topo = Math.random() * (100 - alt);
            st.el.style.clipPath = "inset(" + st.topo + "% 0 " + (100 - st.topo - alt) + "% 0)";
            st.el.style.opacity = "1";
          }
          st.el.style.transform = "translateX(" + st.tx.toFixed(2) + "%)";
        } else {
          st.tx = 0; st.el.style.transform = "translateX(0)";
          if (modo !== "par") st.el.style.opacity = "0";
        }
      });
    }
    function laco(t) {
      if (!ativo) return;
      if (visivel && t - ultimo >= freq) { ultimo = t; passo(); }
      raf = requestAnimationFrame(laco);
    }
    function ligar() { if (ativo) return; ativo = true; el.classList.add("cx-gs-on"); raf = requestAnimationFrame(laco); }
    function desligar() {
      ativo = false; cancelAnimationFrame(raf); el.classList.remove("cx-gs-on");
      fatias.forEach(function (st) { st.tx = 0; st.el.style.transform = "translateX(0)"; if (modo !== "par") st.el.style.opacity = "0"; });
    }
    if (reduz) return;
    if (gatilho === "sempre" || gatilho === "ambos") { forte = gatilho === "sempre"; ligar(); }
    if (gatilho === "hover" || gatilho === "ambos") {
      el.addEventListener("pointerenter", function () { forte = true; ligar(); });
      el.addEventListener("pointerleave", function () { forte = false; if (gatilho === "hover") desligar(); });
    }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; }).observe(el);
  }

  function tudo() { document.querySelectorAll('[data-cx="glitch-slices"]').forEach(iniciar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tudo); else tudo();
  window.cxGlitchSlices = iniciar;
})();
