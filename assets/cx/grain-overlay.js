/* Grain Overlay
   Uso (site inteiro): <div data-cx="grain-overlay" data-fixo="sim"></div>  ·  (numa seção): <div data-cx="grain-overlay"></div> dentro de um bloco com position relative
   Granulado de filme desenhado em canvas que "pisca" a N quadros por segundo, por cima do conteúdo (não bloqueia cliques).
   Opções: data-modo (grao | linhas | ambos), data-opacidade (.15), data-tamanho (80: 20 = fino, 200 = grosso), data-velocidade (12 qps),
   data-mistura (overlay | soft-light | multiply | screen | color-dodge | normal), data-tinta (cor do grão; vazio = branco/preto),
   data-espaco-linhas (4 px), data-opacidade-linhas (.08), data-vinheta ("sim"), data-cor-vinheta (#000), data-forca-vinheta (.6),
   data-tamanho-vinheta (60), data-hover ("sim": o grão só aparece com o cursor em cima), data-fixo ("sim": cobre a tela toda, fixo). */
(function () {
  var poucoMov = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function hex(c) { var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(c || ""); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null; }
  function preparar(el) {
    if (el.__cx) return; el.__cx = 1;
    var o = el.dataset, n = function (k, p) { var v = parseFloat(o[k]); return isNaN(v) ? p : v; };
    var modo = ["grao", "linhas", "ambos"].indexOf(o.modo) >= 0 ? o.modo : "grao";
    var op = n("opacidade", .15), bloco = Math.max(1, Math.round(n("tamanho", 80) / 20)), qps = Math.max(1, n("velocidade", 12));
    var tinta = hex(o.tinta) || [255, 255, 255];
    el.classList.add("cx-grain-overlay"); el.setAttribute("aria-hidden", "true");
    if (o.fixo === "sim") el.classList.add("is-fixo");
    if (o.hover === "sim") { el.classList.add("is-hover"); el.parentElement.classList.add("cx-go-pai"); }
    el.style.setProperty("--cx-go-op", op);
    el.style.setProperty("--cx-go-mistura", o.mistura || "overlay");
    var tela = null, ctx = null;
    if (modo !== "linhas") { tela = document.createElement("canvas"); tela.className = "cx-go-grao"; el.appendChild(tela); ctx = tela.getContext("2d"); }
    if (modo !== "grao") {
      var l = document.createElement("div"); l.className = "cx-go-linhas"; el.appendChild(l);
      var lc = hex(o.tinta) || [0, 0, 0];
      l.style.background = "repeating-linear-gradient(180deg, rgba(" + lc + "," + n("opacidadeLinhas", .08) + ") 0 1px, transparent 1px " + n("espacoLinhas", 4) + "px)";
    }
    if (o.vinheta === "sim") {
      var v = document.createElement("div"); v.className = "cx-go-vinheta"; el.appendChild(v);
      v.style.background = "radial-gradient(ellipse at center, transparent " + (100 - n("tamanhoVinheta", 60)) + "%, " + (o.corVinheta || "#000") + " 100%)";
      v.style.opacity = n("forcaVinheta", .6);
    }
    if (!tela) return;
    var img = null;
    function medir() {
      // o canvas tem 1 pixel por bloco de grão; o CSS amplia (pixelated): leve até em tela cheia
      var w = Math.max(1, Math.ceil(el.clientWidth / bloco)), h = Math.max(1, Math.ceil(el.clientHeight / bloco));
      if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; img = ctx.createImageData(w, h); }
      desenhar();
    }
    function desenhar() {
      if (!img) return;
      var d = img.data, r = tinta[0] / 255, g = tinta[1] / 255, b = tinta[2] / 255;
      for (var i = 0; i < d.length; i += 4) { var v = Math.random() * 255; d[i] = r * v; d[i + 1] = g * v; d[i + 2] = b * v; d[i + 3] = 255; }
      ctx.putImageData(img, 0, 0);
    }
    new ResizeObserver(medir).observe(el); medir();
    if (poucoMov) return;
    var ult = 0, passo = 1000 / qps, visivel = true;
    if ("IntersectionObserver" in window && o.fixo !== "sim") new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; }).observe(el);
    (function laco(t) { if (visivel && !document.hidden && t - ult >= passo) { ult = t; desenhar(); } requestAnimationFrame(laco); })(0);
  }
  function iniciar() { document.querySelectorAll('[data-cx="grain-overlay"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
