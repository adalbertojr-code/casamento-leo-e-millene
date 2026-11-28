(function () {
  "use strict";

  var rsvp = [
    { id: "1", nome: "Ana Paula", vai: "sim", acompanhantes: 1, telefone: "(47) 99999-1234", recado: "Estamos muito felizes!" },
    { id: "2", nome: "Carlos e Beatriz", vai: "sim", acompanhantes: 0, telefone: "(47) 98888-4567", recado: "Contem conosco." },
    { id: "3", nome: "Marina Souza", vai: "nao", acompanhantes: 0, telefone: "—", recado: "Obrigado pelo convite!" }
  ];

  var presentes = [
    { id: "1", nome: "Jogo de pratos", categoria: "Cozinha", quando: "hoje" },
    { id: "2", nome: "Kit de toalhas", categoria: "Banheiro", quando: "ontem" },
    { id: "3", nome: "Jogo de lençol", categoria: "Quarto", quando: "12/06/2026" }
  ];

  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); };

  function renderRsvp() {
    var corpo = $("#corpoRsvp");
    $("#numConfirmados").textContent = rsvp.filter(function (x) { return x.vai === "sim"; }).length;
    $("#numNaoVao").textContent = rsvp.filter(function (x) { return x.vai !== "sim"; }).length;
    $("#numPessoas").textContent = rsvp.reduce(function (n, x) { return n + (x.vai === "sim" ? 1 + Number(x.acompanhantes || 0) : 0); }, 0);
    $("#vazioRsvp").hidden = rsvp.length > 0;
    corpo.innerHTML = rsvp.map(function (x) {
      var classe = x.vai === "sim" ? "sim" : "nao";
      var rotulo = x.vai === "sim" ? "Sim" : "Não";
      return '<tr><td>' + esc(x.nome) + '</td><td><span class="painel-selo painel-selo--' + classe + '">' + rotulo + '</span></td><td>' + esc(x.acompanhantes) + '</td><td>' + esc(x.telefone) + '</td><td>' + esc(x.recado) + '</td><td><button class="painel-apagar" type="button" data-rsvp="' + x.id + '" aria-label="Apagar ' + esc(x.nome) + '">&times;</button></td></tr>';
    }).join("");
  }

  function renderPresentes() {
    var corpo = $("#corpoPresentes");
    $("#numPresentes").textContent = presentes.length;
    $("#vazioPresentes").hidden = presentes.length > 0;
    corpo.innerHTML = presentes.map(function (x) {
      return '<tr><td>' + esc(x.nome) + '</td><td>' + esc(x.categoria) + '</td><td>' + esc(x.quando) + '</td><td><button class="painel-apagar" type="button" data-presente="' + x.id + '" aria-label="Liberar ' + esc(x.nome) + '">&times;</button></td></tr>';
    }).join("");
  }

  function atualizar() {
    renderRsvp();
    renderPresentes();
    $("#ultimaAtualizacao").textContent = "Atualizado agora";
  }

  document.querySelectorAll(".painel-aba").forEach(function (aba) {
    aba.addEventListener("click", function () {
      var rsvpAtivo = aba.dataset.aba === "rsvp";
      document.querySelectorAll(".painel-aba").forEach(function (x) { x.classList.toggle("is-ativa", x === aba); x.setAttribute("aria-selected", x === aba ? "true" : "false"); });
      $("#blocoRsvp").hidden = !rsvpAtivo;
      $("#blocoPresentes").hidden = rsvpAtivo;
    });
  });

  $("#btnAtualizar").addEventListener("click", atualizar);
  $("#btnSair").addEventListener("click", function () { window.location.href = "index.html"; });

  $("#corpoRsvp").addEventListener("click", function (e) {
    var b = e.target.closest("[data-rsvp]");
    if (!b) return;
    rsvp = rsvp.filter(function (x) { return x.id !== b.dataset.rsvp; });
    atualizar();
  });

  $("#corpoPresentes").addEventListener("click", function (e) {
    var b = e.target.closest("[data-presente]");
    if (!b) return;
    presentes = presentes.filter(function (x) { return x.id !== b.dataset.presente; });
    atualizar();
  });

  atualizar();
})();
