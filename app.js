/* NOMUD · mídia kit · comportamento da página (v2) */
(function () {
  "use strict";
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mouseFino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var body = document.body;

  /* ---------- títulos com foto na letra (desktop) ---------- */
  if (mouseFino) {
    var fotosLetra = [1, 2, 3, 4, 5, 6, 7].map(function (n) { return "assets/fotos/letra-" + n + ".webp"; });
    $$("[data-revela]").forEach(function (el, i) {
      var lista = fotosLetra.slice(i % 7).concat(fotosLetra.slice(0, i % 7));
      el.setAttribute("data-cx", "character-image-reveal");
      el.setAttribute("data-imagens", lista.join(", "));
    });
  }

  /* ---------- abertura: a logo entra em fatias, treme e voa para a hero ---------- */
  var loader = $("#loader"), caixa = $("#loader-logo"), base = $(".ll-base", caixa),
      num = $("#loader-num"), barra = $("#loader-barra"), heroLogo = $("#hero-logo");
  body.classList.add("logo-oculta");

  function terminar() {
    body.classList.remove("carregando", "logo-oculta");
    loader.classList.add("fim");
    ajustarTudo();
  }

  function abertura() {
    if (reduz) { terminar(); return; }
    var N = 9, fatias = [];
    for (var i = 0; i < N; i++) {
      var f = base.cloneNode(); f.className = "ll-fatia";
      var h = 100 / N; f.style.clipPath = "inset(" + (h * i) + "% 0 " + (100 - h * i - h) + "% 0)";
      caixa.appendChild(f); fatias.push(f);
    }
    var T = 2300, t0 = performance.now();
    // contador
    (function conta(t) {
      var p = Math.min(1, (t - t0) / T);
      num.textContent = String(Math.round(p * 100)).padStart(3, "0");
      barra.style.transform = "scaleX(" + p + ")";
      if (p < 1) requestAnimationFrame(conta);
    })(t0);
    // fatias entram de lados alternados, com degraus
    fatias.forEach(function (f, i) {
      var lado = i % 2 ? 1 : -1, d = 40 + Math.random() * 60;
      f.animate([
        { transform: "translateX(" + (lado * d) + "%)", opacity: 0 },
        { transform: "translateX(" + (lado * d * .35) + "%)", opacity: 1, offset: .45 },
        { transform: "translateX(" + (-lado * 6) + "%)", opacity: 1, offset: .7 },
        { transform: "translateX(" + (lado * 2) + "%)", opacity: 1, offset: .85 },
        { transform: "translateX(0)", opacity: 1 }
      ], { duration: 900, delay: 120 + Math.random() * 520, easing: "steps(9, end)", fill: "forwards" });
    });
    // tremidas de sinal depois de montada
    setTimeout(function () {
      var fim = performance.now() + 650;
      (function treme() {
        fatias.forEach(function (f) {
          f.style.translate = Math.random() < .35 ? ((Math.random() - .5) * 7).toFixed(1) + "% 0" : "0 0";
        });
        if (performance.now() < fim) setTimeout(treme, 60);
        else fatias.forEach(function (f) { f.style.translate = "0 0"; });
      })();
    }, 1450);
    // voo até a hero
    setTimeout(function () {
      base.style.opacity = 1; fatias.forEach(function (f) { f.remove(); });
      body.classList.remove("carregando");
      if (window.scrollY > 40 || !heroLogo) {
        loader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: "forwards" }).onfinish = terminar;
        return;
      }
      var a = caixa.getBoundingClientRect(), b = heroLogo.getBoundingClientRect();
      var s = b.width / a.width, dx = b.left - a.left, dy = b.top - a.top;
      loader.classList.add("voando");
      caixa.animate([
        { transform: "translate(0,0) scale(1)" },
        { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }
      ], { duration: 1000, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" }).onfinish = terminar;
    }, T + 150);
  }
  if (base.complete) abertura(); else { base.addEventListener("load", abertura); base.addEventListener("error", terminar); }
  setTimeout(function () { if (!loader.classList.contains("fim")) terminar(); }, 7000);

  /* ---------- títulos que ocupam a largura toda ---------- */
  var fits = $$("[data-fit]");
  fits.forEach(function (el) {
    var s = document.createElement("span"); s.className = "fit-in"; s.style.display = "inline-block";
    while (el.firstChild) s.appendChild(el.firstChild);
    el.appendChild(s);
  });
  function ajustarFits() {
    fits.forEach(function (el) {
      var s = el.querySelector(".fit-in");
      el.style.fontSize = "100px";
      var w = s.getBoundingClientRect().width, alvo = el.clientWidth;
      if (w > 0 && alvo > 0) el.style.fontSize = (100 * alvo / w * 0.995).toFixed(2) + "px";
    });
  }

  /* ---------- menu aparece depois da abertura ---------- */
  var menu = $("#menu"), hero = $(".hero");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { menu.classList.toggle("visivel", !e.isIntersecting); });
    }, { threshold: 0.05 }).observe(hero);
  } else menu.classList.add("visivel");

  /* ---------- entrada ao rolar ---------- */
  $$(".cabeca, .generos, .lead, .colunas, .ficha, .set, .video, .lista-palcos li, .lista-redes li, .c1-cabeca, .c2-cabeca, .c3-texto, .rodape-grade").forEach(function (el) {
    el.setAttribute("data-rev", "");
  });
  if ("IntersectionObserver" in window && !reduz) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("dentro"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$("[data-rev]").forEach(function (el) { io.observe(el); });
  } else $$("[data-rev]").forEach(function (el) { el.classList.add("dentro"); });

  /* ---------- frase que desliza ---------- */
  var linhas = $$("[data-desliza]");
  function rolar() {
    var vh = window.innerHeight;
    linhas.forEach(function (el) {
      var r = el.getBoundingClientRect(), p = (r.top + r.height / 2 - vh / 2) / vh;
      var d = parseFloat(el.getAttribute("data-desliza")) || 1;
      el.style.transform = "translate3d(" + (p * d * 22).toFixed(2) + "vw,0,0)";
    });
  }
  if (!reduz) {
    var pedido = false;
    window.addEventListener("scroll", function () {
      if (pedido) return; pedido = true;
      requestAnimationFrame(function () { rolar(); pedido = false; });
    }, { passive: true });
  }

  /* ---------- sets do SoundCloud (abre um por vez) ---------- */
  function playerSC(li) {
    var box = $(".set-player", li);
    if (box.firstChild) return;
    var w = document.createElement("div"), f = document.createElement("iframe");
    f.title = "Player SoundCloud: " + $(".set-titulo", li).textContent;
    f.loading = "lazy"; f.allow = "autoplay";
    f.src = "https://w.soundcloud.com/player/?url=" + encodeURIComponent("https://api.soundcloud.com/tracks/" + li.getAttribute("data-track")) +
      "&color=%230c0c0d&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false";
    w.appendChild(f); box.appendChild(w);
  }
  var sets = $$(".set");
  sets.forEach(function (li) {
    if (li.classList.contains("aberto")) playerSC(li);
    $(".set-linha", li).addEventListener("click", function () {
      var abrir = !li.classList.contains("aberto");
      sets.forEach(function (o) { o.classList.remove("aberto"); $(".set-linha", o).setAttribute("aria-expanded", "false"); });
      if (abrir) { playerSC(li); li.classList.add("aberto"); this.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ---------- vídeos do YouTube (carrega só no clique, com som) ---------- */
  $$(".video").forEach(function (v) {
    $(".video-play", v).addEventListener("click", function () {
      var q = $(".video-quadro", v), f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + v.getAttribute("data-yt") + "?autoplay=1&rel=0&modestbranding=1";
      f.title = $("h3", v).textContent; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
      q.appendChild(f); this.remove();
    });
  });

  /* ---------- copiar release ---------- */
  var aviso = $("#aviso"), tAviso;
  function avisar(txt) {
    aviso.textContent = txt; aviso.classList.add("visivel");
    clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.classList.remove("visivel"); }, 2400);
  }
  $$("[data-copiar]").forEach(function (b) {
    b.addEventListener("click", function () {
      var alvo = $(b.getAttribute("data-copiar"));
      var texto = $$("p", alvo).filter(function (p) { return p.offsetParent; }).map(function (p) { return p.textContent.replace(/\s+/g, " ").trim(); }).join("\n\n");
      function planoB() { window.prompt("Copie o release:", texto); }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(texto).then(function () { avisar("Release copiado"); }, planoB);
      } else planoB();
    });
  });

  /* ---------- ajustes ---------- */
  function ajustarTudo() { ajustarFits(); rolar(); }
  ajustarFits();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarTudo);
  var tr; window.addEventListener("resize", function () { clearTimeout(tr); tr = setTimeout(ajustarTudo, 120); });
  rolar();
})();
