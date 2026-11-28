/* ===================================================================
   PAINEL DOS NOIVOS — dados reais do Realtime Database.
   Mostra quem confirmou e quais presentes já foram reservados.
   =================================================================== */

(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  var cfg = (window.CONFIG && window.CONFIG.infra) || {};
  var FIREBASE_KEY = cfg.firebaseKey || window.__FIREBASE_KEY || '';
  var ligado = cfg.modo === 'firebase' && cfg.firebaseUrl && FIREBASE_KEY;

  function urlBase() {
    return String(cfg.firebaseUrl || '').replace(/\/+$/, '');
  }

  /* ---------------- abas ---------------- */

  function ligarAbas() {
    var abas = Array.prototype.slice.call(document.querySelectorAll('.painel-aba'));

    abas.forEach(function (aba) {
      aba.addEventListener('click', function () {
        var rsvpAtivo = aba.dataset.aba === 'rsvp';
        abas.forEach(function (x) {
          x.classList.toggle('is-ativa', x === aba);
          x.setAttribute('aria-selected', x === aba ? 'true' : 'false');
        });
        $('#blocoRsvp').hidden = !rsvpAtivo;
        $('#blocoPresentes').hidden = rsvpAtivo;
      });
    });
  }

  /* ---------------- montagem das tabelas ---------------- */

  function dataCurta(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: '2-digit',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function montarRsvp(lista) {
    var corpo = $('#corpoRsvp');
    var vazio = $('#vazioRsvp');

    var confirmados = lista.filter(function (r) { return r.vaiCasamento === 'sim' || r.vaiCha === 'sim'; });
    var naoVao = lista.filter(function (r) { return !(r.vaiCasamento === 'sim' || r.vaiCha === 'sim'); });
    var ordenado = confirmados.concat(naoVao).sort(function (a, b) {
      return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
    });

    var pessoasCasamento = lista.reduce(function (n, r) {
      return n + (r.vaiCasamento === 'sim' ? 1 + (Number(r.acompanhantesCasamento) || 0) : 0);
    }, 0);
    var pessoasCha = lista.reduce(function (n, r) {
      return n + (r.vaiCha === 'sim' ? 1 + (Number(r.acompanhantesCha) || 0) : 0);
    }, 0);

    $('#numConfirmados').textContent = confirmados.length;
    $('#numPessoas').textContent = Math.max(pessoasCasamento, pessoasCha);
    $('#numNaoVao').textContent = naoVao.length;

    if (!ordenado.length) {
      corpo.innerHTML = '';
      vazio.hidden = false;
      return;
    }

    vazio.hidden = true;

    corpo.innerHTML = ordenado.map(function (r) {
      var vai = r.vaiCasamento === 'sim' || r.vaiCha === 'sim';
      var selo = vai
        ? '<span class="painel-selo painel-selo--sim">Sim</span>'
        : '<span class="painel-selo painel-selo--nao">Não</span>';

      var eventos = [];
      if (r.vaiCasamento === 'sim') eventos.push('Casamento +' + (Number(r.acompanhantesCasamento) || 0));
      if (r.vaiCha === 'sim') eventos.push('Chá +' + (Number(r.acompanhantesCha) || 0));

      return '<tr>' +
        '<td>' + esc(r.nome) + '</td>' +
        '<td>' + selo + '<br><small>' + esc(eventos.join(' · ') || '—') + '</small></td>' +
        '<td>' + esc(String((Number(r.acompanhantesCasamento) || 0) + (Number(r.acompanhantesCha) || 0))) + '</td>' +
        '<td>' + esc(r.telefone || '—') + '</td>' +
        '<td>' + esc(r.recado || '—') + '</td>' +
        '<td>' + esc(dataCurta(r.quando)) + '</td>' +
        '<td><button class="painel-apagar" type="button" data-apagar="' + esc(r.id) + '" ' +
          'data-nome="' + esc(r.nome) + '" title="Apagar esta resposta">&times;</button></td>' +
        '</tr>';
    }).join('');
  }

  function montarPresentes(reservas) {
    var corpo = $('#corpoPresentes');
    var vazio = $('#vazioPresentes');

    var ids = Object.keys(reservas || {}).filter(function (id) {
      return !!reservas[id] && reservas[id].livre !== true;
    });
    $('#numPresentes').textContent = ids.length;

    if (!ids.length) {
      corpo.innerHTML = '';
      vazio.hidden = false;
      return;
    }

    vazio.hidden = true;

    var mapa = {};
    (window.CONFIG.presentes || []).forEach(function (i) { mapa[i.id] = i; });

    corpo.innerHTML = ids.map(function (id) {
      var item = mapa[id] || { nome: id, categoria: '—' };
      var quando = reservas[id] && reservas[id].t ? dataCurta(reservas[id].t) : '—';

      return '<tr>' +
        '<td>' + esc(item.nome) + '</td>' +
        '<td>' + esc(item.categoria) + '</td>' +
        '<td>' + esc(quando) + '</td>' +
        '<td><button class="painel-apagar" type="button" data-liberar="' + esc(id) + '" ' +
          'data-nome="' + esc(item.nome) + '" title="Liberar este presente">&times;</button></td>' +
        '</tr>';
    }).join('');
  }

  /* ---------------- carga ---------------- */

  async function carregar() {
    var botao = $('#btnAtualizar');
    if (botao) botao.setAttribute('aria-busy', 'true');

    var resultados = await Promise.allSettled([
      window.Rsvp.listar(),
      window.Reservas.buscar()
    ]);

    if (resultados[0].status === 'fulfilled') {
      montarRsvp(resultados[0].value || []);
    } else {
      montarRsvp([]);
      console.warn('RSVP:', resultados[0].reason && resultados[0].reason.message);
    }

    if (resultados[1].status === 'fulfilled') {
      montarPresentes(resultados[1].value || {});
    } else {
      montarPresentes({});
      console.warn('Presentes:', resultados[1].reason && resultados[1].reason.message);
    }

    $('#ultimaAtualizacao').textContent = 'Atualizado às ' +
      new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    if (botao) botao.removeAttribute('aria-busy');
  }

  /* ---------------- login ---------------- */

  function mostrarPainel() {
    $('#painelLogin').hidden = true;
    $('#painelConteudo').hidden = false;
    carregar();
  }

  function ligarLogin() {
    var form = $('#formLogin');

    form.addEventListener('submit', async function (evento) {
      evento.preventDefault();

      var email = ($('#email').value || '').trim();
      var senha = $('#senha').value;
      var erro = $('#erroSenha');

      erro.parentNode.classList.remove('campo--erro');

      var botao = form.querySelector('button[type="submit"]');
      botao.setAttribute('aria-busy', 'true');

      try {
        await window.Auth.entrar(email, senha);
        mostrarPainel();
      } catch (falha) {
        var espera = String(falha.message || '').match(/^espera:(\d+)$/);
        erro.textContent = espera
          ? 'Muitas tentativas. Tente de novo em ' + espera[1] + ' minutos.'
          : 'E-mail ou senha incorretos.';
        erro.parentNode.classList.add('campo--erro');
      } finally {
        botao.removeAttribute('aria-busy');
      }
    });
  }

  /* ---------------- apagar / liberar ---------------- */

  function ligarApagar() {
    $('#corpoRsvp').addEventListener('click', async function (evento) {
      var botao = evento.target.closest('[data-apagar]');
      if (!botao) return;

      var nome = botao.dataset.nome || 'este convidado';
      if (!confirm('Apagar a resposta de ' + nome + '? Isso não pode ser desfeito.')) return;

      botao.disabled = true;
      try {
        await window.Rsvp.apagar(botao.dataset.apagar);
        await carregar();
      } catch (erro) {
        botao.disabled = false;
        alert('Não foi possível apagar: ' + erro.message);
      }
    });

    $('#corpoPresentes').addEventListener('click', async function (evento) {
      var botao = evento.target.closest('[data-liberar]');
      if (!botao) return;

      var nome = botao.dataset.nome || 'este presente';
      if (!confirm('Liberar "' + nome + '"? Ele volta para a lista e pode ser escolhido de novo.')) return;

      var url = urlBase() + '/reservas/' + encodeURIComponent(botao.dataset.liberar) + '.json';

      botao.disabled = true;
      try {
        // Remover o nó da reserva de verdade. Um registro { livre: true }
        // continua sendo considerado reservado pela lista pública.
        var resposta = await window.Auth.assinar(url, { method: 'DELETE' });
        if (resposta.status === 401) {
          var erro401 = '';
          try {
            var corpo401 = await resposta.clone().json();
            erro401 = String(corpo401 && corpo401.error || '').toLowerCase();
          } catch (ignorado) {}
          if (erro401.indexOf('permission') !== -1) {
            throw new Error('o Firebase recusou a exclusão. As regras precisam permitir escrita do UID dos noivos em /reservas.');
          }
          // Token expirado ou inválido: pede novo login.
          window.Auth.sair();
          alert('Sua sessão expirou. Faça login de novo e tente liberar novamente.');
          location.reload();
          return;
        }
        if (!resposta.ok) {
          var detalhe = '';
          try {
            var erroBanco = await resposta.json();
            detalhe = erroBanco && erroBanco.error ? ': ' + erroBanco.error : '';
          } catch (ignorado) {}
          throw new Error('o banco respondeu ' + resposta.status + detalhe);
        }
        await carregar();
      } catch (erro) {
        botao.disabled = false;
        alert('Não foi possível liberar: ' + erro.message);
      }
    });
  }

  /* ---------------- início ---------------- */

  function iniciar() {
    ligarAbas();
    ligarLogin();
    ligarApagar();

    $('#btnAtualizar').addEventListener('click', carregar);

    $('#btnSair').addEventListener('click', function () {
      window.Auth.sair();
      location.reload();
    });

    if (!ligado) {
      $('#painelAvisoTexto').textContent =
        'O banco de dados ainda não está ligado. Siga o passo a passo do LEIA-ME.md e preencha js/config.js.';
      return;
    }

    window.Auth.sessao().then(function (temSessao) {
      if (temSessao) mostrarPainel();
      else $('#painelLogin').hidden = false;
    });
  }

  iniciar();

})();

