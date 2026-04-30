/**
 * Lógica do Calendário Dinâmico - SISMULHER (Agudos/SP)
 * Sincronizado com a paleta Indigo e algoritmo de Gauss.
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

// 1. Algoritmo de Gauss para calcular feriados
function calcularFeriados(ano) {
    const feriados = [];
    feriados.push(`${ano}-01-01`); // Ano Novo
    feriados.push(`${ano}-04-21`); // Tiradentes
    feriados.push(`${ano}-05-01`); // Dia do Trabalho
    feriados.push(`${ano}-09-07`); // Independência
    feriados.push(`${ano}-10-12`); // Padroeira do Brasil
    feriados.push(`${ano}-11-02`); // Finados
    feriados.push(`${ano}-11-15`); // Proclamação da República
    feriados.push(`${ano}-12-25`); // Natal

    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mesPascoa = Math.floor((h + l - 7 * m + 114) / 31);
    const diaPascoa = ((h + l - 7 * m + 114) % 31) + 1;
    const pascoa = new Date(ano, mesPascoa - 1, diaPascoa);

    const formatar = (data) => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;

    const carnaval = new Date(pascoa); carnaval.setDate(pascoa.getDate() - 47);
    const sextaSanta = new Date(pascoa); sextaSanta.setDate(pascoa.getDate() - 2);
    const corpusChristi = new Date(pascoa); corpusChristi.setDate(pascoa.getDate() + 60);

    feriados.push(formatar(carnaval), formatar(sextaSanta), formatar(corpusChristi));
    return feriados;
}

// 2. Renderização do Calendário com classes SISMULHER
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
        const dataFormatada = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
        const ehFimDeSemana = (data.getDay() === 0 || data.getDay() === 6);
        const ehFeriado = feriados.includes(dataFormatada);

        const div = document.createElement("div");
        div.textContent = dia;

        if (ehFimDeSemana || ehFeriado) {
            div.classList.add("desabilitado");
        } else {
            div.addEventListener("click", () => {
                input.value = `${String(dia).padStart(2, '0')}/${String(mes + 1).padStart(2, '0')}/${ano}`;
                calendario.style.display = "none";
                input.dispatchEvent(new Event('change'));
                if (typeof atualizarHorariosAgendamento === "function") atualizarHorariosAgendamento();
            });
        }
        diasContainer.appendChild(div);
    }
}

document.getElementById("prev").onclick = () => { mes--; if (mes < 0) { mes = 11; ano--; } renderCalendario(); };
document.getElementById("next").onclick = () => { mes++; if (mes > 11) { mes = 0; ano++; } renderCalendario(); };
input.addEventListener("click", () => { calendario.style.display = "block"; renderCalendario(); });
document.addEventListener("click", (e) => { if (!calendario.contains(e.target) && e.target !== input) calendario.style.display = "none"; });