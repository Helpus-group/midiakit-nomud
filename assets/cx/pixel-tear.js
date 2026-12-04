/* Pixel Tear · cx-pixel-tear
   O cursor pixeliza e arranca pedaços da foto de cima; os blocos caem com gravidade
   e revelam uma segunda foto por baixo. A foto de cima se recompõe sozinha.
   Uso: <div data-cx="pixel-tear" data-imagem="a.webp" data-revelar="b.webp" data-alt="..."></div> */
(function () {
  "use strict";
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function carregar(src) {
    return new Promise(function (ok) {
      if (!src) return ok(null);
      var i = new Image(); i.decoding = "async";
      i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src;
    });
  }
  function cobrir(img, w, h) {
    var r = img.width / img.height, R = w / h, dw, dh;
    if (r > R) { dh = h; dw = h * r; } else { dw = w; dh = w / r; }
    return { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh };
  }

  function iniciar(el) {
    if (el.__cx) return; el.__cx = 1;
    var d = el.dataset, num = function (k, p) { var v = parseFloat(d[k]); return isNaN(v) ? p : v; };
    var px = Math.max(4, num("pixel", 14)), raio = num("pincel", 80), cura = Math.max(.3, num("cura", 4)),
        gravOn = d.gravidade !== "nao", g = num("forcaGravidade", 1400), opRastro = num("opacidadeRastro", 1),
        fundo = d.fundo || "#000";
    el.classList.add("cx-pixel-tear");
    el.setAttribute("role", "img"); if (d.alt) el.setAttribute("aria-label", d.alt);
    var cv = document.createElement("canvas"); el.appendChild(cv);
    var ctx = cv.getContext("2d");

    var topo = null, baixo = null, W = 0, H = 0, dpr = 1, gw = 0, gh = 0;
    var cOrig = document.createElement("canvas"), cPix = document.createElement("canvas"), cBaixo = document.createElement("canvas");
    var trilha, queda, vel, cores;
    var mouse = { x: -1e4, y: -1e4, dentro: false }, visivel = true, raf = 0, ult = 0;

    function preparar() {
      if (!topo) return;
      var r = el.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      [cv, cOrig, cPix, cBaixo].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
      var o = cOrig.getContext("2d"), f = cobrir(topo, W, H);
      o.setTransform(dpr, 0, 0, dpr, 0, 0); o.drawImage(topo, f.x, f.y, f.w, f.h);
      var b = cBaixo.getContext("2d"); b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.fillStyle = fundo; b.fillRect(0, 0, W, H);
      if (baixo) { var fb = cobrir(baixo, W, H); b.drawImage(baixo, fb.x, fb.y, fb.w, fb.h); }
      gw = Math.ceil(W / px); gh = Math.ceil(H / px);
      var t = document.createElement("canvas"); t.width = gw; t.height = gh;
      var tc = t.getContext("2d"); tc.imageSmoothingEnabled = true; tc.drawImage(cOrig, 0, 0, gw, gh);
      var p = cPix.getContext("2d"); p.imageSmoothingEnabled = false; p.setTransform(1, 0, 0, 1, 0, 0);
      p.drawImage(t, 0, 0, gw, gh, 0, 0, cPix.width, cPix.height);
      var dados = tc.getImageData(0, 0, gw, gh).data;
      cores = []; for (var i = 0; i < gw * gh; i++) cores.push("rgb(" + dados[i * 4] + "," + dados[i * 4 + 1] + "," + dados[i * 4 + 2] + ")");
      trilha = new Float32Array(gw * gh); queda = new Float32Array(gw * gh); vel = new Float32Array(gw * gh);
      desenhar(0);
    }

    function desenhar(dt) {
      if (!trilha) return;
      // pincel
      if (mouse.dentro && !reduz) {
        var r2 = raio * raio, x0 = Math.max(0, ((mouse.x - raio) / px) | 0), x1 = Math.min(gw - 1, ((mouse.x + raio) / px) | 0),
            y0 = Math.max(0, ((mouse.y - raio) / px) | 0), y1 = Math.min(gh - 1, ((mouse.y + raio) / px) | 0);
        for (var gy = y0; gy <= y1; gy++) for (var gx = x0; gx <= x1; gx++) {
          var dx = (gx + .5) * px - mouse.x, dy = (gy + .5) * px - mouse.y, dd = dx * dx + dy * dy;
          if (dd < r2) { var k = gy * gw + gx, v = 1 - Math.sqrt(dd) / raio; if (v > trilha[k]) trilha[k] = Math.min(1, v * 1.6); }
        }
      }
      // cura + gravidade
      var dec = dt / cura, algum = false;
      for (var i = 0; i < trilha.length; i++) {
        if (trilha[i] > 0) {
          algum = true; trilha[i] = Math.max(0, trilha[i] - dec);
          if (gravOn && trilha[i] > .55) { vel[i] += g * dt; queda[i] += vel[i] * dt; }
          if (trilha[i] < .3) { queda[i] *= .8; vel[i] = 0; }
          if (trilha[i] === 0) { queda[i] = 0; vel[i] = 0; }
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
      ctx.drawImage(cOrig, 0, 0);
      if (!algum) return false;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var s = px * dpr;
      for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
        var j = y * gw + x, t = trilha[j]; if (t <= 0) continue;
        var sx = x * px, sy = y * px;
        // buraco: mostra a foto de baixo
        if (t > .55) ctx.drawImage(cBaixo, sx * dpr, sy * dpr, s, s, sx, sy, px, px);
        else { // pixelado (cicatrizando)
          ctx.globalAlpha = Math.min(1, t * 2.4 * opRastro);
          ctx.drawImage(cPix, sx * dpr, sy * dpr, s, s, sx, sy, px, px); ctx.globalAlpha = 1;
        }
      }
      // blocos caindo
      if (gravOn) for (var y2 = 0; y2 < gh; y2++) for (var x2 = 0; x2 < gw; x2++) {
        var q = y2 * gw + x2; if (trilha[q] <= .55 || queda[q] <= 0) continue;
        var yy = y2 * px + queda[q]; if (yy > H) continue;
        ctx.globalAlpha = Math.min(1, (trilha[q] - .55) * 3);
        ctx.fillStyle = cores[q]; ctx.fillRect(x2 * px, yy, px - 1, px - 1);
      }
      ctx.globalAlpha = 1;
      return true;
    }

    function laco(t) {
      raf = 0; var dt = Math.min(.05, (t - (ult || t)) / 1000); ult = t;
      var seguir = desenhar(dt);
      if (visivel && (seguir || mouse.dentro)) raf = requestAnimationFrame(laco); else ult = 0;
    }
    function acordar() { if (!raf && visivel) raf = requestAnimationFrame(laco); }

    function pos(e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.dentro = true; acordar(); }
    el.addEventListener("pointermove", pos);
    el.addEventListener("pointerdown", pos);
    el.addEventListener("pointerleave", function () { mouse.dentro = false; });
    el.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") mouse.dentro = false; });

    Promise.all([carregar(d.imagem), carregar(d.revelar)]).then(function (r) { topo = r[0]; baixo = r[1]; preparar(); });
    var tr; window.addEventListener("resize", function () { clearTimeout(tr); tr = setTimeout(preparar, 150); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; if (visivel) acordar(); }).observe(el);
  }

  function tudo() { document.querySelectorAll('[data-cx="pixel-tear"]').forEach(iniciar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tudo); else tudo();
  window.cxPixelTear = iniciar;
})();
