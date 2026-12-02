(function () {
  "use strict";

  const API_URL = "https://backend-finanplan.vercel.app/chat/mensagem";
  const MAX_HISTORICO = 20;
  const MAX_CONVERSAS = 30;
  const TIMEOUT_MS = 30000;
  const CHAVE_CONVERSAS = "finanbot:conversas";
  const CHAVE_UI = "finanbot:ui";
  const BOAS_VINDAS =
    "Olá! Eu sou o FinanBot, seu assistente financeiro. Como posso ajudar hoje?";

  const CLASSES = {
    base: "mensagem",
    usuario: "mensagem-usuario",
    bot: "mensagem-bot",
    primeira: "primeira",
    digitando: "digitando",
    erro: "mensagem-erro",
  };

  if (document.getElementById("fb-widget")) return;

  if (!document.querySelector('link[href*="Material+Icons"]')) {
    const icones = document.createElement("link");
    icones.rel = "stylesheet";
    icones.href = "https://fonts.googleapis.com/icon?family=Material+Icons";
    document.head.appendChild(icones);
  }

  const widget = document.createElement("div");
  widget.className = "fb-widget";
  widget.id = "fb-widget";
  widget.innerHTML = `
    <section
      class="chat-card"
      id="chat-card"
      role="dialog"
      aria-label="Assistente Financeiro"
      aria-hidden="true"
    >
      <div class="chat-topo">
        <div class="chat-avatar-bot">
          <span class="material-icons">smart_toy</span>
        </div>
        <div class="chat-topo-info">
          <h2>FinanBot</h2>
          <p><span class="status-ponto"></span> Online</p>
        </div>
        <div class="chat-topo-acoes">
          <button type="button" class="btn-icone" id="btn-historico"
            aria-label="Histórico de conversas" aria-pressed="false"
            title="Histórico">
            <span class="material-icons">history</span>
          </button>
          <button type="button" class="btn-icone" id="btn-nova-conversa"
            aria-label="Nova conversa" title="Nova conversa">
            <span class="material-icons">add_comment</span>
          </button>
          <button type="button" class="btn-icone" id="btn-fechar-chat"
            aria-label="Fechar chat" title="Fechar">
            <span class="material-icons">close</span>
          </button>
        </div>
      </div>

      <div class="chat-historico" id="chat-historico">
        <div class="historico-topo">
          <strong>Conversas</strong>
          <button type="button" class="historico-nova" id="btn-historico-nova">
            <span class="material-icons">add</span> Nova conversa
          </button>
        </div>
        <div class="historico-lista" id="historico-lista"></div>
      </div>

      <div class="chat-mensagens" id="chat-mensagens" aria-live="polite"></div>

      <div class="chat-sugestoes" id="chat-sugestoes">
        <button type="button" class="sugestao">Como dividir meu salário?</button>
        <button type="button" class="sugestao">Dicas para economizar</button>
        <button type="button" class="sugestao">Como criar uma meta?</button>
      </div>

      <form class="chat-form" id="chat-form" autocomplete="off">
        <input
          type="text"
          id="chat-input"
          placeholder="Digite sua mensagem..."
          aria-label="Mensagem"
          maxlength="500"
        />
        <button class="btn-enviar" id="btn-enviar" type="submit" aria-label="Enviar">
          <span class="material-icons">send</span>
        </button>
      </form>
    </section>

    <button type="button" class="fb-fab" id="fb-fab"
      aria-label="Abrir assistente financeiro" aria-expanded="false">
      <span class="fb-fab-icone">
        <span class="material-icons fb-fab-abrir">smart_toy</span>
        <span class="material-icons fb-fab-fechar">close</span>
      </span>
      <span class="fb-fab-texto">Assistente</span>
    </button>
  `;
  document.body.appendChild(widget);

  const painel = widget.querySelector("#chat-card");
  const fab = widget.querySelector("#fb-fab");
  const botaoFechar = widget.querySelector("#btn-fechar-chat");
  const lista = widget.querySelector("#chat-mensagens");
  const form = widget.querySelector("#chat-form");
  const campo = widget.querySelector("#chat-input");
  const botaoEnviar = widget.querySelector("#btn-enviar");
  const sugestoes = widget.querySelector("#chat-sugestoes");
  const botaoNova = widget.querySelector("#btn-nova-conversa");
  const botaoHistorico = widget.querySelector("#btn-historico");
  const botaoHistoricoNova = widget.querySelector("#btn-historico-nova");
  const listaHistorico = widget.querySelector("#historico-lista");

  let atual = null;
  let enviando = false;
  let conversa = 0;
  let ultimoPapel = null;

  const hora = () =>
    new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });

  function novoRegistro(papel, texto, extra) {
    return { papel, texto, extra: extra || "", hora: hora(), lido: false };
  }

  function criarConversa() {
    return {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      titulo: "",
      criadaEm: Date.now(),
      atualizadaEm: Date.now(),
      historico: [],
      mensagens: [novoRegistro("bot", BOAS_VINDAS)],
    };
  }

  const temMensagemUsuario = (c) => c.mensagens.some((m) => m.papel === "usuario");

  /* ---------- armazenamento ---------- */

  function lerConversas() {
    try {
      const dados = JSON.parse(localStorage.getItem(CHAVE_CONVERSAS));
      return Array.isArray(dados)
        ? dados.filter((c) => c && c.id && Array.isArray(c.mensagens))
        : [];
    } catch {
      return [];
    }
  }

  function gravarConversas(conversas) {
    try {
      localStorage.setItem(CHAVE_CONVERSAS, JSON.stringify(conversas));
    } catch {}
  }

  function persistir(c) {
    if (!temMensagemUsuario(c)) return;
    c.atualizadaEm = Date.now();
    const outras = lerConversas().filter((x) => x.id !== c.id);
    outras.unshift(c);
    gravarConversas(outras.slice(0, MAX_CONVERSAS));
  }

  function salvarUi() {
    try {
      sessionStorage.setItem(
        CHAVE_UI,
        JSON.stringify({
          aberto: widget.classList.contains("aberto"),
          conversaId: atual ? atual.id : null,
        }),
      );
    } catch {}
  }

  function carregarUi() {
    try {
      return JSON.parse(sessionStorage.getItem(CHAVE_UI));
    } catch {
      return null;
    }
  }

  /* ---------- abrir / fechar widget ---------- */

  function abrir() {
    widget.classList.add("aberto");
    painel.setAttribute("aria-hidden", "false");
    fab.setAttribute("aria-expanded", "true");
    fab.setAttribute("aria-label", "Fechar assistente financeiro");
    setTimeout(() => campo.focus(), 200);
    lista.scrollTop = lista.scrollHeight;
    salvarUi();
  }

  function fechar() {
    widget.classList.remove("aberto");
    painel.setAttribute("aria-hidden", "true");
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-label", "Abrir assistente financeiro");
    fab.focus();
    salvarUi();
  }

  const alternar = () =>
    widget.classList.contains("aberto") ? fechar() : abrir();

  fab.addEventListener("click", alternar);
  botaoFechar.addEventListener("click", fechar);
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && widget.classList.contains("aberto")) fechar();
  });

  /* ---------- mensagens ---------- */

  function preencherTexto(el, texto) {
    const limpo = texto.replace(/^[ \t]*[*-][ \t]+/gm, "• ");
    limpo.split(/(\*\*[^*\n]+\*\*)/g).forEach((parte) => {
      if (!parte) return;
      if (/^\*\*[^*\n]+\*\*$/.test(parte)) {
        const forte = document.createElement("strong");
        forte.textContent = parte.slice(2, -2);
        el.appendChild(forte);
      } else {
        el.appendChild(document.createTextNode(parte));
      }
    });
  }

  function adicionarDia() {
    const dia = document.createElement("div");
    dia.className = "chat-dia";
    dia.textContent = "Hoje";
    lista.appendChild(dia);
  }

  function adicionar(papel, texto, extra, restaurado) {
    const registro = restaurado || novoRegistro(papel, texto, extra);

    const bolha = document.createElement("div");
    const primeira = papel !== ultimoPapel;
    bolha.className = [
      CLASSES.base,
      papel === "usuario" ? CLASSES.usuario : CLASSES.bot,
      primeira ? CLASSES.primeira : "",
      registro.extra,
    ]
      .filter(Boolean)
      .join(" ");
    ultimoPapel = papel;

    const conteudo = document.createElement("span");
    conteudo.className = "mensagem-texto";
    if (papel === "usuario") conteudo.textContent = texto;
    else preencherTexto(conteudo, texto);
    bolha.appendChild(conteudo);

    const info = document.createElement("span");
    info.className = "mensagem-hora";
    info.textContent = registro.hora;
    if (papel === "usuario") {
      const check = document.createElement("span");
      check.className = registro.lido
        ? "mensagem-check lido"
        : "mensagem-check";
      check.textContent = "✓";
      info.appendChild(check);
      bolha.check = check;
    }
    bolha.appendChild(info);
    bolha.registro = registro;

    lista.appendChild(bolha);
    lista.scrollTop = lista.scrollHeight;

    if (!restaurado) {
      atual.mensagens.push(registro);
      persistir(atual);
    }
    return bolha;
  }

  function adicionarDigitando() {
    const bolha = document.createElement("div");
    bolha.className = [
      CLASSES.base,
      CLASSES.bot,
      ultimoPapel !== "bot" ? CLASSES.primeira : "",
      CLASSES.digitando,
    ]
      .filter(Boolean)
      .join(" ");
    bolha.setAttribute("aria-label", "Digitando");
    for (let i = 0; i < 3; i += 1)
      bolha.appendChild(document.createElement("span"));
    lista.appendChild(bolha);
    lista.scrollTop = lista.scrollHeight;
    return bolha;
  }

  async function pedirResposta(mensagem, historico) {
    const controle = new AbortController();
    const timer = setTimeout(() => controle.abort(), TIMEOUT_MS);
    try {
      const resposta = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mensagem,
          historico: historico.slice(-MAX_HISTORICO),
        }),
        signal: controle.signal,
      });
      let dados = null;
      try {
        dados = await resposta.json();
      } catch {}
      if (!resposta.ok)
        throw new Error(
          dados?.mensagem || "Não foi possível falar com o assistente.",
        );
      return dados?.resposta || "";
    } catch (erro) {
      if (erro.name === "AbortError")
        throw new Error("O assistente demorou para responder. Tente de novo.");
      if (erro instanceof TypeError)
        throw new Error("Não foi possível conectar ao servidor.");
      throw erro;
    } finally {
      clearTimeout(timer);
    }
  }

  function atualizarSugestoes() {
    sugestoes.style.display = temMensagemUsuario(atual) ? "none" : "";
  }

  async function enviar(texto) {
    texto = texto.trim();
    if (!texto || enviando) return;

    const minha = conversa;
    const alvo = atual;
    enviando = true;
    botaoEnviar.disabled = true;
    campo.value = "";

    if (!alvo.titulo)
      alvo.titulo = texto.length > 40 ? texto.slice(0, 40).trimEnd() + "…" : texto;

    const minhaBolha = adicionar("usuario", texto);
    atualizarSugestoes();
    const digitando = adicionarDigitando();

    try {
      const resposta = await pedirResposta(texto, alvo.historico);
      const textoBot = resposta || "Não consegui responder agora.";
      minhaBolha.registro.lido = true;
      alvo.historico.push(
        { role: "user", content: texto },
        { role: "assistant", content: resposta },
      );

      if (minha !== conversa) {
        // O usuário trocou de conversa enquanto esperava: guarda a resposta
        // na conversa de origem sem mexer na tela atual.
        alvo.mensagens.push(novoRegistro("bot", textoBot));
        if (lerConversas().some((c) => c.id === alvo.id)) persistir(alvo);
        return;
      }

      digitando.remove();
      minhaBolha.check.className = "mensagem-check lido";
      adicionar("bot", textoBot);
    } catch (erro) {
      if (minha !== conversa) return;
      digitando.remove();
      adicionar("bot", erro.message, CLASSES.erro);
    } finally {
      if (minha === conversa) {
        enviando = false;
        botaoEnviar.disabled = false;
        if (widget.classList.contains("aberto")) campo.focus();
      }
    }
  }

  /* ---------- trocar de conversa ---------- */

  function mostrar(c, fecharHistorico = true) {
    conversa += 1;
    atual = c;
    enviando = false;
    botaoEnviar.disabled = false;
    ultimoPapel = null;
    lista.innerHTML = "";
    campo.value = "";
    adicionarDia();
    c.mensagens.forEach((m) => adicionar(m.papel, m.texto, m.extra, m));
    atualizarSugestoes();
    if (fecharHistorico) esconderHistorico();
    lista.scrollTop = lista.scrollHeight;
    salvarUi();
  }

  function novaConversa() {
    mostrar(criarConversa());
    if (widget.classList.contains("aberto")) campo.focus();
  }

  /* ---------- histórico ---------- */

  function rotuloData(ts) {
    const d = new Date(ts);
    const inicioDia = (x) =>
      new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const dias = Math.round((inicioDia(new Date()) - inicioDia(d)) / 86400000);
    const h = d.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    if (dias === 0) return "Hoje, " + h;
    if (dias === 1) return "Ontem, " + h;
    return d.toLocaleDateString("pt-BR");
  }

  function renderHistorico() {
    const itens = lerConversas().sort((a, b) => b.atualizadaEm - a.atualizadaEm);
    listaHistorico.textContent = "";

    if (!itens.length) {
      const vazio = document.createElement("p");
      vazio.className = "historico-vazio";
      vazio.textContent = "Nenhuma conversa salva ainda.";
      listaHistorico.appendChild(vazio);
      return;
    }

    itens.forEach((c) => {
      const item = document.createElement("div");
      item.className =
        "historico-item" + (atual && c.id === atual.id ? " ativo" : "");
      item.dataset.id = c.id;
      item.tabIndex = 0;
      item.setAttribute("role", "button");

      const icone = document.createElement("span");
      icone.className = "material-icons";
      icone.textContent = "chat_bubble_outline";

      const info = document.createElement("div");
      info.className = "historico-info";
      const titulo = document.createElement("span");
      titulo.className = "historico-titulo";
      titulo.textContent = c.titulo || "Nova conversa";
      const data = document.createElement("span");
      data.className = "historico-data";
      data.textContent = rotuloData(c.atualizadaEm);
      info.append(titulo, data);

      const excluir = document.createElement("button");
      excluir.type = "button";
      excluir.className = "historico-excluir";
      excluir.setAttribute("aria-label", "Excluir conversa");
      excluir.title = "Excluir";
      const lixo = document.createElement("span");
      lixo.className = "material-icons";
      lixo.textContent = "delete_outline";
      excluir.appendChild(lixo);

      item.append(icone, info, excluir);
      listaHistorico.appendChild(item);
    });
  }

  function mostrarHistorico() {
    renderHistorico();
    painel.classList.add("ver-historico");
    botaoHistorico.setAttribute("aria-pressed", "true");
  }

  function esconderHistorico() {
    painel.classList.remove("ver-historico");
    botaoHistorico.setAttribute("aria-pressed", "false");
  }

  function alternarHistorico() {
    if (painel.classList.contains("ver-historico")) {
      esconderHistorico();
      campo.focus();
    } else {
      mostrarHistorico();
    }
  }

  function excluirConversa(id) {
    if (!window.confirm("Excluir esta conversa?")) return;
    gravarConversas(lerConversas().filter((c) => c.id !== id));
    if (atual && atual.id === id) mostrar(criarConversa(), false);
    renderHistorico();
  }

  function abrirConversa(id) {
    const c = lerConversas().find((x) => x.id === id);
    if (c) mostrar(c);
    if (widget.classList.contains("aberto")) campo.focus();
  }

  listaHistorico.addEventListener("click", (ev) => {
    const item = ev.target.closest(".historico-item");
    if (!item) return;
    if (ev.target.closest(".historico-excluir")) excluirConversa(item.dataset.id);
    else abrirConversa(item.dataset.id);
  });

  listaHistorico.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" || ev.target.closest(".historico-excluir")) return;
    const item = ev.target.closest(".historico-item");
    if (item) abrirConversa(item.dataset.id);
  });

  botaoHistorico.addEventListener("click", alternarHistorico);
  botaoHistoricoNova.addEventListener("click", novaConversa);

  /* ---------- eventos do formulário ---------- */

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    enviar(campo.value);
  });

  sugestoes.addEventListener("click", (ev) => {
    const botao = ev.target.closest(".sugestao");
    if (botao) enviar(botao.textContent);
  });

  botaoNova.addEventListener("click", novaConversa);


  const ui = carregarUi();
  const salva = ui && ui.conversaId
    ? lerConversas().find((c) => c.id === ui.conversaId)
    : null;

  mostrar(salva || criarConversa());

  if (ui && ui.aberto) {
    widget.classList.add("aberto");
    painel.setAttribute("aria-hidden", "false");
    fab.setAttribute("aria-expanded", "true");
    fab.setAttribute("aria-label", "Fechar assistente financeiro");
    lista.scrollTop = lista.scrollHeight;
    salvarUi();
  }
})();