/* Old Projector · cx-old-projector
   Fotos projetadas na parede como por um projetor antigo: perspectiva (keystone),
   grão que pisca, cintilação de brilho, riscos de película, vinheta, bordas esfumadas,
   opção monocromática e rasgo de sinal (glitch). Uma foto ou uma galeria.
   Uso:
   <div data-cx="old-projector" data-colunas="3">
     <figure><img src="a.webp" alt="..."><figcaption>Legenda</figcaption></figure>
     ...
   </div> */
(function () {
  "use strict";
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  function iniciar(el) {
    if (el.__cx) return; el.__cx = 1;
    var d = el.dataset, num = function (k, p) { var v = parseFloat(d[k]); return isNaN(v) ? p : v; };
    var t = Math.min(1, Math.max(0, num("idade", 25) / 100)),     // 0 = bem antigo, 100 = moderno
        mono = d.mono === "sim", borda = Math.min(48, Math.max(0, num("borda", 20)) / 100 * 48),
        glitch = d.glitch !== "nao", intens = num("intensidade", 25),
        incX = num("inclinarX", 0), incY = num("inclinarY", 0), prof = num("profundidade", 900);
    var grao = lerp(.5, .09, t), vinheta = lerp(.55, .1, t), riscos = lerp(.4, .03, t), pisca = lerp(.12, .015, t),
        cada = Math.max(1, Math.round(lerp(2, 6, t))), desf = lerp(1.6, .55, t), textura = lerp(.16, .06, t);
    var filtro = "grayscale(" + (mono ? 1 : 0) + ") sepia(" + (mono ? 0 : lerp(.32, 0, t)).toFixed(3) + ") contrast(" + lerp(.82, 1.05, t).toFixed(3) +
      ") saturate(" + (mono ? 0 : lerp(.55, 1.05, t)).toFixed(3) + ") blur(" + desf.toFixed(2) + "px)";

    el.classList.add("cx-old-projector");
    el.style.setProperty("--cx-op-colunas", Math.max(1, num("colunas", 3) | 0));
    el.style.setProperty("--cx-op-transform", "perspective(" + prof + "px) rotateX(" + incX + "deg) rotateY(" + incY + "deg)");
    if (borda > .01) {
      var m = "linear-gradient(to right, transparent 0%, #000 " + borda + "%, #000 " + (100 - borda) + "%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 " + borda + "%, #000 " + (100 - borda) + "%, transparent 100%)";
      el.style.setProperty("--cx-op-mascara", m);
    }
    var palco = document.createElement("div"); palco.className = "cx-op-palco";
    var figs = Array.prototype.slice.call(el.querySelectorAll(":scope > figure, :scope > img"));
    var telas = figs.map(function (f) {
      var fig = f.tagName === "FIGURE" ? f : (function () { var x = document.createElement("figure"); f.parentNode.insertBefore(x, f); x.appendChild(f); return x; })();
      var img = fig.querySelector("img, video"), cap = fig.querySelector("figcaption");
      fig.classList.add("cx-op-item");
      var quadro = document.createElement("div"); quadro.className = "cx-op-quadro";
      var clip = document.createElement("div"); clip.className = "cx-op-clip";
      var midia = document.createElement("div"); midia.className = "cx-op-midia"; midia.style.filter = filtro;
      fig.insertBefore(quadro, fig.firstChild); quadro.appendChild(clip); clip.appendChild(midia); midia.appendChild(img);
      var cg = document.createElement("canvas"); cg.className = "cx-op-grao"; cg.style.opacity = grao; cg.setAttribute("aria-hidden", "true");
      var tx = document.createElement("div"); tx.className = "cx-op-textura"; tx.style.opacity = textura;
      var vn = document.createElement("div"); vn.className = "cx-op-vinheta"; vn.style.opacity = vinheta;
      var rs = document.createElement("div"); rs.className = "cx-op-riscos";
      var linhas = [0, 1, 2, 3].map(function () { var l = document.createElement("i"); rs.appendChild(l); return l; });
      var rasgo = document.createElement("div"); rasgo.className = "cx-op-rasgo";
      [cg, tx, vn, rs, rasgo].forEach(function (x) { x.setAttribute("aria-hidden", "true"); clip.appendChild(x); });
      if (cap) fig.appendChild(cap);
      function proporcao() {
        var w = img.naturalWidth || img.videoWidth, h = img.naturalHeight || img.videoHeight;
        if (w && h && !d.proporcao) quadro.style.aspectRatio = w + " / " + h;
      }
      if (d.proporcao) quadro.style.aspectRatio = d.proporcao;
      if (img.complete || img.readyState > 0) proporcao(); img.addEventListener("load", proporcao); img.addEventListener("loadedmetadata", proporcao);
      return { fig: fig, quadro: quadro, midia: midia, cg: cg, linhas: linhas, rasgo: rasgo, g: { ativo: false, ate: 0 }, ox: Math.random() * 1000 };
    });
    telas.forEach(function (s) { palco.appendChild(s.fig); });
    el.appendChild(palco);

    function grain(c) {
      var r = c.getBoundingClientRect(), w = Math.max(2, Math.round(r.width * .35)), h = Math.max(2, Math.round(r.height * .35));
      if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
      var x = c.getContext("2d"), im = x.createImageData(w, h), b = im.data;
      for (var i = 0; i < b.length; i += 4) { var v = Math.random() * 255; b[i] = b[i + 1] = b[i + 2] = v; b[i + 3] = 255; }
      x.putImageData(im, 0, 0);
    }
    telas.forEach(function (s) { grain(s.cg); });
    if (reduz) return;

    var visivel = true, raf = 0, q = 0, chance = 15e-5 + intens / 100 * .045, opRasgo = .08 + intens / 100 * .37;
    function laco(agora) {
      raf = 0; if (!visivel) return; q++;
      telas.forEach(function (s, i) {
        s.quadro.style.filter = "brightness(" + (1 + (Math.random() - .5) * 2 * pisca).toFixed(3) + ")";
        if ((q + i) % cada === 0) grain(s.cg);
        if ((q + i * 2) % 6 === 0) {
          var a = Math.random() < riscos ? (Math.random() * 4) | 0 : -1;
          s.linhas.forEach(function (l, k) { if (k === a) { l.style.opacity = (.15 + Math.random() * .4).toFixed(2); l.style.left = Math.random() * 100 + "%"; } else l.style.opacity = 0; });
        }
        if (glitch) {
          var g = s.g;
          if (!g.ativo && Math.random() < chance) {
            g.ativo = true; g.ate = agora + 15 + Math.random() * 35 + intens / 100 * 180;
            var mag = .2 + intens / 100 * 22; g.dx = (Math.random() - .5) * 2 * mag;
            s.rasgo.style.top = Math.random() * 90 + "%"; s.rasgo.style.height = (.4 + intens / 100 * 9) + "%";
          } else if (g.ativo && agora > g.ate) g.ativo = false;
          s.midia.style.transform = g.ativo ? "translateX(" + g.dx.toFixed(2) + "px)" : "";
          s.rasgo.style.opacity = g.ativo ? opRasgo : 0;
        }
      });
      raf = requestAnimationFrame(laco);
    }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
      visivel = es[0].isIntersecting; if (visivel && !raf) raf = requestAnimationFrame(laco);
    }, { threshold: .1 }).observe(el);
    else raf = requestAnimationFrame(laco);
  }

  function tudo() { document.querySelectorAll('[data-cx="old-projector"]').forEach(iniciar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tudo); else tudo();
  window.cxOldProjector = iniciar;
})();
