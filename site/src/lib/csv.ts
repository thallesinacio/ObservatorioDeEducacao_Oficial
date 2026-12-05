// CSV do gráfico na rede em uso. Separador ";" e vírgula decimal (abre direto no Excel em português);
// o valor é o do banco, sem arredondamento. Lacuna fica vazia, nunca zero.
import { REDE_ROTULO } from './catalogo';
import type { Grafico, Rede } from './tipos';

const TERRITORIO: Record<string, string> = { '2918407': 'Juazeiro-BA', '29': 'Bahia', '1': 'Brasil' };

function campo(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function gerarCsv(g: Grafico, rede: Rede): string {
  const cab = ['grafico', 'rede_do_site', 'serie', 'territorio', 'cod_recorte', 'ano', 'valor', 'unidade', 'status',
    'estimado', 'lacuna', 'calculo_do_observatorio', 'indicador', 'fonte', 'referencia', 'nota', 'data_coleta'];
  const linhas = [cab.join(';')];
  for (const s of g.series) {
    for (const p of s.pontos) {
      linhas.push([
        g.grafico, REDE_ROTULO[rede].longo, s.serie, TERRITORIO[s.cod_territorio] ?? s.cod_territorio, s.cod_recorte,
        p.ano, p.valor, s.unidade, p.status, p.estimado ? 'sim' : 'não', p.lacuna ? 'sim' : 'não', p.calculoProprio ? 'sim' : 'não',
        s.indicador, s.fonte, p.referencia, p.nota, p.dataColeta,
      ].map(campo).join(';'));
    }
  }
  return '﻿' + linhas.join('\r\n') + '\r\n';
}

export function baixarCsv(g: Grafico, rede: Rede): void {
  const blob = new Blob([gerarCsv(g, rede)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `observatorio-juazeiro_${g.grafico}_${rede}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
