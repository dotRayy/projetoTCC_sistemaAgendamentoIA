const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'beautiful_beauties'
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('Erro ao ligar à base de dados MySQL:', err);
    } else {
        console.log('Ligação à base de dados MySQL estabelecida com sucesso!');
        connection.release();
    }
});

// ==========================================
// ROTA 1: CADASTRO DE NOVO CLIENTE
// ==========================================
app.post('/api/cadastro', async (req, res) => {
    const { nome, telefone, email, senha } = req.body;

    try {
        const saltRounds = 10;
        const senhaCriptografada = await bcrypt.hash(senha, saltRounds);

        const sql = 'INSERT INTO clientes (nome, telefone, email, senha) VALUES (?, ?, ?, ?)';

        db.query(sql, [nome, telefone, email, senhaCriptografada], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(400).json({ erro: 'Este e-mail já está cadastrado.' });
                }
                console.error('Erro no banco de dados:', err);
                return res.status(500).json({ erro: 'Erro interno ao salvar no banco.' });
            }

            res.status(201).json({ mensagem: 'Conta criada com sucesso!' });
        });
    } catch (erroGeral) {
        console.error('Erro na criptografia:', erroGeral);
        res.status(500).json({ erro: 'Erro no servidor.' });
    }
});

// ==========================================
// ROTA 2: LOGIN DA CLIENTE
// ==========================================
app.post('/api/login', (req, res) => {
    const { email, senha } = req.body;
    const sql = 'SELECT * FROM clientes WHERE email = ?';

    db.query(sql, [email], async (err, resultados) => {
        if (err) {
            console.error('Erro na base de dados:', err);
            return res.status(500).json({ erro: 'Erro interno do servidor.' });
        }

        if (resultados.length === 0) {
            return res.status(401).json({ erro: 'E-mail ou palavra-passe incorretos.' });
        }

        const cliente = resultados[0];

        try {
            const senhaValida = await bcrypt.compare(senha, cliente.senha);

            if (!senhaValida) {
                return res.status(401).json({ erro: 'E-mail ou palavra-passe incorretos.' });
            }

            res.status(200).json({
                mensagem: 'Login efetuado com sucesso!',
                utilizador: {
                    id: cliente.id,
                    nome: cliente.nome
                }
            });

        } catch (erroBcrypt) {
            console.error('Erro ao verificar palavra-passe:', erroBcrypt);
            res.status(500).json({ erro: 'Erro no servidor.' });
        }
    });
});

// ==========================================
// ROTA 3: CRIAR NOVO AGENDAMENTO (INTELIGENTE)
// ==========================================
app.post('/api/agendamentos', (req, res) => {
    const { data, horario, id_cliente, id_profissional, tipo_servico } = req.body;

    const finalizarAgendamento = (profIdFinal) => {
        const sqlInsert = 'INSERT INTO agendamentos (data, horario, id_cliente, id_profissional, tipo_servico) VALUES (?, ?, ?, ?, ?)';
        db.query(sqlInsert, [data, horario, id_cliente, profIdFinal, tipo_servico], (err, result) => {
            if (err) {
                console.error('Erro ao guardar agendamento:', err);
                return res.status(500).json({ erro: 'Erro ao registar o horário na base de dados.' });
            }
            res.status(201).json({ mensagem: 'O seu horário foi agendado com sucesso!' });
        });
    };

    if (id_profissional === 'qualquer') {
        const sqlBuscaProfissional = `
            SELECT id FROM profissionais 
            WHERE id NOT IN (
                SELECT id_profissional FROM agendamentos 
                WHERE data = ? AND horario = ? AND id_profissional IS NOT NULL
            ) 
            LIMIT 1
        `;

        db.query(sqlBuscaProfissional, [data, horario], (err, resultados) => {
            if (err) {
                console.error('Erro na busca de disponibilidade:', err);
                return res.status(500).json({ erro: 'Erro ao verificar profissionais disponíveis.' });
            }

            if (resultados.length === 0) {
                return res.status(409).json({ erro: 'Infelizmente, todos os nossos profissionais estão ocupados neste horário. Por favor, escolha outro.' });
            }

            finalizarAgendamento(resultados[0].id);
        });
    } else {
        finalizarAgendamento(id_profissional);
    }
});

