/* ============================================================
   Interface da lista de presentes
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var Store = window.Reservas;
  var lista = document.getElementById("lista");
  if (!lista || !Store) return;

  var filtros = document.getElementById("filtros");
  var fill = document.getElementById("progressoFill");
  var textoTot = document.getElementById("progressoTexto");
  var chipMeus = document.getElementById("chipMeus");
  var chipLivres = document.getElementById("chipLivres");
  var btnSurpresa = document.getElementById("btnSurpresa");

  var itens = (CFG.presentes || []).map(function (p) {
    return { id: p.id, nome: p.nome, categoria: p.categoria };
  });

  var categorias = [];
  itens.forEach(function (i) {
    if (categorias.indexOf(i.categoria) === -1) categorias.push(i.categoria);
  });

  var estado = {
    reservas: {},
    categoria: "Todos",
    filtro: "todos"
  };

  var esc = function (t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };

  var meus = function () { return Store.meus() || []; };
  var souEu = function (id) {
    var reserva = estado.reservas[id];
    if (Store.nome === "local") return meus().indexOf(id) !== -1;
    var uid = window.ConvidadoAuth ? window.ConvidadoAuth.uid() : "";
    return !!(reserva && reserva.uid && uid && reserva.uid === uid);
  };
  var estaReservado = function (id) {
    var reserva = estado.reservas[id];
    return !!reserva && reserva.livre !== true;
  };

  /* ---------------- filtros ---------------- */

  function montaFiltros() {
    var html = ['<button class="filtro" type="button" data-cat="Todos" aria-pressed="true">Todos <span class="conta">' + itens.length + "</span></button>"];
    categorias.forEach(function (c) {
      var n = itens.filter(function (i) { return i.categoria === c; }).length;
      html.push('<button class="filtro" type="button" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + ' <span class="conta">' + n + "</span></button>");
    });
    filtros.innerHTML = html.join("");

    filtros.addEventListener("click", function (e) {
      var b = e.target.closest(".filtro");
      if (!b) return;
      estado.categoria = b.dataset.cat;
      Array.prototype.forEach.call(filtros.children, function (c) {
        c.setAttribute("aria-pressed", c === b ? "true" : "false");
      });
      desenha();
    });
  }

  /* ---------------- render ---------------- */

  function desenha() {
    var visiveis = itens.filter(function (i) {
      if (estado.categoria !== "Todos" && i.categoria !== estado.categoria) return false;
      var r = estaReservado(i.id);
      if (estado.filtro === "meus") return r && souEu(i.id);
      if (estado.filtro === "livres") return !r;
      return true;
    });

    if (!visiveis.length) {
      lista.innerHTML = '<li class="vazio">' +
        (estado.filtro === "meus"
          ? "Você ainda não reservou nenhum presente."
          : "Tudo reservado por aqui. Que alegria!") +
        "</li>";
    } else {
      lista.innerHTML = visiveis.map(cartao).join("");
    }

    atualizaProgresso();
  }

  function cartao(i) {
    var reservado = estaReservado(i.id);
    var meu = reservado && souEu(i.id);
    var cls = "item" + (reservado ? " is-reservado" : "") + (meu ? " is-meu" : "");

    var acao = meu
      ? '<button class="item__acao" type="button" data-liberar="' + esc(i.id) + '" aria-label="Liberar ' + esc(i.nome) + '">Liberar</button>'
      : reservado
        ? '<span class="item__acao" aria-label="Já reservado">Reservado</span>'
        : '<button class="item__acao" type="button" data-reservar="' + esc(i.id) + '" aria-label="Reservar ' + esc(i.nome) + '">Reservar</button>';

    return '<li class="' + cls + '" data-id="' + esc(i.id) + '">' +
      '<span class="item__info">' +
        '<span class="item__nome">' + esc(i.nome) + "</span>" +
        '<span class="item__cat">' + esc(i.categoria) + "</span>" +
      "</span>" +
      acao +
      "</li>";
  }

  function atualizaProgresso() {
    var total = itens.length;
    var feitos = itens.filter(function (i) { return estaReservado(i.id); }).length;
    var pct = total ? Math.round((feitos / total) * 100) : 0;
    if (fill) fill.style.width = pct + "%";
    if (textoTot) textoTot.textContent = feitos + " de " + total + " reservados";
  }

  /* ---------------- ações ---------------- */

  lista.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;

    if (b.dataset.reservar) {
      var id = b.dataset.reservar;
      b.disabled = true;
      Store.reservar(id).then(function (r) {
        if (r && r.ok) {
          estado.reservas[id] = Store.nome === "firebase"
            ? { t: Date.now(), uid: window.ConvidadoAuth.uid() }
            : 1;
          desenha();
          var el = lista.querySelector('[data-id="' + id + '"]');
          if (el) { el.classList.add("pulso"); }
          var item = itens.find(function (i) { return i.id === id; });
          mostrarConfirmacao(item ? item.nome : "");
        } else {
          recarrega();
          aviso(r && r.motivo === "ocupado"
            ? "Esse presente acabou de ser reservado por outra pessoa."
            : r && r.erro || "Não foi possível reservar agora. Tente novamente.");
        }
      });
      return;
    }

    if (b.dataset.liberar) {
      var id2 = b.dataset.liberar;
      b.disabled = true;
      Store.liberar(id2).then(function (r) {
        if (!r || !r.ok) {
          recarrega();
          aviso("Não foi possível cancelar neste aparelho. Tente pelo painel dos noivos.");
          return;
        }
        delete estado.reservas[id2];
        desenha();
        aviso("Reserva cancelada. O presente está livre novamente.");
      });
    }
  });

  function aviso(msg) {
    if (window.__toast) window.__toast(msg);
  }

  /* ---------------- carga ---------------- */

  function recarrega() {
    return Store.buscar().then(function (r) {
      estado.reservas = r || {};
      desenha();
    });
  }

  chipMeus.addEventListener("click", function () {
    estado.filtro = estado.filtro === "meus" ? "todos" : "meus";
    chipMeus.setAttribute("aria-pressed", estado.filtro === "meus" ? "true" : "false");
    chipLivres.setAttribute("aria-pressed", "false");
    desenha();
  });

  chipLivres.addEventListener("click", function () {
    estado.filtro = estado.filtro === "livres" ? "todos" : "livres";
    chipLivres.setAttribute("aria-pressed", estado.filtro === "livres" ? "true" : "false");
    chipMeus.setAttribute("aria-pressed", "false");
    desenha();
  });

  /* ---------------- confirmação em destaque ---------------- */

  var confirmacaoTimer = null;

  function mostrarConfirmacao(nomeItem) {
    var caixa = document.getElementById("confirmacaoPresente");
    if (!caixa) return;
    var nome = document.getElementById("confirmacaoItem");
    if (nome) nome.textContent = nomeItem ? "“" + nomeItem + "”" : "";
    caixa.hidden = false;
    clearTimeout(confirmacaoTimer);
    confirmacaoTimer = setTimeout(esconderConfirmacao, 12000);
    caixa.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function esconderConfirmacao() {
    var caixa = document.getElementById("confirmacaoPresente");
    if (caixa) caixa.hidden = true;
    clearTimeout(confirmacaoTimer);
  }

  (function ligarConfirmacao() {
    var fechar = document.getElementById("fecharConfirmacao");
    if (fechar) fechar.addEventListener("click", esconderConfirmacao);
  })();

  /* ---------------- sorteio com roleta (do Kenji & Duda) ---------------- */

  var caixaSorteio = function () { return document.getElementById("sorteio"); };
  var btnSortear = document.getElementById("btnSortear");

  function mostrarSorteio(html, classe) {
    var caixa = caixaSorteio();
    if (!caixa) return;
    caixa.innerHTML = html;
    caixa.classList.add("tem-resultado");
    caixa.classList.remove("sorteio--rolando");
    if (classe) caixa.classList.add(classe);
  }

  function sortear() {
    if (!btnSortear || !caixaSorteio()) return;

    var livres = itens.filter(function (i) { return !estaReservado(i.id); });

    if (!livres.length) {
      mostrarSorteio(
        '<span class="sorteio__rotulo">Todos reservados</span>' +
        '<span class="sorteio__item sorteio__item--fim">A lista já está completa — que alegria!</span>'
      );
      btnSortear.disabled = true;
      return;
    }

    btnSortear.setAttribute("aria-busy", "true");
    esconderConfirmacao();

    // escolhe AGORA o que vai sair; a roleta só gira e pousa nesse item
    var candidatoInicial = livres[Math.floor(Math.random() * livres.length)];

    var caixa = caixaSorteio();
    caixa.classList.remove("tem-resultado");
    caixa.innerHTML =
      '<span class="sorteio__rotulo">Sorteando…</span>' +
      '<span class="sorteio__item" id="sorteioAtual">—</span>';
    caixa.classList.add("tem-resultado", "sorteio--rolando");

    var atual = document.getElementById("sorteioAtual");

    var soltar = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var giros = [70, 70, 70, 70, 80, 80, 90, 100, 110, 125, 145, 170, 200, 240, 290];

    var passo = function (i) {
      if (i >= giros.length) return Promise.resolve();
      if (atual) {
        atual.textContent = (i === giros.length - 1)
          ? candidatoInicial.nome
          : livres[Math.floor(Math.random() * livres.length)].nome;
      }
      return soltar(giros[i]).then(function () { return passo(i + 1); });
    };

    passo(0).then(function () {
      // reserva; se alguém tomar no meio do caminho, tenta outro livre
      var tentar = function (n) {
        if (n > 6) return Promise.resolve(null);
        var livreAgora = itens.filter(function (i) { return !estaReservado(i.id); });
        if (!livreAgora.length) return Promise.resolve("acabou");

        var aindaLivre = livreAgora.some(function (i) { return i.id === candidatoInicial.id; });
        var candidato = (n === 1 && aindaLivre)
          ? candidatoInicial
          : livreAgora[Math.floor(Math.random() * livreAgora.length)];

        return Store.reservar(candidato.id).then(function (r) {
          if (r && r.ok) {
            estado.reservas[candidato.id] = Store.nome === "firebase"
              ? { t: Date.now(), uid: window.ConvidadoAuth.uid() }
              : 1;
            return candidato;
          }
          return recarrega().then(function () { return tentar(n + 1); });
        });
      };

      return tentar(1).then(function (escolhido) {
        btnSortear.removeAttribute("aria-busy");

        if (escolhido === "acabou") {
          mostrarSorteio(
            '<span class="sorteio__rotulo">Todos reservados</span>' +
            '<span class="sorteio__item sorteio__item--fim">A lista acabou de ficar completa!</span>'
          );
          btnSortear.disabled = true;
          return;
        }
        if (!escolhido) return;

        mostrarSorteio(
          '<span class="sorteio__rotulo">O seu presente é</span>' +
          '<span class="sorteio__item">' + esc(escolhido.nome) + '</span>' +
          '<span class="sorteio__cat">' + esc(escolhido.categoria) + ' · reservado no seu nome</span>'
        );

        desenha();
        btnSortear.innerHTML = '<svg aria-hidden="true"><use href="#i-presente"/></svg> Sortear outro';
        mostrarConfirmacao(escolhido.nome);
      });
    });
  }

  if (btnSortear) btnSortear.addEventListener("click", sortear);

  montaFiltros();
  recarrega();
  Store.aoMudar(function (r) { estado.reservas = r || {}; desenha(); });
})();
