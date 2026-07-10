document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. MENU HAMBÚRGUER
    // ==========================================
    const nav = document.querySelector('nav');
    const menuToggle = document.querySelector('.menu-toggle');

    if (menuToggle && nav) {
        menuToggle.addEventListener('click', () => {
            nav.classList.toggle('open');
            menuToggle.classList.toggle('active');
        });
    }

    // ==========================================
    // 2. SLIDESHOW (index.html)
    // ==========================================
    let slideIndex = 0;
    const slides = document.getElementsByClassName("slide");

    if (slides.length > 0) {
        function showSlides() {
            for (let i = 0; i < slides.length; i++) {
                slides[i].classList.remove("active");
            }
            slideIndex++;
            if (slideIndex > slides.length) { slideIndex = 1; }

            slides[slideIndex - 1].classList.add("active");
            setTimeout(showSlides, 4000);
        }
        showSlides();
    }

    // ==========================================
    // 3. CONTROLE DE SESSÃO E LOGOUT
    // ==========================================
    const authBtn = document.getElementById("auth-btn");
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";

    if (authBtn) {
        if (isLoggedIn) {
            authBtn.textContent = "Sair";
            authBtn.href = "#";

            authBtn.addEventListener("click", (e) => {
                e.preventDefault();
                localStorage.removeItem("isLoggedIn");
                alert("Logout realizado com sucesso!");
                window.location.reload();
            });
        } else {
            authBtn.textContent = "Entre/Cadastre-se";
            authBtn.href = "login.html";
        }
    }

    // ==========================================
    // 4. EXIBIÇÃO DE CONTEÚDO PROTEGIDO
    // ==========================================
    const loggedInView = document.getElementById("logged-in-view");
    const loggedOutView = document.getElementById("logged-out-view");

    if (loggedInView && loggedOutView) {
        if (isLoggedIn) {
            loggedInView.classList.remove("hidden");
        } else {
            loggedOutView.classList.remove("hidden");
        }
    }

    // ==========================================
    // 5. AUTENTICAÇÃO (login.html)
    // ==========================================
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    if (loginForm && isLoggedIn) {
        window.location.href = "index.html";
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const senha = document.getElementById('login-password').value;

            try {
                const resposta = await fetch('http://localhost:3000/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, senha })
                });

                const dados = await resposta.json();

                if (resposta.ok) {
                    localStorage.setItem("isLoggedIn", "true");
                    localStorage.setItem("clienteId", dados.utilizador.id);
                    localStorage.setItem("clienteNome", dados.utilizador.nome);

                    alert(dados.mensagem);
                    window.location.href = "index.html";
                } else {
                    alert("Atenção: " + dados.erro);
                }
            } catch (erro) {
                console.error("Erro de ligação:", erro);
                alert("Erro ao contactar o servidor. Verifique se o Node.js está a rodar.");
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const nome = document.getElementById('reg-name').value;
            const telefone = document.getElementById('reg-phone').value;
            const email = document.getElementById('reg-email').value;
            const senha = document.getElementById('reg-password').value;

            try {
                const resposta = await fetch('http://localhost:3000/api/cadastro', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nome, telefone, email, senha })
                });

                const dados = await resposta.json();

                if (resposta.ok) {
                    alert(dados.mensagem);
                    switchTab('login');
                    registerForm.reset();
                } else {
                    alert("Atenção: " + dados.erro);
                }
            } catch (erro) {
                console.error("Erro de ligação:", erro);
                alert("Erro ao contactar o servidor. Verifique se o Node.js está a rodar.");
            }
        });
    }

    // ==========================================
    // 6. CALENDÁRIO DINÂMICO (agendamentos.html)
    // ==========================================
    const calendarGrid = document.getElementById("calendar-grid");

    if (calendarGrid) {
        const monthYear = document.getElementById("month-year");
        let currentDate = new Date();
        const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

        function renderCalendar(date) {
            calendarGrid.innerHTML = "";
            const month = date.getMonth();
            const year = date.getFullYear();

            monthYear.textContent = `${months[month]} ${year}`;

            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const today = new Date();

            for (let i = 1; i <= daysInMonth; i++) {
                const dayCell = document.createElement("div");
                dayCell.classList.add("calendar-day");
                dayCell.textContent = i;

                const mesFormatado = String(month + 1).padStart(2, '0');
                const diaFormatado = String(i).padStart(2, '0');
                const dataFormatada = `${year}-${mesFormatado}-${diaFormatado}`;

                dayCell.setAttribute("data-date", dataFormatada);

                if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
                    dayCell.classList.add("today");
                }
                calendarGrid.appendChild(dayCell);
            }

            marcarDiasNoCalendario();
        }

        async function marcarDiasNoCalendario() {
            const clienteId = localStorage.getItem("clienteId");
            if (!clienteId) return;

            try {
                const resposta = await fetch(`http://localhost:3000/api/datas-agendadas/${clienteId}`);
                if (!resposta.ok) throw new Error("Erro de comunicação com o servidor.");

                const datasAgendadas = await resposta.json();
                datasAgendadas.forEach(dataString => {
                    const celulaDia = document.querySelector(`.calendar-day[data-date="${dataString}"]`);
                    if (celulaDia) celulaDia.classList.add("dia-agendado-usuario");
                });
            } catch (erro) {
                console.error("Erro ao destacar dias no calendário:", erro);
            }
        }

        renderCalendar(currentDate);

        document.getElementById("prev-month").addEventListener("click", () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar(currentDate);
        });

        document.getElementById("next-month").addEventListener("click", () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar(currentDate);
        });
    }

    // ==========================================
    // 7. LISTAGEM DE AGENDAMENTOS DO USUÁRIO
    // ==========================================
    const agendamentosContainer = document.getElementById("meus-agendamentos-container");

    if (agendamentosContainer) {
        async function carregarMeusAgendamentos() {
            const clienteId = localStorage.getItem("clienteId");
            if (!clienteId) return;

            try {
                const resposta = await fetch(`http://localhost:3000/api/agendamentos/${clienteId}`);
                const agendamentos = await resposta.json();

                agendamentosContainer.innerHTML = "";

                if (agendamentos.length === 0) {
                    agendamentosContainer.innerHTML = "<p>Ainda não tem horários marcados.</p>";
                    return;
                }

                agendamentos.forEach(agend => {
                    const dataFormatada = agend.data ? agend.data.split('T')[0] : "Data inválida";
                    const horaFormatada = agend.horario ? agend.horario.substring(0, 5) : "--:--";
                    const nomeProf = agend.nome_profissional || "Qualquer Profissional";
                    const servico = agend.tipo_servico || "Serviço";

                    const card = document.createElement("div");
                    card.className = "appointment-card";
                    card.innerHTML = `
                        <div class="appointment-info">
                            <span class="appointment-date">${dataFormatada} - ${horaFormatada}</span>
                            <h4>${servico}</h4>
                            <p>Profissional: ${nomeProf}</p>
                        </div>
                        <div class="appointment-actions">
                            <button class="btn-action btn-edit" onclick="window.location.href='editarAgendamento.html?id=${agend.id}'">Editar</button>
                            <button class="btn-action btn-remove" onclick="cancelarAgendamento(${agend.id})">Cancelar</button>
                        </div>
                    `;
                    agendamentosContainer.appendChild(card);
                });
            } catch (erro) {
                console.error("Erro ao carregar agendamentos:", erro);
                agendamentosContainer.innerHTML = "<p>Erro ao carregar a sua lista. Tente novamente mais tarde.</p>";
            }
        }
        carregarMeusAgendamentos();
    }

    // ==========================================
    // 8. CRIAÇÃO DE NOVO AGENDAMENTO
    // ==========================================
    const agendamentoForm = document.getElementById("agendamento-form");

    if (agendamentoForm) {
        const inputData = document.getElementById("data-agendamento");
        const selectProfissional = document.getElementById("profissional");

        if (inputData) {
            const today = new Date().toISOString().split('T')[0];
            inputData.setAttribute('min', today);
        }

        async function carregarProfissionais() {
            try {
                const resposta = await fetch('http://localhost:3000/api/profissionais');
                const profissionais = await resposta.json();

                if (resposta.ok) {
                    profissionais.forEach(prof => {
                        const option = document.createElement('option');
                        option.value = prof.id;
                        option.textContent = prof.nome;
                        selectProfissional.appendChild(option);
                    });
                }
            } catch (erro) {
                console.error("Erro ao carregar profissionais:", erro);
            }
        }

        if (selectProfissional) carregarProfissionais();

        agendamentoForm.addEventListener("submit", async function (e) {
            e.preventDefault();
            const clienteId = localStorage.getItem("clienteId");

            if (!clienteId) {
                alert("Erro: Sessão expirada. Por favor, faça login novamente.");
                window.location.href = "login.html";
                return;
            }

            const servico = document.getElementById("servico").value;
            const profissional = document.getElementById("profissional").value;
            const dataAgendamento = document.getElementById("data-agendamento").value;
            const horaAgendamento = document.getElementById("hora-agendamento").value;

            try {
                const resposta = await fetch('http://localhost:3000/api/agendamentos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        data: dataAgendamento,
                        horario: horaAgendamento,
                        id_cliente: clienteId,
                        id_profissional: profissional,
                        tipo_servico: servico
                    })
                });

                const dados = await resposta.json();

                if (resposta.ok) {
                    alert(dados.mensagem);
                    window.location.href = "agendamentos.html";
                } else {
                    alert("Atenção: " + dados.erro);
                }
            } catch (erro) {
                console.error("Erro de ligação:", erro);
                alert("Erro ao comunicar com o servidor.");
            }
        });
    }

    // ==========================================
    // 9. EDIÇÃO DE AGENDAMENTO
    // ==========================================
    const editarForm = document.getElementById("editar-agendamento-form");

    if (editarForm) {
        const urlParams = new URLSearchParams(window.location.search);
        const idAgendamento = urlParams.get('id');

        async function preencherDadosAntigos() {
            try {
                const resProf = await fetch('http://localhost:3000/api/profissionais');
                const profissionais = await resProf.json();
                const selectProfissional = document.getElementById("profissional");

                profissionais.forEach(prof => {
                    const option = document.createElement('option');
                    option.value = prof.id;
                    option.textContent = prof.nome;
                    selectProfissional.appendChild(option);
                });

                const resposta = await fetch(`http://localhost:3000/api/agendamento/${idAgendamento}`);
                if (!resposta.ok) throw new Error("Erro na resposta do servidor");

                const agend = await resposta.json();
                document.getElementById("servico").value = agend.tipo_servico;
                document.getElementById("profissional").value = agend.id_profissional || "qualquer";
                document.getElementById("data-agendamento").value = agend.data.split('T')[0];
                document.getElementById("hora-agendamento").value = agend.horario.substring(0, 5);
            } catch (err) {
                console.error("Erro ao puxar dados antigos:", err);
                alert("Erro ao carregar o seu agendamento. Verifique a ligação ao servidor.");
            }
        }

        if (idAgendamento) {
            preencherDadosAntigos();
        } else {
            alert("Nenhum agendamento selecionado para edição.");
            window.location.href = "agendamentos.html";
        }

        editarForm.addEventListener("submit", async function (e) {
            e.preventDefault();
            const dadosAtualizados = {
                tipo_servico: document.getElementById("servico").value,
                id_profissional: document.getElementById("profissional").value,
                data: document.getElementById("data-agendamento").value,
                horario: document.getElementById("hora-agendamento").value
            };

            try {
                const resposta = await fetch(`http://localhost:3000/api/agendamentos/${idAgendamento}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dadosAtualizados)
                });

                const resultado = await resposta.json();

                if (resposta.ok) {
                    alert(resultado.mensagem);
                    window.location.href = "agendamentos.html";
                } else {
                    alert("Atenção: " + resultado.erro);
                }
            } catch (err) {
                console.error("Erro ao atualizar:", err);
                alert("Erro ao comunicar com o servidor.");
            }
        });
    }
});

// ==========================================
// FUNÇÕES GLOBAIS DE INTERFACE E CONTROLE
// ==========================================
window.switchTab = function (type) {
    const tabs = document.querySelectorAll('.tab-btn');
    const loginSection = document.getElementById('login-section');
    const registerSection = document.getElementById('register-section');

    if (!loginSection || !registerSection) return;

    tabs.forEach(tab => tab.classList.remove('active'));

    if (type === 'login') {
        tabs[0].classList.add('active');
        loginSection.classList.add('active');
        registerSection.classList.remove('active');
    } else {
        tabs[1].classList.add('active');
        registerSection.classList.add('active');
        loginSection.classList.remove('active');
    }
};

window.cancelarAgendamento = async function (agendamentoId) {
    if (confirm("Tem a certeza que deseja cancelar este horário?")) {
        try {
            const resposta = await fetch(`http://localhost:3000/api/agendamentos/${agendamentoId}`, {
                method: 'DELETE'
            });
            const dados = await resposta.json();

            if (resposta.ok) {
                alert(dados.mensagem);
                window.location.reload();
            } else {
                alert("Atenção: " + dados.erro);
            }
        } catch (erro) {
            console.error("Erro ao cancelar:", erro);
            alert("Erro ao comunicar com o servidor.");
        }
    }
};