// ==========================================
// ROTA 4: LISTAR AGENDAMENTOS DO CLIENTE
// ==========================================
app.get('/api/agendamentos/:clienteId', (req, res) => {
    const clienteId = req.params.clienteId;
    const sql = `
        SELECT a.id, a.data, a.horario, a.tipo_servico, p.nome AS nome_profissional 
        FROM agendamentos a 
        LEFT JOIN profissionais p ON a.id_profissional = p.id 
        WHERE a.id_cliente = ? 
        ORDER BY a.data ASC, a.horario ASC
    `;

    db.query(sql, [clienteId], (err, resultados) => {
        if (err) {
            console.error('Erro ao procurar agendamentos:', err);
            return res.status(500).json({ erro: 'Erro ao carregar a sua lista de horários.' });
        }
        res.status(200).json(resultados);
    });
});

// ==========================================
// ROTA 5: LISTAR PROFISSIONAIS
// ==========================================
app.get('/api/profissionais', (req, res) => {
    const sql = 'SELECT id, nome FROM profissionais';
    db.query(sql, (err, resultados) => {
        if (err) {
            console.error('Erro ao buscar profissionais:', err);
            return res.status(500).json({ erro: 'Erro ao carregar a lista de profissionais.' });
        }
        res.status(200).json(resultados);
    });
});

// ==========================================
// ROTA 6: CANCELAR AGENDAMENTO
// ==========================================
app.delete('/api/agendamentos/:id', (req, res) => {
    const agendamentoId = req.params.id;
    const sqlSelect = 'SELECT data FROM agendamentos WHERE id = ?';

    db.query(sqlSelect, [agendamentoId], (err, resultados) => {
        if (err || resultados.length === 0) return res.status(500).json({ erro: 'Agendamento não encontrado.' });

        const dataAgendamento = new Date(resultados[0].data);
        const hoje = new Date();
        const diferenca = dataAgendamento - hoje;
        const doisDiasEmMs = 2 * 24 * 60 * 60 * 1000;

        if (diferenca < doisDiasEmMs) {
            return res.status(403).json({ erro: 'Cancelamentos só são permitidos com 2 dias de antecedência.' });
        }

        const sqlDelete = 'DELETE FROM agendamentos WHERE id = ?';
        db.query(sqlDelete, [agendamentoId], (err, result) => {
            if (err) return res.status(500).json({ erro: 'Erro ao cancelar.' });
            res.status(200).json({ mensagem: 'Agendamento cancelado com sucesso!' });
        });
    });
});

// ==========================================
// ROTA: DESTACAR CALENDÁRIO
// ==========================================
app.get('/api/datas-agendadas/:clienteId', (req, res) => {
    const sql = 'SELECT DISTINCT data FROM agendamentos WHERE id_cliente = ?';
    db.query(sql, [req.params.clienteId], (err, resultados) => {
        if (err) return res.status(500).json({ erro: 'Erro ao buscar datas.' });
        res.status(200).json(resultados.map(r => r.data.toISOString().split('T')[0]));
    });
});

// ==========================================
// ROTA 7: BUSCAR UM AGENDAMENTO (PARA EDIÇÃO)
// ==========================================
app.get('/api/agendamento/:id', (req, res) => {
    const sql = 'SELECT * FROM agendamentos WHERE id = ?';
    db.query(sql, [req.params.id], (err, result) => {
        if (err) {
            console.error("Erro no BD:", err);
            return res.status(500).json({ erro: 'Erro interno' });
        }
        if (result.length === 0) {
            return res.status(404).json({ erro: 'Agendamento não encontrado' });
        }
        res.status(200).json(result[0]);
    });
});

