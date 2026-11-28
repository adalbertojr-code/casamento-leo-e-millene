/* ===================================================================
   RSVP — confirmação de presença.
   Grava no Realtime Database quando o banco está ligado; sempre guarda
   no aparelho para o convidado poder editar em vez de confirmar duas vezes.
   =================================================================== */

(function () {
  'use strict';

  var cfg = (window.CONFIG && window.CONFIG.infra) || { modo: 'local' };
  var FIREBASE_KEY = cfg.firebaseKey || window.__FIREBASE_KEY || '';
  var nuvem = cfg.modo === 'firebase' && cfg.firebaseUrl && FIREBASE_KEY;

  var CHAVE_RSVP = 'casamento-leo-millene:rsvp';
  var CHAVE_CONVIDADO = 'casamento-leo-millene:convidado';

  function idConvidado() {
    var id = null;
    try { id = localStorage.getItem(CHAVE_CONVIDADO); } catch (e) {}
    if (!id) {
      id = 'c-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      try { localStorage.setItem(CHAVE_CONVIDADO, id); } catch (e) {}
    }
    return id;
  }

  var convidado = idConvidado();

  function urlBase() {
    return String(cfg.firebaseUrl || '').replace(/\/+$/, '');
  }

  function guardarLocal(dados) {
    try { localStorage.setItem(CHAVE_RSVP, JSON.stringify(dados)); } catch (e) {}
  }

  function lerLocal() {
    try { return JSON.parse(localStorage.getItem(CHAVE_RSVP) || 'null'); }
    catch (e) { return null; }
  }

  async function enviar(dados) {
    var registro = Object.assign({}, dados, {
      id: convidado,
      quando: new Date().toISOString()
    });

    if (nuvem) {
      var token = window.Auth ? await window.Auth.token() : '';
      var endereco = urlBase() + '/rsvp/' + encodeURIComponent(convidado) + '.json';
      if (token) endereco += '?auth=' + encodeURIComponent(token);

      var resposta = await fetch(endereco, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registro)
      });
      if (!resposta.ok) {
        throw new Error('Não foi possível enviar agora (' + resposta.status + ')');
      }
    }

    guardarLocal(registro);
    return registro;
  }

  async function listar() {
    if (!nuvem) {
      var local = lerLocal();
      return local ? [local] : [];
    }

    var token = window.Auth ? await window.Auth.token() : '';
    var endereco = urlBase() + '/rsvp.json' + (token ? '?auth=' + encodeURIComponent(token) : '');

    var resposta = await fetch(endereco, { cache: 'no-store' });

    if (resposta.status === 401 || resposta.status === 403) {
      throw new Error('entre com a conta dos noivos para ver as confirmações');
    }
    if (!resposta.ok) throw new Error('Não foi possível ler as confirmações (' + resposta.status + ')');

    var dados = (await resposta.json()) || {};
    return Object.keys(dados).map(function (id) {
      return Object.assign({ id: id }, dados[id]);
    });
  }

  async function apagar(id) {
    var token = window.Auth ? await window.Auth.token() : '';
    var resposta = await fetch(
      urlBase() + '/rsvp/' + encodeURIComponent(id) + '.json' + (token ? '?auth=' + encodeURIComponent(token) : ''),
      { method: 'DELETE' }
    );
    if (!resposta.ok) throw new Error('o banco respondeu ' + resposta.status);
  }

  // a resposta guardada só vale se ainda existir no banco: os noivos
  // podem ter apagado pelo painel, e aí o convidado precisa responder de novo
  async function confirmarNoBanco(anterior) {
    if (!nuvem || !anterior) return;

    try {
      var resposta = await fetch(
        urlBase() + '/rsvp/' + encodeURIComponent(convidado) + '.json',
        { cache: 'no-store' }
      );
      if (!resposta.ok) return;

      var atual = await resposta.json();
      if (atual) return;

      try { localStorage.removeItem(CHAVE_RSVP); } catch (e) {}
    } catch (e) { /* sem rede: mantém o que estava na tela */ }
  }

  window.Rsvp = {
    enviar: enviar,
    listar: listar,
    apagar: apagar,
    lerLocal: lerLocal,
    confirmarNoBanco: confirmarNoBanco
  };
})();
