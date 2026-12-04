/* Collage Spread · cx-collage-spread
   Colagem editorial de 5 fotos. Quando entra na tela, as fotos descem e se afastam
   para as bordas conforme a rolagem (a do centro só desce, as internas andam metade,
   as externas o total). Um bloco de texto sobe mais rápido que a página e passa
   ENTRE as fotos (umas por cima, outras por baixo).
   Uso:
   <div data-cx="collage-spread">
     <img src="1.webp" alt="..."> × 5   (ordem: centro, sup. esq., sup. dir., inf. esq., inf. dir.)
     <div data-texto>…título, texto, botão…</div>
   </div> */
(function () {
  "use strict";
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // posição (% da colagem), largura (% da largura), proporção L/A, direção lateral, camada
  var DESK = [
    { l: 37, t: 12, w: 26, r: 2 / 3, dir: 0, z: 1 },
    { l: 17, t: 30, w: 26, r: 1.5, dir: -.5, z: 3 },
    { l: 59, t: 17, w: 13, r: .72, dir: .5, z: 3 },
    { l: 17, t: 62, w: 24, r: 1.25, dir: -1, z: 1 },
    { l: 57, t: 60, w: 26, r: 1, dir: 1, z: 3 }
  ];
  var CEL = [
    { l: 24, t: 10, w: 52, r: 2 / 3, dir: 0, z: 1 },
    { l: 4, t: 24, w: 38, r: 1.2, dir: -.5, z: 3 },
    { l: 66, t: 6, w: 28, r: .72, dir: .5, z: 3 },
    { l: 6, t: 70, w: 36, r: 1.1, dir: -1, z: 1 },
    { l: 54, t: 74, w: 38, r: 1, dir: 1, z: 3 }
  ];

  function iniciar(el) {
    if (el.__cx) return; el.__cx = 1;
    var d = el.dataset, num = function (k, p) { var v = parseFloat(d[k]); return isNaN(v) ? p : v; };
    var velTexto = num("velocidadeTexto", .45), descer = num("descer", 22), abrir = num("abrir", 17), abrirCel = num("abrirCelular", 30),
        prop = num("proporcao", 1.1), propCel = num("proporcaoCelular", .78);
    el.classList.add("cx-collage-spread");
    var palco = document.createElement("div"); palco.className = "cx-cs-palco";
    var imgs = Array.prototype.slice.call(el.querySelectorAll(":scope > img, :scope > figure, :scope > video")).slice(0, 5);
    var itens = imgs.map(function (m, i) {
      var box = document.createElement("div"); box.className = "cx-cs-item";
      m.parentNode.removeChild(m); box.appendChild(m);
      var leg = m.getAttribute && m.getAttribute("data-legenda");
      if (leg) { var c = document.createElement("span"); c.className = "cx-cs-legenda"; c.textContent = leg; box.appendChild(c); box.tabIndex = 0; }
      palco.appendChild(box); return box;
    });
    var texto = el.querySelector(":scope > [data-texto]");
    el.insertBefore(palco, el.firstChild);
    if (texto) { texto.classList.add("cx-cs-texto"); palco.appendChild(texto); }

    var cel = null, alvoP = 0, p = 0, alvoT = 0, ty = 0, raf = 0;
    function layout() {
      var w = el.clientWidth, c = w < 600;
      cel = c; var S = c ? CEL : DESK;
      palco.style.height = (w / (c ? propCel : prop)) + "px";
      itens.forEach(function (b, i) {
        var s = S[i]; if (!s) return;
        b.style.left = s.l + "%"; b.style.top = s.t + "%"; b.style.width = s.w + "%";
        b.style.aspectRatio = String(s.r); b.style.zIndex = s.z; b.__dir = s.dir;
      });
      if (texto) el.style.paddingBottom = Math.round(texto.offsetHeight * .55) + "px";
      medir();
    }
    function medir() {
      var r = el.getBoundingClientRect(), vh = window.innerHeight, H = palco.offsetHeight;
      alvoP = Math.min(1, Math.max(0, (vh - r.top) / (H + vh * .1)));
      alvoT = -Math.min(H * .82, Math.max(0, vh - r.top) * velTexto);
      if (!raf) raf = requestAnimationFrame(quadro);
    }
    function quadro() {
      raf = 0; var k = cel ? .14 : .22;
      p += (alvoP - p) * k; ty += (alvoT - ty) * k;
      if (Math.abs(alvoP - p) < .0005) p = alvoP; if (Math.abs(alvoT - ty) < .2) ty = alvoT;
      var w = el.clientWidth, H = palco.offsetHeight, ab = (cel ? abrirCel : abrir) / 100 * w, dy = descer / 100 * H;
      itens.forEach(function (b) {
        var x = b.__dir * ab * p, y = (b.__dir === 0 ? 1 : Math.abs(b.__dir) === .5 ? .6 : .35) * dy * p;
        b.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      });
      if (texto) texto.style.transform = "translate3d(0," + ty.toFixed(1) + "px,0)";
      if (p !== alvoP || ty !== alvoT) raf = requestAnimationFrame(quadro);
    }
    layout();
    if (!reduz) window.addEventListener("scroll", medir, { passive: true });
    var tr; window.addEventListener("resize", function () { clearTimeout(tr); tr = setTimeout(layout, 120); });
  }

  function tudo() { document.querySelectorAll('[data-cx="collage-spread"]').forEach(iniciar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tudo); else tudo();
  window.cxCollageSpread = iniciar;
})();
