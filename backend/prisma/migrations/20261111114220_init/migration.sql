-- CreateEnum
CREATE TYPE "CARGOS" AS ENUM ('ADMIN');

-- CreateEnum
CREATE TYPE "TRANSACOES" AS ENUM ('ENTRADA', 'SAIDA');

-- CreateEnum
CREATE TYPE "TIPO_CATEGORIA" AS ENUM ('ALIMENTACAO', 'LAZER', 'EDUCACAO', 'TRANSPORTE', 'SAUDE', 'OUTROS');

-- CreateEnum
CREATE TYPE "STATUS_PREVISAO" AS ENUM ('POSITIVO', 'NEGATIVO');

-- CreateEnum
CREATE TYPE "TIPO_LEMBRETE" AS ENUM ('CONTA', 'META', 'INTERACAO');

-- CreateEnum
CREATE TYPE "STATUS_LEMBRETE" AS ENUM ('PENDENTE', 'ENVIADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "Usuarios" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "senha" TEXT,
    "email" TEXT NOT NULL,
    "Telefone" TEXT,
    "firebaseUid" TEXT,

    CONSTRAINT "Usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Administradores" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "cargo" "CARGOS" NOT NULL,
    "telefone" TEXT NOT NULL,

    CONSTRAINT "Administradores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Controle" (
    "id" SERIAL NOT NULL,
    "saldo" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Controle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UsuariosControles" (
    "id" SERIAL NOT NULL,
    "usuariosId" INTEGER NOT NULL,
    "controleId" INTEGER NOT NULL,

    CONSTRAINT "UsuariosControles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transacoes" (
    "id" SERIAL NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL,
    "tipo" "TRANSACOES" NOT NULL,
    "descricao" TEXT NOT NULL,
    "controleId" INTEGER NOT NULL,
    "categoriaId" INTEGER NOT NULL,
    "autoCategoria" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Transacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Categoria" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TIPO_CATEGORIA" NOT NULL,
    "cor" TEXT NOT NULL,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Orcamento" (
    "id" SERIAL NOT NULL,
    "limite" DOUBLE PRECISION NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "categoriaId" INTEGER NOT NULL,
    "controleId" INTEGER NOT NULL,

    CONSTRAINT "Orcamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrevisaoSaldo" (
    "id" SERIAL NOT NULL,
    "dataCalculo" TIMESTAMP(3) NOT NULL,
    "saldo" DOUBLE PRECISION NOT NULL,
    "status" "STATUS_PREVISAO" NOT NULL,
    "planoIA" JSONB,
    "controleId" INTEGER NOT NULL,

    CONSTRAINT "PrevisaoSaldo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lembretes" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "mensagem" TEXT NOT NULL,
    "dataEnvio" TIMESTAMP(3) NOT NULL,
    "visto" BOOLEAN NOT NULL DEFAULT false,
    "tipo" "TIPO_LEMBRETE" NOT NULL,
    "status" "STATUS_LEMBRETE" NOT NULL DEFAULT 'PENDENTE',
    "usuarioId" INTEGER NOT NULL,
    "controleId" INTEGER NOT NULL,

    CONSTRAINT "Lembretes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Meta" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "icone" TEXT NOT NULL DEFAULT 'flag',
    "valorAtual" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "valorAlvo" DOUBLE PRECISION NOT NULL,
    "dataLimite" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "controleId" INTEGER NOT NULL,

    CONSTRAINT "Meta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuarios_email_key" ON "Usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuarios_firebaseUid_key" ON "Usuarios"("firebaseUid");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_nome_key" ON "Categoria"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "Orcamento_controleId_categoriaId_key" ON "Orcamento"("controleId", "categoriaId");

-- AddForeignKey
ALTER TABLE "UsuariosControles" ADD CONSTRAINT "UsuariosControles_usuariosId_fkey" FOREIGN KEY ("usuariosId") REFERENCES "Usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UsuariosControles" ADD CONSTRAINT "UsuariosControles_controleId_fkey" FOREIGN KEY ("controleId") REFERENCES "Controle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transacoes" ADD CONSTRAINT "Transacoes_controleId_fkey" FOREIGN KEY ("controleId") REFERENCES "Controle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transacoes" ADD CONSTRAINT "Transacoes_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_controleId_fkey" FOREIGN KEY ("controleId") REFERENCES "Controle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrevisaoSaldo" ADD CONSTRAINT "PrevisaoSaldo_controleId_fkey" FOREIGN KEY ("controleId") REFERENCES "Controle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lembretes" ADD CONSTRAINT "Lembretes_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lembretes" ADD CONSTRAINT "Lembretes_controleId_fkey" FOREIGN KEY ("controleId") REFERENCES "Controle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meta" ADD CONSTRAINT "Meta_controleId_fkey" FOREIGN KEY ("controleId") REFERENCES "Controle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
