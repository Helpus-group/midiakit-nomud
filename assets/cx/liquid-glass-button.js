/* Liquid Glass Button · uso: <a data-cx="liquid-glass-button" href="#">Texto</a> */
(function () {
  var IC = {"chevron": "M9 6l6 6-6 6", "seta": "M5 12h14M13 6l6 6-6 6", "diagonal": "M7 17L17 7M8 7h9v9", "mais": "M12 5v14M5 12h14"};
  function svg(n, c) { return '<svg class="' + (c || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (IC[n] || IC[Object.keys(IC)[0]]) + '"/></svg>'; }
  var poucoMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function preparar(el) {
    var o = el.dataset;
    el.classList.add("cx-liquid-glass-button", "is-" + (o.material || "clear"));
    if (o.superficie === "escuro") el.classList.add("is-escuro");
    if (o.tinta) el.style.setProperty("--cx-lg-tinta", o.tinta);
    if (o.desfoque) el.style.setProperty("--cx-lg-blur", parseFloat(o.desfoque) + "px");
    if (o.iconeLado === "esquerda") el.classList.add("is-icone-esq");
    var ic = o.icone || "chevron";
    el.innerHTML = '<span class="cx-lg-luz" aria-hidden="true"></span><span class="cx-lg-rotulo">' + el.innerHTML + "</span>" + (ic === "nenhum" ? "" : svg(ic, "cx-lg-icone"));
    if (poucoMov || o.interacao === "nao") return;
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    });
    el.addEventListener("pointerleave", function () { el.style.removeProperty("--mx"); el.style.removeProperty("--my"); });
  }
  function iniciar() { document.querySelectorAll('[data-cx="liquid-glass-button"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
