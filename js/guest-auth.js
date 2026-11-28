/* Identidade anônima dos convidados para reservar e cancelar os próprios itens. */
(function () {
  "use strict";

  var cfg = (window.CONFIG && window.CONFIG.infra) || {};
  var API_KEY = cfg.firebaseKey || window.__FIREBASE_KEY || "";
  var STORAGE_KEY = "lm-guest-session";

  function ler() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
    catch (e) { return null; }
  }

  function guardar(sessao) {
    try {
      if (sessao) localStorage.setItem(STORAGE_KEY, JSON.stringify(sessao));
      else localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function salvarResposta(dados) {
    return {
      token: dados.id_token || dados.idToken,
      refresh: dados.refresh_token || dados.refreshToken,
      uid: dados.user_id || dados.localId,
      expira: Date.now() + Number(dados.expires_in || dados.expiresIn || 3600) * 1000
    };
  }

  async function criar() {
    var resposta = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + encodeURIComponent(API_KEY),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnSecureToken: true })
      }
    );
    var dados = await resposta.json();
    if (!resposta.ok) {
      var codigo = dados && dados.error && dados.error.message || "";
      if (codigo === "OPERATION_NOT_ALLOWED") {
        throw new Error("Ative o provedor Anônimo em Firebase Authentication para habilitar reservas.");
      }
      throw new Error("Não foi possível iniciar a identidade do convidado (" + resposta.status + ").");
    }
    var sessao = salvarResposta(dados);
    guardar(sessao);
    return sessao;
  }

  async function renovar(sessao) {
    var resposta = await fetch(
      "https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(API_KEY),
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(sessao.refresh)
      }
    );
    if (!resposta.ok) throw new Error("Não foi possível renovar a identidade do convidado.");
    var nova = salvarResposta(await resposta.json());
    if (!nova.uid) nova.uid = sessao.uid;
    guardar(nova);
    return nova;
  }

  async function sessao(forcarRenovacao) {
    var atual = ler();
    if (atual && atual.token && !forcarRenovacao && Date.now() < atual.expira - 60000) return atual;
    if (atual && atual.refresh) return renovar(atual);
    return criar();
  }

  function comToken(url, token) {
    var separador = url.indexOf("?") === -1 ? "?" : "&";
    return url + separador + "auth=" + encodeURIComponent(token);
  }

  async function assinar(url, opcoes) {
    var atual = await sessao();
    var resposta = await fetch(comToken(url, atual.token), opcoes);
    if (resposta.status !== 401) return resposta;

    try {
      var nova = await sessao(true);
      return await fetch(comToken(url, nova.token), opcoes);
    } catch (e) {
      return resposta;
    }
  }

  window.ConvidadoAuth = {
    sessao: sessao,
    assinar: assinar,
    uid: function () {
      var atual = ler();
      return atual && atual.uid || "";
    }
  };
})();
