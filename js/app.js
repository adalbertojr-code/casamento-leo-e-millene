/* ============================================================
   Léo & Millene — textos, contagem regressiva e contatos
   Depende apenas de js/config.js.
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var MESES = ["janeiro","fevereiro","março","abril","maio","junho",
               "julho","agosto","setembro","outubro","novembro","dezembro"];

  var pad = function (n) { return n < 10 ? "0" + n : String(n); };

  function toast(msg, ms) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("is-on"); }, ms || 3200);
  }

  function escapar(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- local da cerimonia + mapa (portado do Kenji & Duda) ---------- */

  function montarLocalEvento() {
    var container = $("#locais");
    if (!container) return;
    var L = CFG.localEvento;
    if (!L) { container.innerHTML = ""; return; }

    container.innerHTML =
      '<article class="local">' +
        '<svg class="local__icone" aria-hidden="true"><use href="#i-salao"/></svg>' +
        '<span class="local__tipo">' + escapar(L.tipo) + '</span>' +
        '<h3 class="local__titulo">' + escapar(L.titulo) + '</h3>' +
        '<div class="local__info">' +
          '<p class="local__hora">' + escapar(L.hora || "") + '</p>' +
          '<p class="local__end"><b>' + escapar(L.endereco) + '</b><br>' + escapar(L.bairro) + '</p>' +
        '</div>' +
      '</article>';
  }

  function montarMapas() {
    var container = $("#mapas");
    if (!container) return;
    var L = CFG.localEvento;
    if (!L) { container.innerHTML = ""; return; }

    var consulta = encodeURIComponent(L.mapa || L.titulo);
    var embed = "https://maps.google.com/maps?q=" + consulta + "&z=16&output=embed";
    var rota = "https://www.google.com/maps/dir/?api=1&destination=" + consulta;

    container.innerHTML =
      '<figure class="mapa">' +
        '<div class="mapa__tela">' +
          '<div class="mapa__capa" data-embed="' + embed + '" role="button" tabindex="0" aria-label="Carregar mapa do local">' +
            '<span class="mapa__pino" aria-hidden="true"><svg><use href="#i-pino"/></svg></span>' +
            '<b>' + escapar(L.titulo) + '</b>' +
            '<span>toque para ver o mapa</span>' +
          '</div>' +
        '</div>' +
        '<figcaption class="mapa__rodape">' +
          '<span class="mapa__nome">' + escapar(L.tipo) + '</span>' +
          '<a class="mapa__acao" href="' + rota + '" target="_blank" rel="noopener">Como chegar <svg aria-hidden="true"><use href="#i-seta"/></svg></a>' +
        '</figcaption>' +
      '</figure>';

    $$(".mapa__capa", container).forEach(function (capa) {
      function abrir() {
        var frame = document.createElement("iframe");
        frame.src = capa.dataset.embed;
        frame.loading = "lazy";
        frame.title = "Mapa do local";
        frame.referrerPolicy = "no-referrer-when-downgrade";
        frame.allowFullscreen = true;
        capa.parentNode.insertBefore(frame, capa);
        capa.classList.add("some");
      }
      capa.addEventListener("click", abrir);
      capa.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); }
      });
    });
  }

  /* ---------- data ---------- */

  var ALVO = new Date(CFG.data || "2027-09-18T15:00:00-03:00");

  var diaMesAno = ALVO.getDate() + " de " + (MESES[ALVO.getMonth()] || "") + " de " + ALVO.getFullYear();
  var diaSemana = ALVO.toLocaleDateString("pt-BR", { weekday: "long" });

  /* ---------- contagem ---------- */

  function restante() {
    var ms = ALVO.getTime() - Date.now();
    if (ms < 0) ms = 0;
    var s = Math.floor(ms / 1000);
    return {
      dias: Math.floor(s / 86400),
      horas: Math.floor((s % 86400) / 3600),
      min: Math.floor((s % 3600) / 60),
      seg: s % 60
    };
  }

  function pintaContagem() {
    var r = restante();
    var pares = [
      ["cDias", String(r.dias)],
      ["cHoras", pad(r.horas)],
      ["cMin", pad(r.min)],
      ["cSeg", pad(r.seg)]
    ];
    pares.forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (el) el.textContent = p[1];
    });
  }

  /* ---------- textos ---------- */

  function aplicaConfig() {
    var dataScript = $("#heroDataScript");
    if (dataScript) dataScript.textContent = diaMesAno;

    var diaData = $("#diaData");
    if (diaData) {
      var horaCerim = (CFG.cerimonia && CFG.cerimonia.hora) || "15h";
      diaData.innerHTML =
        '<span class="dia__semana">' + diaSemana + '</span>' +
        '<span class="dia__ponto">•</span>' +
        '<span class="dia__numero">' + ALVO.getDate() + '</span>' +
        '<span class="dia__ponto">•</span>' +
        '<span class="dia__mes">' + (MESES[ALVO.getMonth()] || "") + '</span>' +
        '<span class="dia__ponto">•</span>' +
        '<span class="dia__ano">' + ALVO.getFullYear() + '</span>' +
        '<span class="dia__ponto">•</span>' +
        '<span class="dia__hora-faixa">' + horaCerim + '</span>';
    }

    var dataCha = new Date(CFG.chaPanela);
    var textoCha = dataCha.getDate() + " de " + (MESES[dataCha.getMonth()] || "") + " de " + dataCha.getFullYear() + " · " + dataCha.toLocaleDateString("pt-BR", { weekday: "long" }) + " · 16h";
    var chaDataEl = $("#chaData");
    if (chaDataEl) chaDataEl.textContent = textoCha;

    var prazo = new Date(CFG.prazoRsvp);
    var prazoTexto = prazo.getDate() + " de " + (MESES[prazo.getMonth()] || "") + " de " + prazo.getFullYear();
    ["#prazoRsvp", "#infoPrazo"].forEach(function (sel) {
      var el = $(sel);
      if (el) el.textContent = prazoTexto;
    });

    var mapa = {
      horaCerimonia: CFG.cerimonia && "· " + CFG.cerimonia.hora + " ·",
      localCerimonia: CFG.cerimonia && CFG.cerimonia.local,
      endCerimonia: CFG.cerimonia && CFG.cerimonia.endereco,
      horaCha: CFG.cha && CFG.cha.hora,
      localCha: CFG.cha && CFG.cha.local,
      endCha: CFG.cha && CFG.cha.endereco,
      trajeTxt: CFG.traje
    };
    Object.keys(mapa).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && mapa[id]) el.textContent = mapa[id];
    });

    montarLocalEvento();
    montarMapas();

    if ($("#musicaTitulo")) $("#musicaTitulo").textContent = (CFG.musica && CFG.musica.titulo) || "";
    if ($("#musicaArtista")) $("#musicaArtista").textContent = (CFG.musica && CFG.musica.artista) || "";

    montaContatos();
  }

  function linkWhats() {
    var n = String(CFG.whatsapp || "").replace(/\D/g, "");
    return n.length >= 10 ? "https://wa.me/" + n : "";
  }

  function montaContatos() {
    var w = linkWhats();
    var alvo = $("#botoesContato");
    var pe = $("#rodapeLinks");

    if (alvo) {
      alvo.innerHTML = w
        ? '<a class="botao" href="' + w + '" target="_blank" rel="noopener">Falar no WhatsApp</a>'
        : "";
    }

    if (pe) {
      pe.innerHTML = w
        ? '<a class="rodape__link" href="' + w + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-whatsapp"/></svg>WhatsApp</a>'
        : "";
      pe.innerHTML +=
        '<a class="rodape__link" href="#presentes"><svg aria-hidden="true"><use href="#i-presente"/></svg>Presentes</a>' +
        '<a class="rodape__link" href="#confirmacao"><svg aria-hidden="true"><use href="#i-envelope"/></svg>Confirmar</a>';
    }
  }

  /* ---------- arranque ---------- */

  function inicia() {
    aplicaConfig();
    pintaContagem();
    setInterval(pintaContagem, 1000);
    window.__toast = toast;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicia);
  } else {
    inicia();
  }
})();
