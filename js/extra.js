/* ============================================================
   Restante: reveal, menu, confirmação de presença, ligações
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function toast(msg, ms) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("is-on"); }, ms || 3600);
  }
  window.__toast = toast;

  /* ---------------- abertura ---------------- */

  function ligaAbertura() {
    var abertura = $("#abertura");
    var entrar = $("#btnEntrar");
    if (!abertura) return;

    function sair() {
      abertura.classList.add("is-saindo");
      window.setTimeout(function () { abertura.remove(); }, 1000);
    }

    if (entrar) entrar.addEventListener("click", sair);
  }

  /* ---------------- reveal ---------------- */

  function ligaReveal() {
    var alvos = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      alvos.forEach(function (a) { a.classList.add("is-in"); });
      return;
    }
    /* limiar 0: blocos mais altos que a tela nunca chegariam a 8% visiveis
       e ficariam presos invisiveis (igual ao Kenji & Duda) */
    var obs = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var irmaos = Array.prototype.filter.call(el.parentNode.children, function (n) {
          return n.classList && n.classList.contains("reveal");
        });
        var indice = Math.max(irmaos.indexOf(el), 0);
        el.style.setProperty("--atraso", Math.min(indice * 90, 450) + "ms");
        el.classList.add("is-in");
        obs.unobserve(el);
      });
    }, { rootMargin: "0px 0px -24% 0px", threshold: 0 });

    alvos.forEach(function (a) { obs.observe(a); });
  }

  /* ---------------- menu mobile ---------------- */

  function ligaMenu() {
    var btn = $("#menuBtn");
    var nav = $("#nav");
    if (!btn || !nav) return;

    function estado(aberto) {
      nav.classList.toggle("is-aberto", aberto);
      btn.setAttribute("aria-expanded", aberto ? "true" : "false");
      btn.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
      document.body.style.overflow = aberto ? "hidden" : "";
    }

    btn.addEventListener("click", function () {
      estado(!nav.classList.contains("is-aberto"));
    });

    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") estado(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-aberto")) estado(false);
    });
  }

  /* ---------------- confirmação de presença ---------------- */

  var CHAVE_RSVP = "casamento-leo-millene:rsvp";

  function salvaLocal(dados) {
    try { localStorage.setItem(CHAVE_RSVP, JSON.stringify(dados)); } catch (e) {}
  }

  function leLocal() {
    try { return JSON.parse(localStorage.getItem(CHAVE_RSVP) || "null"); }
    catch (e) { return null; }
  }

  function ligaForm() {
    var form = $("#formConfirmacao");
    if (!form) return;

    var campos = $("#formCampos");
    var ok = $("#formOk");
    var tituloOk = $("#formOkTitulo");
    var textoOk = $("#formOkTexto");

    var anterior = leLocal();
    if (anterior) {
      preenche(anterior);
      mostraOk(anterior);
    }

    function preenche(d) {
      var nome = $("#nome");
      var tel = $("#telefone");
      var recado = $("#recado");
      if (nome) nome.value = d.nome || "";
      if (tel) tel.value = d.telefone || "";
      if (recado) recado.value = d.recado || "";
      ["Casamento", "Cha"].forEach(function (evento) {
        var vai = d["vai" + evento] || (evento === "Casamento" ? "sim" : "nao");
        $$('input[name="vai' + evento + '"]').forEach(function (r) { r.checked = r.value === vai; });
        var acomp = $("#acompanhantes" + evento);
        if (acomp) acomp.value = d["acompanhantes" + evento] || 0;
      });
      atualizaAcompanhantes();
    }

    function mostraOk(d) {
      campos.style.display = "none";
      ok.classList.add("is-on");
      var casamento = d.vaiCasamento === "sim";
      var cha = d.vaiCha === "sim";
      tituloOk.textContent = casamento && cha ? "Presença confirmada nos dois encontros!" : casamento ? "Presença confirmada no casamento!" : cha ? "Presença confirmada no chá!" : "Obrigado por avisar";
      textoOk.textContent = casamento || cha ? "Que alegria celebrar com você." : "A gente entende. Se mudar de ideia, é só editar a resposta.";
    }

    function atualizaAcompanhantes() {
      ["Casamento", "Cha"].forEach(function (evento) {
        var escolha = $("input[name=vai" + evento + "]:checked");
        var campo = $("#campoAcompanhantes" + evento);
        if (campo) campo.style.display = escolha && escolha.value === "sim" ? "" : "none";
      });
    }

    $$('input[name="vaiCasamento"], input[name="vaiCha"]').forEach(function (r) {
      r.addEventListener("change", atualizaAcompanhantes);
    });
    atualizaAcompanhantes();

    $("#btnReenviar").addEventListener("click", function () {
      ok.classList.remove("is-on");
      campos.style.display = "";
      $("#nome").focus();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var nome = ($("#nome").value || "").trim();
      if (nome.length < 3) {
        toast("Escreva seu nome completo, por favor.");
        $("#nome").focus();
        return;
      }

      var dados = {
        nome: nome,
        telefone: ($("#telefone").value || "").trim(),
        vaiCasamento: (form.querySelector('input[name="vaiCasamento"]:checked') || {}).value || "nao",
        acompanhantesCasamento: dados_num("#acompanhantesCasamento"),
        vaiCha: (form.querySelector('input[name="vaiCha"]:checked') || {}).value || "nao",
        acompanhantesCha: dados_num("#acompanhantesCha"),
        recado: ($("#recado").value || "").trim(),
        quando: new Date().toISOString()
      };

      salvaLocal(dados);
      mostraOk(dados);

      var n = String(CFG.whatsapp || "").replace(/\D/g, "");
      if (n && (dados.vaiCasamento === "sim" || dados.vaiCha === "sim")) {
        enviarWhats(n, dados);
      } else {
        toast("Resposta salva. Obrigado por avisar.");
      }

      // grava no banco do casamento; o painel dos noivos lê daqui
      if (window.Rsvp) {
        window.Rsvp.enviar(dados).catch(function (erro) {
          console.warn("RSVP não enviado ao banco:", erro && erro.message);
        });
      }
    });

    function dados_num(sel) {
      var v = parseInt(($(sel) || {}).value, 10);
      return isNaN(v) || v < 0 ? 0 : Math.min(v, Number(CFG.rsvpMaxAcompanhantes) || 10);
    }

    function enviarWhats(numero, d) {
      var linhas = [
        "Confirmacao - Casamento Leo e Millene",
        "Nome: " + d.nome,
        "Casamento: " + (d.vaiCasamento === "sim" ? "Sim (" + d.acompanhantesCasamento + " acompanhante(s))" : "Nao vou poder"),
        "Cha de panela: " + (d.vaiCha === "sim" ? "Sim (" + d.acompanhantesCha + " acompanhante(s))" : "Nao vou poder")
      ];
      if (d.telefone) linhas.push("WhatsApp: " + d.telefone);
      if (d.recado) linhas.push("Recado: " + d.recado);

      var url = "https://wa.me/" + numero + "?text=" + encodeURIComponent(linhas.join("\n"));
      window.open(url, "_blank", "noopener");
      toast("Abrindo o WhatsApp para enviar sua confirmacao.");
    }
  }

  /* ---------------- arranque ---------------- */

  document.addEventListener("DOMContentLoaded", function () {
    ligaAbertura();
    ligaReveal();
    ligaMenu();
    ligaForm();
  });
})();
