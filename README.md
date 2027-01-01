# Beautiful Beauties — Sistema de Agendamento com IA

Plataforma web de gestão e agendamento para salões de beleza, com assistente virtual baseado no Google Gemini. Projeto de Trabalho de Conclusão de Curso (TCC) do curso de Análise e Desenvolvimento de Sistemas da FAETERJ Rio (2026), desenvolvido por [Rayan Duarte Borges](https://github.com/dotRayy).

## Visão geral

O sistema centraliza a rotina de um salão de beleza: clientes se cadastram, consultam serviços e profissionais e agendam horários; a plataforma aplica regras de negócio para evitar conflitos e usa um assistente virtual para responder dúvidas com base no histórico do cliente.

## Funcionalidades

- Cadastro e login de usuários
- Agendamento com regra de antecedência de 48 horas
- Alocação automática de profissionais/horários
- Proteção contra overbooking (conflitos de agenda)
- Assistente virtual (Google Gemini) em modo somente leitura (*read-only*), com acesso ao histórico do cliente para respostas contextualizadas

## Stack

- **Front-end:** HTML5, CSS3 e JavaScript (vanilla), com abordagem *mobile-first* — pasta `salao-frontend/`
- **Back-end:** Node.js com Express (API REST) — pasta `salao-backend/`
- **Banco de dados:** MySQL
- **IA:** Google Gemini (`@google/generative-ai`)
- **Outras bibliotecas do back-end:** `mysql2`, `cors`, `dotenv` e `nodemailer` (ver `salao-backend/package.json`)

## Arquitetura

```text
salao-frontend/   Interface web (HTML, CSS e JavaScript vanilla, mobile-first)
salao-backend/    API REST em Node.js/Express + integração com MySQL e Gemini
```

O front-end consome a API REST do back-end, que concentra as regras de agendamento, a persistência no MySQL e a comunicação com o assistente virtual.

## Como rodar

Pré-requisitos: Node.js e um servidor MySQL configurado para o projeto.

```bash
# entrar na pasta do back-end e instalar as dependências
cd salao-backend
npm install

# criar o arquivo de variáveis de ambiente a partir do exemplo
cp .env.example .env
# depois, edite o .env e preencha GEMINI_API_KEY com a sua chave do Google Gemini

# iniciar o servidor da API
node server.js
```

> A chave da API do Gemini é lida da variável de ambiente `GEMINI_API_KEY` (arquivo `.env`, carregado com `dotenv`). Nunca escreva a chave diretamente no código nem versione o `.env` — ele já está no `.gitignore`.
>
> Observação: o `package.json` do back-end ainda não define um script `start`; por isso o servidor é iniciado diretamente com `node server.js`.

## Contexto

Projeto desenvolvido como TCC de Análise e Desenvolvimento de Sistemas (ADS) na FAETERJ Rio, em 2026.

## Autor

**Rayan Duarte Borges** — [GitHub](https://github.com/dotRayy) · [LinkedIn](https://www.linkedin.com/in/rayan-borges-94918a208/)
