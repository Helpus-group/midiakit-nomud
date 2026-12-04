/* Blurred Scope
   Uso: <div data-cx="blurred-scope" data-imagem="assets/img/foto.webp" data-alt="..." style="height:520px"></div>
   A foto aparece desfocada; uma lente redonda mostra a parte nítida e pode ser arrastada (mouse ou dedo).
   Teclado: setas movem a lente. Opções: data-desfoque (14 px), data-lente (140 px),
   data-aro (rgba(255,255,255,.65)), data-sombra (rgba(0,0,0,.2)). */
(function () {
  function preparar(el) {
    var o = el.dataset, n = function (k, p) { var v = parseFloat(o[k]); return isNaN(v) ? p : v; };
    var L = n("lente", 140), r = L / 2;
    el.classList.add("cx-blurred-scope");
    el.style.setProperty("--cx-bs-blur", n("desfoque", 14) + "px");
    el.style.setProperty("--cx-bs-lente", L + "px");
    if (o.aro) el.style.setProperty("--cx-bs-aro", o.aro);
    if (o.sombra) el.style.setProperty("--cx-bs-sombra", o.sombra);
    var src = o.imagem || "", alt = o.alt || "";
    el.innerHTML = '<img class="cx-bs-fundo" src="' + src + '" alt="" aria-hidden="true" draggable="false"><img class="cx-bs-nitida" src="' + src + '" alt="' + alt + '" draggable="false">' +
      '<span class="cx-bs-aro" tabindex="0" role="slider" aria-label="Lente de foco: arraste ou use as setas"></span>';
    var nit = el.querySelector(".cx-bs-nitida"), aro = el.querySelector(".cx-bs-aro"), x = null, y = null, arr = false, mexeu = false;
    function por(nx, ny) {
      var w = el.clientWidth, h = el.clientHeight;
      x = w < L ? w / 2 : Math.max(r, Math.min(w - r, nx)); y = h < L ? h / 2 : Math.max(r, Math.min(h - r, ny));
      nit.style.clipPath = "circle(" + r + "px at " + x + "px " + y + "px)";
      aro.style.transform = "translate(" + (x - r) + "px," + (y - r) + "px)";
    }
    function centro() { por(el.clientWidth / 2, el.clientHeight / 2); }
    function local(e) { var b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    el.addEventListener("pointerdown", function (e) { arr = true; mexeu = true; el.classList.add("is-arrastando"); try { el.setPointerCapture(e.pointerId); } catch (err) {} var p = local(e); por(p[0], p[1]); });
    el.addEventListener("pointermove", function (e) { if (arr) { var p = local(e); por(p[0], p[1]); } });
    function fim() { arr = false; el.classList.remove("is-arrastando"); }
    el.addEventListener("pointerup", fim); el.addEventListener("pointercancel", fim);
    aro.addEventListener("keydown", function (e) {
      var d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
      if (d) { e.preventDefault(); mexeu = true; por(x + d[0], y + d[1]); }
    });
    centro();
    // enquanto ninguém arrastou, a lente fica no centro (mesmo se o bloco nascer sem tamanho)
    new ResizeObserver(function () { mexeu ? por(x, y) : centro(); }).observe(el);
  }
  function iniciar() { document.querySelectorAll('[data-cx="blurred-scope"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
