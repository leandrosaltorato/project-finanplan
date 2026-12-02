require("dotenv").config();
require("./firebase/firebaseAdmin");

const express = require("express");
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cors());
const {
  garantirCategoriasPadrao,
} = require("./src/services/categoriasPadrao.services");

const inicializacao = garantirCategoriasPadrao();

app.use(async (req, res, next) => {
  try {
    await inicializacao;
    next();
  } catch (error) {
    console.error("Erro ao inicializar categorias:", error);

    res.status(500).json({
      erro: "Erro ao inicializar o sistema",
    });
  }
});

app.use("/lembretes", require("./src/routes/lembretes.routes"));

app.use("/previsaosaldo", require("./src/routes/previsaosaldo.routes"));
app.use("/categoria", require("./src/routes/categoria.routes"));
app.use("/transacoes", require("./src/routes/transacoes.routes"));
app.use("/usuarioscontroles", require("./src/routes/usuarioscontroles.routes"));
app.use("/controle", require("./src/routes/controle.routes"));
app.use("/usuarios", require("./src/routes/usuarios.routes"));
app.use("/cupons", require("./src/routes/cupons.routes"));
app.use("/administradores", require("./src/routes/administradores.routes"));
app.use("/metas", require("./src/routes/metas.routes"));
app.use("/config", require("./src/routes/config.routes"));
app.use("/orcamentos", require("./src/routes/orcamentos.routes"));
app.use("/chat", require("./src/routes/chat.routes"));

app.get("/", (req, res) => {
  res.status(200).json({
    mensagem: "FinanPlan API está online!",
  });
});

module.exports = app;
