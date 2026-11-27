import {
  GoogleAuthProvider,
  signInWithPopup,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import { auth } from "../firebase.js";

const API_URL = "https://backend-finanplan.vercel.app";

const cadastroForm = document.getElementById("cadastro-form");
const googleLogin = document.getElementById("google-login");

cadastroForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;
  const confirmarSenha = document.getElementById("confirmar-senha").value;

  if (!nome || !email || !senha || !confirmarSenha) {
    alert("Preencha todos os campos.");
    return;
  }

  if (senha !== confirmarSenha) {
    alert("As senhas não coincidem.");
    return;
  }

  const botao = document.getElementById("botao-entrar");

  botao.disabled = true;
  botao.textContent = "Criando conta...";

  try {
    const resposta = await fetch(`${API_URL}/usuarios/cadastrar`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nome, email, senha }),
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      alert(dados.erro || "Não foi possível criar a conta.");
      return;
    }

    alert("Conta criada com sucesso! Faça login para continuar.");
    window.location.href = "index.html";
  } catch (error) {
    console.error("Erro no cadastro:", error);
    alert("Não foi possível conectar ao servidor.");
  } finally {
    botao.disabled = false;
    botao.textContent = "Criar conta";
  }
});

googleLogin.addEventListener("click", async (event) => {
  event.preventDefault();

  googleLogin.disabled = true;

  try {
    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account",
    });

    const resultado = await signInWithPopup(auth, provider);
    const usuario = resultado.user;
    const idToken = await usuario.getIdToken();

    const resposta = await fetch(`${API_URL}/usuarios/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.erro || "Erro ao entrar com Google");
    }

    localStorage.clear();

    localStorage.setItem("usuarioId", String(dados.usuario.id));
    localStorage.setItem("controleId", String(dados.controleId));
    localStorage.setItem(
      "nomeUsuario",
      dados.usuario.nome || usuario.displayName || "Usuário",
    );
    localStorage.setItem(
      "emailUsuario",
      dados.usuario.email || usuario.email || "",
    );
    localStorage.setItem("tipoLogin", "google");
    localStorage.setItem("fotoPerfil", usuario.photoURL || "");

    window.location.href = "dashboard.html";
  } catch (erro) {
    console.error("Erro no Google:", erro);

    if (erro.code !== "auth/popup-closed-by-user") {
      alert(erro.message || "Erro ao entrar com Google.");
    }
  } finally {
    googleLogin.disabled = false;
  }
});