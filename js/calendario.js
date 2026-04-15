/**
 * Lógica do Calendário Dinâmico - UBS Agudos
 * Inclui o Algoritmo de Gauss para feriados móveis e disparador de eventos.
 */

const input = document.getElementById("inputData");
const calendario = document.getElementById("calendario");
const diasContainer = document.getElementById("dias");
const mesAno = document.getElementById("mesAno");

let dataAtual = new Date();
let mes = dataAtual.getMonth();
let ano = dataAtual.getFullYear();

const nomesMeses = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

// 1. Algoritmo de Gauss para calcular feriados fixos e móveis
function calcularFeriados(ano) {
    const feriados = [];

    // Feriados fixos
    feriados.push(`${ano}-01-01`); // Ano Novo
    feriados.push(`${ano}-04-21`); // Tiradentes
    feriados.push(`${ano}-05-01`); // Dia do Trabalho
    feriados.push(`${ano}-09-07`); // Independência
    feriados.push(`${ano}-10-12`); // Padroeira do Brasil
    feriados.push(`${ano}-11-02`); // Finados
    feriados.push(`${ano}-11-15`); // Proclamação da República
    feriados.push(`${ano}-12-25`); // Natal

    // Cálculo da Páscoa (algoritmo de Gauss)
    const a = ano % 19;
    const b = Math.floor(ano / 100);
    const c = ano % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mesPascoa = Math.floor((h + l - 7 * m + 114) / 31);
    const diaPascoa = ((h + l - 7 * m + 114) % 31) + 1;

    const pascoa = new Date(ano, mesPascoa - 1, diaPascoa);

    const formatar = (data) => {
        return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
    };

    // Feriados móveis baseados na Páscoa
    const carnaval = new Date(pascoa);
    carnaval.setDate(pascoa.getDate() - 47);

    const sextaSanta = new Date(pascoa);
    sextaSanta.setDate(pascoa.getDate() - 2);

    const corpusChristi = new Date(pascoa);
    corpusChristi.setDate(pascoa.getDate() + 60);

    feriados.push(formatar(carnaval));
    feriados.push(formatar(sextaSanta));
    feriados.push(formatar(corpusChristi));

    return feriados;
}

// 2. Renderização do Calendário
function renderCalendario() {
    diasContainer.innerHTML = "";
    const feriados = calcularFeriados(ano);

    mesAno.textContent = `${nomesMeses[mes]} ${ano}`;

    const primeiroDia = new Date(ano, mes, 1).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();

    for (let i = 0; i < primeiroDia; i++) {
        diasContainer.innerHTML += "<div></div>";
    }

    for (let dia = 1; dia <= totalDias; dia++) {
        const data = new Date(ano, mes, dia);
        const diaSemana = data.getDay();
        const dataFormatada = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

        const ehFimDeSemana = (diaSemana === 0 || diaSemana === 6);
        const ehFeriado = feriados.includes(dataFormatada);

        const div = document.createElement("div");
        div.textContent = dia;

        if (ehFimDeSemana || ehFeriado) {
            div.classList.add("desabilitado");
        } else {
            div.addEventListener("click", () => {
                const dataBR = `${String(dia).padStart(2, '0')}/${String(mes + 1).padStart(2, '0')}/${ano}`;
                input.value = dataBR;
                calendario.style.display = "none";
                
                // NOTIFICAÇÃO DE MUDANÇA: Avisa ao navegador que o valor mudou manualmente
                input.dispatchEvent(new Event('change'));
                input.dispatchEvent(new Event('input')); // Garante compatibilidade total

                // Chamada direta para segurança
                if (typeof atualizarHorariosAgendamento === "function") {
                    atualizarHorariosAgendamento();
                }
            });
        }
        diasContainer.appendChild(div);
    }
}

// 3. Controles de Navegação e Visibilidade
document.getElementById("prev").onclick = () => {
    mes--;
    if (mes < 0) { mes = 11; ano--; }
    renderCalendario();
};

document.getElementById("next").onclick = () => {
    mes++;
    if (mes > 11) { mes = 0; ano++; }
    renderCalendario();
};

input.addEventListener("click", () => {
    calendario.style.display = "block";
    renderCalendario();
});

document.addEventListener("click", (e) => {
    if (!calendario.contains(e.target) && e.target !== input) {
        calendario.style.display = "none";
    }
});