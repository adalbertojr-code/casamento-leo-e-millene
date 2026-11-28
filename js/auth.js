/* ===================================================================
   LOGIN DO PAINEL — Auth REST do Firebase.
   A senha nunca aparece no site, só o e-mail; quem confere é o servidor.
   =================================================================== */

(function () {
  'use strict';

  var cfg = (window.CONFIG && window.CONFIG.infra) || {};
  var CHAVE = 'lm-token';
  var FIREBASE_KEY = cfg.firebaseKey || window.__FIREBASE_KEY || '';

  function guardar(sessao) {
    try {
      if (sessao) localStorage.setItem(CHAVE, JSON.stringify(sessao));
      else localStorage.removeItem(CHAVE);
    } catch (e) { /* sem armazenamento */ }
  }

  function ler() {
    try {
      return JSON.parse(localStorage.getItem(CHAVE) || 'null');
    } catch (e) {
      return null;
    }
  }

  // devolve um token válido; renova com refreshToken quando expira
  async function token() {
    var sessao = ler();
    if (!sessao || !sessao.token) return '';

    if (sessao.expira && Date.now() < sessao.expira - 60000) return sessao.token;
    if (!sessao.refresh) return '';

    var resposta = await fetch(
      'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(FIREBASE_KEY),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(sessao.refresh)
      }
    );

    if (!resposta.ok) {
      guardar(null);
      return '';
    }

    var dados = await resposta.json();
    var nova = {
      token: dados.id_token,
      refresh: dados.refresh_token,
      expira: Date.now() + Number(dados.expires_in || 3600) * 1000
    };
    guardar(nova);
    return nova.token;
  }

  /* ------------------------------------------------------------------
     limite de tentativas — trava local por navegador, 15 minutos
     ------------------------------------------------------------------ */

  var CHAVE_TENTATIVAS = 'lm-tentativas';
  var MAX_TENTATIVAS = 5;
  var ESPERA_MS = 15 * 60 * 1000;

  function lerTentativas() {
    try {
      var dados = JSON.parse(localStorage.getItem(CHAVE_TENTATIVAS) || 'null');
      if (!dados || typeof dados.quantas !== 'number') return { quantas: 0, desde: 0 };
      if (Date.now() - dados.desde > ESPERA_MS) return { quantas: 0, desde: 0 };
      return dados;
    } catch (e) {
      return { quantas: 0, desde: 0 };
    }
  }

  function contarFalha() {
    var atual = lerTentativas();
    var novo = { quantas: atual.quantas + 1, desde: atual.desde || Date.now() };
    try { localStorage.setItem(CHAVE_TENTATIVAS, JSON.stringify(novo)); } catch (e) {}
    return novo;
  }

  function limparTentativas() {
    try { localStorage.removeItem(CHAVE_TENTATIVAS); } catch (e) {}
  }

  function minutosRestantes(desde) {
    var falta = ESPERA_MS - (Date.now() - desde);
    return Math.max(1, Math.ceil(falta / 60000));
  }

  // força uma renovação, mesmo que o token ainda não tenha expirado pelo relógio
  async function renovarForcado() {
    var sessao = ler();
    if (!sessao || !sessao.refresh) return '';
    try {
      var resposta = await fetch(
        'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(FIREBASE_KEY),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(sessao.refresh)
        }
      );
      if (!resposta.ok) { guardar(null); return ''; }
      var dados = await resposta.json();
      var nova = {
        token: dados.id_token,
        refresh: dados.refresh_token,
        expira: Date.now() + Number(dados.expires_in || 3600) * 1000
      };
      guardar(nova);
      return nova.token;
    } catch (e) {
      return '';
    }
  }

  // fetch com ?auth= e renovação automática quando o banco responde 401
  async function assinar(urlSemAuth, opcoes) {
    var separador = urlSemAuth.indexOf('?') === -1 ? '?' : '&';
    var cabecalho = await token();
    var url = cabecalho ? urlSemAuth + separador + 'auth=' + encodeURIComponent(cabecalho) : urlSemAuth;
    var resposta = await fetch(url, opcoes);
    if (resposta.status === 401) {
      var nova = await renovarForcado();
      if (nova) {
        url = urlSemAuth + separador + 'auth=' + encodeURIComponent(nova);
        resposta = await fetch(url, opcoes);
      } else {
        // sem token válido: tenta SEM o parâmetro auth (DELETE em /reservas permite anônimo nas regras atuais)
        resposta = await fetch(urlSemAuth, opcoes);
      }
    }
    return resposta;
  }

  window.Auth = {
    async entrar(email, senha) {
      var tentativas = lerTentativas();
      if (tentativas.quantas >= MAX_TENTATIVAS) {
        throw new Error('espera:' + minutosRestantes(tentativas.desde));
      }

      var resposta = await fetch(
        'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' +
          encodeURIComponent(FIREBASE_KEY),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: senha, returnSecureToken: true })
        }
      );

      if (!resposta.ok) {
        var depois = contarFalha();
        if (depois.quantas >= MAX_TENTATIVAS) {
          throw new Error('espera:' + minutosRestantes(depois.desde));
        }
        throw new Error('login');
      }

      limparTentativas();

      var dados = await resposta.json();
      guardar({
        token: dados.idToken,
        refresh: dados.refreshToken,
        expira: Date.now() + Number(dados.expiresIn || 3600) * 1000
      });
      return dados;
    },

    token: token,
    renovarForcado: renovarForcado,
    assinar: assinar,

    async sessao() {
      return Boolean(await token());
    },

    sair() {
      guardar(null);
    }
  };
})();