// ==========================================
// ROTA 8: SALVAR A EDIÇÃO DO AGENDAMENTO (INTELIGENTE)
// ==========================================
app.put('/api/agendamentos/:id', (req, res) => {
    const { data, horario, id_profissional, tipo_servico } = req.body;
    const agendamentoId = req.params.id;

    const sqlCheck = 'SELECT data FROM agendamentos WHERE id = ?';
    db.query(sqlCheck, [agendamentoId], (err, result) => {
        if (err || result.length === 0) return res.status(404).json({ erro: 'Não encontrado.' });

        const dataAgendamento = new Date(result[0].data);
        if ((dataAgendamento - new Date()) < (2 * 24 * 60 * 60 * 1000)) {
            return res.status(403).json({ erro: 'Edições só são permitidas com 2 dias de antecedência.' });
        }

        const finalizarEdicao = (profIdFinal) => {
            const sqlUpdate = 'UPDATE agendamentos SET data=?, horario=?, id_profissional=?, tipo_servico=? WHERE id=?';
            db.query(sqlUpdate, [data, horario, profIdFinal, tipo_servico, agendamentoId], (err) => {
                if (err) return res.status(500).json({ erro: 'Erro ao atualizar.' });
                res.json({ mensagem: 'Agendamento atualizado com sucesso!' });
            });
        };

        if (id_profissional === 'qualquer') {
            const sqlBusca = `
                SELECT id FROM profissionais 
                WHERE id NOT IN (
                    SELECT id_profissional FROM agendamentos 
                    WHERE data = ? AND horario = ? AND id_profissional IS NOT NULL AND id != ?
                ) 
                LIMIT 1
            `;
            db.query(sqlBusca, [data, horario, agendamentoId], (err, resultados) => {
                if (err || resultados.length === 0) {
                    return res.status(409).json({ erro: 'Não há profissionais disponíveis para este novo horário.' });
                }
                finalizarEdicao(resultados[0].id);
            });
        } else {
            finalizarEdicao(id_profissional);
        }
    });
});

// ==========================================
// ROTA 9: CHAT COM A CONSULTORA VIRTUAL (GEMINI)
// ==========================================
app.post('/api/chat', (req, res) => {
    const { mensagem, clienteId } = req.body;

    if (!clienteId || !mensagem) {
        return res.status(400).json({ erro: 'Dados incompletos para o chat.' });
    }

    const sqlHistorico = `
        SELECT a.data, a.tipo_servico, p.nome as profissional 
        FROM agendamentos a 
        LEFT JOIN profissionais p ON a.id_profissional = p.id 
        WHERE a.id_cliente = ? 
        ORDER BY a.data DESC LIMIT 3
    `;

    db.query(sqlHistorico, [clienteId], async (err, resultados) => {
        if (err) {
            console.error('Erro ao buscar histórico para o chat:', err);
            return res.status(500).json({ erro: 'Erro interno no servidor.' });
        }

        let historicoTexto = "A cliente ainda não tem histórico de agendamentos.";
        if (resultados.length > 0) {
            historicoTexto = resultados.map(r => {
                const dataFormatada = new Date(r.data).toLocaleDateString('pt-BR');
                const prof = r.profissional ? r.profissional : 'Qualquer Profissional';
                return `${r.tipo_servico} com ${prof} em ${dataFormatada}`;
            }).join(' | ');
        }

        const promptSistema = `
            Você é a consultora virtual do salão de beleza Beautiful Beauties.
            Sua personalidade é educada, simpática e focada em beleza.
            REGRAS ABSOLUTAS:
            - Você NÃO pode fazer, cancelar ou alterar agendamentos. Apenas oriente a cliente a usar os botões do site.
            - Os serviços oferecidos são: Corte Feminino, Mechas/Iluminação, Alisamento/Progressiva, Manicure/Pedicure e Penteado/Maquiagem.
            - Histórico recente desta cliente: ${historicoTexto}.
            - Use o histórico dela para sugerir serviços complementares (ex: se fez mechas, sugira um tratamento ou corte).
            - Seja concisa, responda em no máximo 2 ou 3 parágrafos curtos.
            
            Mensagem da cliente: "${mensagem}"
        `;

        try {
            const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
            const result = await model.generateContent(promptSistema);
            const respostaIA = result.response.text();

            res.status(200).json({ resposta: respostaIA });
        } catch (erroIA) {
            console.error('Erro na API do Gemini:', erroIA);
            res.status(500).json({ erro: 'Desculpe, a consultora virtual está indisponível no momento. Tente novamente mais tarde.' });
        }
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor a correr na porta http://localhost:${PORT}`);
});
