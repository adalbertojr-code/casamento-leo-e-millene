/* Diagnóstico da lista de presentes — testa leitura do Realtime Database. */
(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var box = document.getElementById("lista-checagens");
  var detalhe = document.getElementById("detalhe");
  var btn = document.getElementById("btnTeste");

  function linha(estado, titulo, desc) {
    var simbolo = { ok: "✓", erro: "✕", aviso: "!", espera: "…" }[estado] || "…";
    return '<div class="linha"><span class="marca ' + estado + '">' + simbolo + '</span>' +
           '<div class="texto"><b>' + titulo + "</b><span>" + desc + "</span></div></div>";
  }

  var infra = CFG.infra || {};
  var modo = String(infra.modo || "local");
  var url = String(infra.firebaseUrl || "").replace(/\/+$/, "");

  var html = "";

  if (modo === "firebase") {
    html += linha("ok", "Modo: firebase", "Os convidados compartilham a mesma lista.");
  } else {
    html += linha("aviso", "Modo: local",
      "Cada aparelho guarda as próprias reservas. Para compartilhar entre convidados, " +
      'troque <code>infra.modo</code> para <code>"firebase"</code>.');
  }

  if (!url) {
    html += linha(modo === "firebase" ? "erro" : "aviso", "firebaseUrl vazia",
      "Preencha <code>infra.firebaseUrl</code> com a URL do Realtime Database.");
  } else if (!/^https:\/\//.test(url)) {
    html += linha("erro", "firebaseUrl inválida",
      "Precisa começar com <code>https://</code>. Recebido: <code>" + url + "</code>");
  } else {
    html += linha("ok", "firebaseUrl preenchida", "<code>" + url + "</code>");
  }

  html += linha("ok", "Página servida por http(s)", location.origin);

  box.innerHTML = html;

  btn.addEventListener("click", function () {
    btn.disabled = true;
    box.innerHTML = html + linha("espera", "Testando…", "Falando com o banco.");

    if (!url) {
      box.innerHTML = html + linha("erro", "Nada para testar", "Preencha firebaseUrl primeiro.");
      btn.disabled = false;
      return;
    }

    var alvo = url + "/reservas.json";
    var inicio = Date.now();

    fetch(alvo, { cache: "no-store" })
      .then(function (r) {
        var ms = Date.now() - inicio;
        if (r.status === 401 || r.status === 403) {
          box.innerHTML = html + linha("erro", "Sem permissão de leitura (HTTP " + r.status + ")",
            "Ajuste as Regras no Firebase: <code>\"reservas\": { \".read\": true }</code>.");
          btn.disabled = false;
          return null;
        }
        if (!r.ok) {
          box.innerHTML = html + linha("erro", "Resposta inesperada (HTTP " + r.status + ")",
            "Confira se a URL é do Realtime Database e termina em firebaseio.com ou firebasedatabase.app.");
          btn.disabled = false;
          return null;
        }
        var etag = r.headers.get("ETag");
        return r.json().then(function (d) {
          var n = d && typeof d === "object" ? Object.keys(d).length : 0;
          var extra = linha("ok", "Leitura funcionando (" + ms + " ms)",
            "O banco respondeu. Itens já reservados: <b>" + n + "</b>.");
          extra += etag
            ? linha("ok", "Transação por ETag disponível",
                "A proteção contra dois convidados no mesmo presente vai funcionar.")
            : linha("aviso", "Sem cabeçalho ETag",
                "A proteção contra reservas simultâneas pode não funcionar. " +
                "Verifique se a escrita está liberada só em <code>reservas</code>, " +
                "e não na raiz do banco.");
          box.innerHTML = html + extra;
          detalhe.hidden = false;
          detalhe.textContent = "GET " + alvo + "\netag: " + (etag || "(nenhum)") + "\n\n" +
            JSON.stringify(d, null, 2).slice(0, 3000);
          btn.disabled = false;
        });
      })
      .catch(function (e) {
        box.innerHTML = html + linha("erro", "Não foi possível conectar",
          "Erro: <code>" + e.message + "</code>. Causas comuns: URL errada, " +
          "banco não criado, ou bloqueio de rede.");
        btn.disabled = false;
      });
  });
})();