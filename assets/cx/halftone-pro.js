/* Halftone Pro (implementação própria; não usa código do componente pago do Framer)
   Uso: <div data-cx="halftone-pro" data-src="assets/img/dj.webp" data-alt="Foto do DJ" style="height:32rem"></div>
        data-src aceita imagem ou vídeo (.mp4/.webm, toca mudo em loop). Arquivos do mesmo site.
   Opções:
     data-tema     site | papel | grafite | fosforo | ambar | blueprint | riso | brasa | neon | salvia | ouro | gelo
     data-forma    circulo | quadrado | losango | barra
     data-densidade (9: lado da célula em px)   data-tamanho (1: escala do ponto)   data-angulo (45)
     data-contraste (1.2)   data-tom (0: -1 claro … 1 escuro)   data-inverter (sim|nao)
     data-respirar (sim|nao)   data-deriva (0: px/s que a grade anda)   data-brilho (0–1, glow)
     data-lente (sim|nao)  data-lente-raio (140)  data-lente-inchar (0.8)  data-lente-empurrar (12)
     data-lente-revelar (sim|nao: mostra a foto original dentro da lente)
     data-papel / data-tinta (cores manuais, sobrepõem o tema) */
(function () {
  var TEMAS = {
    site:      { papel: "var(--fundo)", tinta: "var(--acento)" },
    papel:     { papel: "#f1ece1", tinta: "#1d1a16" },
    grafite:   { papel: "#1b1c1e", tinta: "#c9c9c4" },
    fosforo:   { papel: "#030a05", tinta: "#39ff6a", brilho: .6, varredura: 1, vinheta: 1 },
    ambar:     { papel: "#0b0700", tinta: "#ffb000", brilho: .6, varredura: 1, vinheta: 1 },
    blueprint: { papel: "#0d2b5c", tinta: "#e8f1ff" },
    riso:      { papel: "#f3eee4", tinta: "#ff48b0" },
    brasa:     { papel: "#140504", tinta: "#ff5a1f", brilho: .4, vinheta: 1 },
    neon:      { papel: "#07020f", tinta: "#d14cff", brilho: .7, vinheta: 1 },
    salvia:    { papel: "#e7ebe1", tinta: "#4a5d45" },
    ouro:      { papel: "#0d0b07", tinta: "#d8b25c", brilho: .3 },
    gelo:      { papel: "#eaf4fb", tinta: "#1d4e89" }
  };
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resolverCor(el, cor) {
    if (cor.indexOf("var(") === 0) cor = getComputedStyle(el).getPropertyValue(cor.slice(4, -1)).trim();
    return cor || "#000";
  }
  // luminância 0–1 de qualquer cor CSS
  function claridade(cor) {
    var c = document.createElement("canvas").getContext("2d"); c.fillStyle = cor; var f = c.fillStyle, r, g, b;
    if (f[0] === "#") { r = parseInt(f.substr(1, 2), 16); g = parseInt(f.substr(3, 2), 16); b = parseInt(f.substr(5, 2), 16); }
    else { var m = f.match(/[\d.]+/g) || [0, 0, 0]; r = +m[0]; g = +m[1]; b = +m[2]; }
    return (r * .299 + g * .587 + b * .114) / 255;
  }

  function preparar(el) {
    el.classList.add("cx-halftone-pro");
    var o = el.dataset;
    var n = function (k, p) { var v = parseFloat(o[k]); return isNaN(v) ? p : v; };
    var tema = TEMAS[o.tema] || TEMAS.site;
    var cel = Math.max(3, n("densidade", 9)), escPt = n("tamanho", 1), ang = n("angulo", 45) * Math.PI / 180;
    var contraste = n("contraste", 1.2), tom = n("tom", 0), inverter = o.inverter === "sim";
    var respirar = o.respirar !== "nao" && !poucoMovimento, deriva = poucoMovimento ? 0 : n("deriva", 0);
    var brilho = n("brilho", tema.brilho || 0), forma = o.forma || "circulo";
    var lente = o.lente !== "nao" && !poucoMovimento, LR = n("lenteRaio", 140), inchar = n("lenteInchar", .8);
    var empurrar = n("lenteEmpurrar", 12), revelar = o.lenteRevelar === "sim";
    if (tema.vinheta) el.classList.add("cx-ht-vinheta");
    if (tema.varredura) el.classList.add("cx-ht-varredura");
    if (o.alt) { el.setAttribute("role", "img"); el.setAttribute("aria-label", o.alt); }

    var video = /\.(mp4|webm|mov)(\?|$)/i.test(o.src || "");
    var fonte = document.createElement(video ? "video" : "img");
    if (video) { fonte.muted = true; fonte.loop = true; fonte.playsInline = true; fonte.autoplay = true; }
    fonte.crossOrigin = "anonymous"; fonte.src = o.src; fonte.setAttribute("aria-hidden", "true");
    el.appendChild(fonte);

    var tela = document.createElement("canvas"), ctx = tela.getContext("2d");
    var amostra = document.createElement("canvas"), actx = amostra.getContext("2d", { willReadFrequently: true });
    var buf = document.createElement("canvas"), bctx = buf.getContext("2d");
    el.insertBefore(tela, el.firstChild);
    var dpr = Math.min(2, devicePixelRatio || 1), w = 0, h = 0, aw = 0, ah = 0, dados = null;
    var papel = "#000", tinta = "#fff", tintaEhLuz = false, mouse = null, lenteForca = 0, t0 = performance.now(), visivel = false, rodando = false, tick = 0, pronto = false;

    function cores() {
      papel = resolverCor(el, o.papel || tema.papel); tinta = resolverCor(el, o.tinta || tema.tinta);
      el.style.setProperty("--cx-ht-papel", papel);
      // papel escuro + tinta clara: a tinta passa a representar a LUZ da foto (senão a imagem sai em negativo)
      tintaEhLuz = claridade(papel) < claridade(tinta);
    }
    function medir() {
      w = el.clientWidth; h = el.clientHeight; if (!w || !h) return;
      tela.width = buf.width = w * dpr; tela.height = buf.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      aw = Math.ceil(w / 3); ah = Math.ceil(h / 3); amostra.width = aw; amostra.height = ah;
      lerFonte(); desenhar(performance.now());
    }
    function capa(c, cw, ch) {
      var fw = video ? fonte.videoWidth : fonte.naturalWidth, fh = video ? fonte.videoHeight : fonte.naturalHeight;
      if (!fw) return false;
      var e = Math.max(cw / fw, ch / fh); c.drawImage(fonte, (cw - fw * e) / 2, (ch - fh * e) / 2, fw * e, fh * e); return true;
    }
    function lerFonte() {
      if (!capa(actx, aw, ah)) return;
      try { dados = actx.getImageData(0, 0, aw, ah).data; } catch (e) { dados = null; console.warn("Halftone: a mídia precisa ser do mesmo site."); }
    }
    function lum(x, y) {
      var ix = Math.min(aw - 1, Math.max(0, x / 3 | 0)), iy = Math.min(ah - 1, Math.max(0, y / 3 | 0)), i = (iy * aw + ix) * 4;
      var l = (dados[i] * .299 + dados[i + 1] * .587 + dados[i + 2] * .114) / 255;
      l = (l - .5) * contraste + .5 - tom * .35;
      l = Math.min(1, Math.max(0, l));
      var tintaPorLuz = tintaEhLuz !== inverter;
      return tintaPorLuz ? l : 1 - l; // 1 = muita tinta
    }

    function ponto(c, x, y, r, rot) {
      if (r <= .2) return;
      if (forma === "quadrado") { c.rect(x - r, y - r, r * 2, r * 2); return; }
      if (forma === "losango") { c.moveTo(x, y - r * 1.25); c.lineTo(x + r * 1.25, y); c.lineTo(x, y + r * 1.25); c.lineTo(x - r * 1.25, y); c.closePath(); return; }
      if (forma === "barra") {
        var cs = Math.cos(rot), sn = Math.sin(rot), L = cel / 2, e = r * .55;
        c.moveTo(x - cs * L - sn * e, y - sn * L + cs * e); c.lineTo(x + cs * L - sn * e, y + sn * L + cs * e);
        c.lineTo(x + cs * L + sn * e, y + sn * L - cs * e); c.lineTo(x - cs * L + sn * e, y - sn * L - cs * e); c.closePath(); return;
      }
      c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832);
    }

    function desenhar(agora) {
      if (!dados) return;
      if (tick++ % 60 === 0) cores();
      var t = (agora - t0) / 1000;
      var resp = respirar ? 1 + Math.sin(t * 1.3) * .06 : 1;
      var cs = Math.cos(ang), sn = Math.sin(ang), dv = (deriva * t) % cel;
      var diag = Math.sqrt(w * w + h * h) / 2, cx = w / 2, cy = h / 2;
      lenteForca += ((mouse ? 1 : 0) - lenteForca) * .12;

      bctx.clearRect(0, 0, w, h);
      bctx.fillStyle = tinta;
      bctx.beginPath();
      for (var v = -diag; v < diag; v += cel) {
        for (var u = -diag; u < diag; u += cel) {
          var uu = u + dv;
          var x = cx + uu * cs - v * sn, y = cy + uu * sn + v * cs;
          if (x < -cel || y < -cel || x > w + cel || y > h + cel) continue;
          var r = Math.sqrt(lum(x, y)) * cel * .62 * escPt * resp;
          if (lenteForca > .01 && mouse) {
            var dx = x - mouse.x, dy = y - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
            if (d < LR) {
              var f = (1 - d / LR) * lenteForca;
              r *= 1 + inchar * f;
              if (d > 0) { x += dx / d * empurrar * f; y += dy / d * empurrar * f; }
            }
          }
          ponto(bctx, x, y, r, ang);
        }
      }
      bctx.fill();

      ctx.fillStyle = papel; ctx.fillRect(0, 0, w, h);
      if (brilho > 0) {
        ctx.save(); ctx.globalAlpha = brilho; ctx.filter = "blur(6px)"; ctx.drawImage(buf, 0, 0, w, h); ctx.restore();
      }
      ctx.drawImage(buf, 0, 0, w, h);
      if (revelar && mouse && lenteForca > .01) {
        ctx.save(); ctx.globalAlpha = lenteForca; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, LR * .7, 0, 6.2832); ctx.clip();
        capa(ctx, w, h); ctx.restore();
      }
    }

    var animado = video || respirar || deriva || lente;
    function laco(agora) {
      if (!visivel || document.hidden) { rodando = false; return; }
      if (video) lerFonte();
      desenhar(agora); requestAnimationFrame(laco);
    }
    function ligar() { if (pronto && animado && visivel && !rodando) { rodando = true; requestAnimationFrame(laco); } }

    if (lente) {
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
      el.addEventListener("pointerleave", function () { mouse = null; });
    }
    function comecar() { if (pronto) return; pronto = true; cores(); medir(); ligar(); }
    if (video) { fonte.addEventListener("loadeddata", comecar); fonte.play().catch(function () {}); }
    else fonte.addEventListener("load", comecar);
    if (!video && fonte.complete && fonte.naturalWidth) comecar();
    var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(medir, 150); }).observe(el);
    new IntersectionObserver(function (e) {
      visivel = e[0].isIntersecting;
      if (video) { if (visivel) fonte.play().catch(function () {}); else fonte.pause(); }
      ligar();
    }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }

  function iniciar() { document.querySelectorAll('[data-cx="halftone-pro"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
