// Resumo em texto do gráfico (leitores de tela): período, primeiro e último valor de cada série, máximo e mínimo.
import { formatar } from './formato';
import { temValor } from './dados';
import type { Grafico } from './tipos';

export function resumoGrafico(g: Grafico, casas?: number): string {
  const partes: string[] = [];
  for (const s of g.series) {
    const v = s.pontos.filter(temValor);
    if (!v.length) {
      partes.push(`${s.serie}: sem dado.`);
      continue;
    }
    const a = v[0];
    const b = v[v.length - 1];
    const max = v.reduce((m, p) => ((p.valor as number) > (m.valor as number) ? p : m));
    const min = v.reduce((m, p) => ((p.valor as number) < (m.valor as number) ? p : m));
    const f = (x: number | null) => formatar(x, s.unidade, casas);
    let t = `${s.serie}: ${f(a.valor)} em ${a.ano}`;
    if (b !== a) t += ` e ${f(b.valor)} em ${b.ano}`;
    if (v.length > 2) t += `; máximo de ${f(max.valor)} (${max.ano}) e mínimo de ${f(min.valor)} (${min.ano})`;
    const lac = s.pontos.filter((p) => p.lacuna).map((p) => p.ano);
    if (lac.length) t += `; sem dado em ${lac.join(', ')}`;
    partes.push(t + '.');
  }
  return partes.join(' ');
}
