/* Dithering Hover
   Uso: <div data-cx="dithering-hover" style="height:70vh"><img src="foto.webp" alt="..."></div>
   A foto fica limpa; uma zona redonda segue o cursor (com mola) e, dentro dela, a foto vira
   pontilhado de 1 bit (Bayer 8×8) em duas cores, com borda irregular em raios.
   Opções: data-zona (200: diâmetro em px), data-ponto (4: tamanho do bloco), data-cor (padrão --acento:
   cor dos pontos acesos), data-cor-escura (padrão --fundo: pontos apagados), data-posicao ("50% 50%":
   object-position da foto), data-auto ("toque" padrão: anda sozinha em telas sem mouse; "sempre"; "nunca"),
   data-rigidez (300) e data-amortecer (25) da mola.
   A imagem precisa ser do mesmo site (o canvas lê os pixels). */
(function () {
  var poucoMov = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var semMouse = matchMedia("(hover: none)").matches;
  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];

  function rgb(c, el) {
    if (c && c.indexOf("var(") === 0) c = getComputedStyle(el).getPropertyValue(c.slice(4, -1).trim()).trim();
    var t = document.createElement("canvas").getContext("2d"); t.fillStyle = c || "#000"; t.fillRect(0, 0, 1, 1);
    var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]];
  }
  // mola simples (semi-implícita)
  function Mola(k, c) { this.v = 0; this.x = 0; this.alvo = 0; this.k = k; this.c = c; }
  Mola.prototype.passo = function (dt) { var a = this.k * (this.alvo - this.x) - this.c * this.v; this.v += a * dt; this.x += this.v * dt; };
  Mola.prototype.parada = function () { return Math.abs(this.alvo - this.x) < .3 && Math.abs(this.v) < .3; };

  function preparar(el) {
    if (el.__cx) return; el.__cx = 1;
    el.classList.add("cx-dithering-hover");
    var o = el.dataset, num = function (k, p) { var v = parseFloat(o[k]); return isNaN(v) ? p : v; };
    var foto = el.querySelector("img");
    if (!foto) return;
    if (o.posicao) foto.style.objectPosition = o.posicao;
    var tela = document.createElement("canvas"); tela.setAttribute("aria-hidden", "true"); el.appendChild(tela);
    var ctx = tela.getContext("2d");
    var ds = Math.max(1, Math.round(num("ponto", 4))), zona = num("zona", 200);
    var k = num("rigidez", 300), c = num("amortecer", 25);
    var mx = new Mola(k, c), my = new Mola(k, c), mr = new Mola(120, 20);
    var w = 0, h = 0, gw = 0, gh = 0, pontilhado = null, mascara = null, mctx = null, mdados = null, raf = 0;
    var dentro = false, auto = o.auto === "sempre" || (o.auto !== "nunca" && semMouse), t0 = performance.now(), ultimo = 0;

    // raios da borda irregular (sementes fixas)
    var RAIOS = 200, raios = [];
    for (var i = 0; i < RAIOS; i++) {
      var s1 = Math.sin(i * 127.1 + 43.7), s2 = Math.sin(i * 269.5 + 183.3), s3 = Math.sin(i * 311.7 + 91.4);
      raios.push({ a: i / RAIOS * Math.PI * 2, len: .1 + Math.abs(s1) * .55, freq: 4 + Math.abs(s2) * 7, fase: s3 * Math.PI });
    }

    // a foto inteira convertida em pontilhado, uma vez por tamanho
    function montar() {
      w = el.clientWidth; h = el.clientHeight;
      if (!w || !h || !foto.naturalWidth) return;
      tela.width = w; tela.height = h;
      gw = Math.ceil(w / ds); gh = Math.ceil(h / ds);
      var tmp = document.createElement("canvas"); tmp.width = w; tmp.height = h;
      var tc = tmp.getContext("2d", { willReadFrequently: true });
      var nw = foto.naturalWidth, nh = foto.naturalHeight, sc = Math.max(w / nw, h / nh);
      var pos = (getComputedStyle(foto).objectPosition || "50% 50%").split(" ");
      var px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
      if (isNaN(px)) px = .5; if (isNaN(py)) py = .5;
      tc.drawImage(foto, (w - nw * sc) * px, (h - nh * sc) * py, nw * sc, nh * sc);
      var src;
      try { src = tc.getImageData(0, 0, w, h).data; } catch (e) { console.warn("Dithering Hover: a imagem precisa ser do mesmo site."); return; }
      var claro = rgb(o.cor || "var(--acento)", el), escuro = rgb(o.corEscura || "var(--fundo)", el);
      var out = tc.createImageData(w, h), d = out.data;
      for (var gy = 0; gy < gh; gy++) for (var gx = 0; gx < gw; gx++) {
        var x0 = gx * ds, y0 = gy * ds, r = 0, g = 0, b = 0, n = 0, x, y, j;
        for (y = y0; y < y0 + ds && y < h; y++) for (x = x0; x < x0 + ds && x < w; x++) { j = (y * w + x) * 4; r += src[j]; g += src[j + 1]; b += src[j + 2]; n++; }
        var luma = (.299 * r + .587 * g + .114 * b) / (n * 255);
        var cor = luma > BAYER[(gy % 8) * 8 + (gx % 8)] / 64 ? claro : escuro;
        for (y = y0; y < y0 + ds && y < h; y++) for (x = x0; x < x0 + ds && x < w; x++) { j = (y * w + x) * 4; d[j] = cor[0]; d[j + 1] = cor[1]; d[j + 2] = cor[2]; d[j + 3] = 255; }
      }
      pontilhado = document.createElement("canvas"); pontilhado.width = w; pontilhado.height = h;
      pontilhado.getContext("2d").putImageData(out, 0, 0);
      mascara = document.createElement("canvas"); mascara.width = gw; mascara.height = gh;
      mctx = mascara.getContext("2d"); mdados = mctx.createImageData(gw, gh);
      ligar();
    }

    // máscara em resolução de bloco: 1 dentro do círculo, borda em raios que some
    function pintarMascara(cx, cy, R) {
      var d = mdados.data; d.fill(0);
      if (R < .5) return;
      var gcx = cx / ds, gcy = cy / ds, gR = R / ds, ext = gR * 1.7;
      var xa = Math.max(0, Math.floor(gcx - ext)), xb = Math.min(gw - 1, Math.ceil(gcx + ext));
      var ya = Math.max(0, Math.floor(gcy - ext)), yb = Math.min(gh - 1, Math.ceil(gcy + ext));
      for (var gy = ya; gy <= yb; gy++) for (var gx = xa; gx <= xb; gx++) {
        var dx = gx + .5 - gcx, dy = gy + .5 - gcy;
        if (dx * dx + dy * dy <= gR * gR) d[(gy * gw + gx) * 4 + 3] = 255;
      }
      for (var i = 0; i < RAIOS; i++) {
        var ra = raios[i], fr = R * ra.len, fim = R + fr, ca = Math.cos(ra.a), sa = Math.sin(ra.a);
        for (var t = R * .85; t < fim; t += ds * .8) {
          if (Math.sin(t * ra.freq / R * Math.PI + ra.fase) < -.05) continue;
          var bx = Math.floor((cx + ca * t) / ds), by = Math.floor((cy + sa * t) / ds);
          if (bx < 0 || by < 0 || bx >= gw || by >= gh) continue;
          var q = Math.min(1, Math.max(0, (t - R) / fr)), a = Math.round(Math.pow(1 - q, 1.5) * 255), k2 = (by * gw + bx) * 4 + 3;
          if (a > d[k2]) d[k2] = a;
        }
      }
    }

    function quadro(agora) {
      raf = 0;
      var dt = Math.min(.033, (agora - (ultimo || agora)) / 1000) || .016; ultimo = agora;
      if (auto && !dentro) {   // passeio sozinho (celular)
        var tt = (agora - t0) / 1000;
        mx.alvo = w * (.5 + .3 * Math.sin(tt * .55)); my.alvo = h * (.45 + .22 * Math.sin(tt * .83 + 1));
        mr.alvo = zona / 2;
      }
      mx.passo(dt); my.passo(dt); mr.passo(dt);
      ctx.clearRect(0, 0, w, h);
      if (mr.x > .5 && pontilhado) {
        pintarMascara(mx.x, my.x, mr.x);
        mctx.putImageData(mdados, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(mascara, 0, 0, gw * ds, gh * ds);
        ctx.globalCompositeOperation = "source-in";
        ctx.drawImage(pontilhado, 0, 0);
        ctx.globalCompositeOperation = "source-over";
      }
      var vivo = auto || dentro || !mr.parada() || !mx.parada() || !my.parada();
      if (vivo && visivel) raf = requestAnimationFrame(quadro); else ultimo = 0;
    }
    function ligar() { if (!raf && !poucoMov && pontilhado) raf = requestAnimationFrame(quadro); }

    function pos(e) { var r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch" && auto) return;
      var p = pos(e);
      if (!dentro) { dentro = true; mx.x = mx.alvo = p.x; my.x = my.alvo = p.y; mx.v = my.v = 0; if (mr.x < 1) { mr.x = 0; mr.v = 0; } }
      mx.alvo = p.x; my.alvo = p.y; mr.alvo = zona / 2; ligar();
    });
    el.addEventListener("pointerleave", function () { dentro = false; if (!auto) mr.alvo = 0; ligar(); });

    var visivel = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; if (visivel) ligar(); }).observe(el);
    var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(montar, 150); }).observe(el);
    if (foto.complete && foto.naturalWidth) montar(); else foto.addEventListener("load", montar);
  }

  function iniciar() { document.querySelectorAll('[data-cx="dithering-hover"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