// ==========================================
// INTEGRAÇÃO CHATBOT IA (GEMINI)
// ==========================================
const chatContainer = document.getElementById("ai-chat-container");
const chatToggleBtn = document.getElementById("chat-toggle-btn");
const chatWindow = document.getElementById("chat-window");
const chatCloseBtn = document.getElementById("chat-close-btn");

if (chatContainer) {
    const clienteId = localStorage.getItem("clienteId");
    if (clienteId) chatContainer.classList.remove("hidden");

    chatToggleBtn.addEventListener("click", () => chatWindow.classList.toggle("hidden"));
    chatCloseBtn.addEventListener("click", () => chatWindow.classList.add("hidden"));
}

const chatInput = document.getElementById("chat-input");
const chatSendBtn = document.getElementById("chat-send-btn");
const chatMessages = document.getElementById("chat-messages");

if (chatSendBtn && chatInput) {
    function adicionarMensagem(texto, tipo) {
        const msgDiv = document.createElement("div");
        msgDiv.classList.add("message", tipo === "user" ? "user-msg" : "system-msg");
        msgDiv.innerHTML = texto.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');

        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    async function enviarMensagem() {
        const textoUsuario = chatInput.value.trim();
        if (!textoUsuario) return;

        const clienteId = localStorage.getItem("clienteId");
        adicionarMensagem(textoUsuario, "user");
        chatInput.value = "";

        adicionarMensagem("Pensando...", "system-msg");
        const loadingMsg = chatMessages.lastChild;

        try {
            const resposta = await fetch('http://localhost:3000/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mensagem: textoUsuario, clienteId })
            });

            const dados = await resposta.json();
            chatMessages.removeChild(loadingMsg);

            if (resposta.ok) {
                adicionarMensagem(dados.resposta, "system");
            } else {
                adicionarMensagem(dados.erro || "Ocorreu um erro.", "system");
            }
        } catch (erro) {
            console.error("Erro no chat:", erro);
            chatMessages.removeChild(loadingMsg);
            adicionarMensagem("Erro de ligação. Verifique se o servidor está ativo.", "system");
        }
    }

    chatSendBtn.addEventListener("click", enviarMensagem);
    chatInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") enviarMensagem();
    });
}