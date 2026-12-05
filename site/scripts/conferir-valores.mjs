// Teste de aceitação dos dados exportados (npm run conferir), com os valores de conferência do painel
// Power BI (PDF de out/2026). Compara na precisão em que cada valor foi publicado (ex.: "60,7 mil").
// Se uma fonte publicar revisão, um valor pode mudar de verdade: confira a fonte antes de editar esta lista.
import fs from 'node:fs';

const ler = (rede) => JSON.parse(fs.readFileSync(new URL(`../public/data/rede-${rede}.json`, import.meta.url), 'utf8'));
const dados = { todas: ler('todas') };

// [grafico, série, ano, valor esperado, divisor, casas]
const CASOS = [
  ['matriculas_total', 'Juazeiro', 2025, 64.97, 1000, 2],
  ['escolas_total', 'Juazeiro', 2025, 208, 1, 0],
  ['ideb_ai', 'Juazeiro', 2025, 5.5, 1, 1],
  ['ideb_af', 'Juazeiro', 2025, 4.2, 1, 1],
  ['docentes_superior', 'Juazeiro', 2024, 84.6, 1, 1], // o cartão do PDF diz 2025, mas o dado mais recente é de 2024
  ['mde', 'Aplicado em MDE', 2025, 25.61, 1, 2],
  ['matriculas_total', 'Juazeiro', 2015, 60.7, 1000, 1],
  ['matriculas_total', 'Juazeiro', 2020, 69.0, 1000, 1],
  ['matriculas_total', 'Juazeiro', 2025, 65.0, 1000, 1],
  ['distorcao_comparacao', 'Juazeiro', 2015, 27.6, 1, 1],
  ['distorcao_comparacao', 'Juazeiro', 2025, 13.5, 1, 1],
  ['distorcao_comparacao', 'Bahia', 2015, 31.6, 1, 1],
  ['distorcao_comparacao', 'Bahia', 2025, 18.2, 1, 1],
  ['distorcao_comparacao', 'Brasil', 2015, 19.2, 1, 1],
  ['distorcao_comparacao', 'Brasil', 2025, 10.0, 1, 1],
  ['mde', 'Aplicado em MDE', 2017, 28.4, 1, 1],
  ['mde', 'Aplicado em MDE', 2021, 23.7, 1, 1],
  ['mde', 'Aplicado em MDE', 2022, 30.8, 1, 1],
  ['mde', 'Aplicado em MDE', 2025, 25.6, 1, 1],
  ['abandono_etapa', 'Ensino médio', 2015, 7.9, 1, 1],
  ['abandono_etapa', 'Ensino médio', 2020, 2.0, 1, 1],
  ['abandono_etapa', 'Ensino médio', 2022, 11.7, 1, 1],
  ['abandono_etapa', 'Ensino médio', 2025, 3.1, 1, 1],
  ['ideb_ai', 'Bahia', 2025, 5.4, 1, 1],
  ['ideb_ai', 'Brasil', 2025, 6.1, 1, 1],
];

let falhas = 0;
for (const [g, serie, ano, esperado, div, casas] of CASOS) {
  const s = dados.todas.graficos[g]?.series.find((x) => x.serie === serie);
  const p = s?.pontos.find((x) => x.ano === ano);
  const v = p?.valor ?? null;
  const arred = v === null ? null : Number((v / div).toFixed(casas));
  const ok = arred === esperado;
  if (!ok) falhas++;
  console.log(`${ok ? 'OK   ' : 'FALHA'} ${g} / ${serie} / ${ano}: dado ${v ?? 'vazio'} -> ${arred} (esperado ${esperado})`);
}
// O gráfico empilhado soma só as etapas exibidas: a soma tem de ser menor que o total.
const etapas = dados.todas.graficos.matriculas_etapa.series.reduce((a, s) => a + (s.pontos.find((p) => p.ano === 2025)?.valor ?? 0), 0);
const total = dados.todas.graficos.matriculas_total.series[0].pontos.find((p) => p.ano === 2025).valor;
const okSoma = Number((etapas / 1000).toFixed(2)) === 61.32 && etapas < total;
if (!okSoma) falhas++;
console.log(`${okSoma ? 'OK   ' : 'FALHA'} soma das etapas 2025 = ${etapas} (61,32 mil) < total ${total}`);
console.log(falhas ? `\n${falhas} falha(s)` : `\nTodos os ${CASOS.length + 1} valores de conferência batem.`);
process.exit(falhas ? 1 : 0);
