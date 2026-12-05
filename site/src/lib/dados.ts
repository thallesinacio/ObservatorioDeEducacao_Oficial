// Leitura dos JSON do painel. Regra do projeto: valor vazio continua vazio (lacuna), nunca zero.
import type { ArquivoRede, Grafico, GraficoBruto, Ponto, Rede, Serie } from './tipos';

export function expandirGrafico(g: GraficoBruto): Grafico {
  return {
    ...g,
    series: g.series.map((s): Serie => {
      const { padrao, pontos, ...resto } = s;
      return {
        ...resto,
        pontos: pontos.map((p): Ponto => {
          const status = p.status ?? padrao.status;
          return {
            ano: p.ano,
            valor: p.valor,
            status,
            // Mesma regra de bi.painel_serie (eh_estimado / eh_lacuna).
            estimado: status === 'estimado',
            lacuna: status === 'sem_dado' || status === 'nao_se_aplica',
            calculoProprio: p.calculo_proprio ?? padrao.calculo_proprio,
            nota: p.nota !== undefined ? p.nota : padrao.nota,
            referencia: p.referencia !== undefined ? p.referencia : padrao.referencia,
            dataColeta: p.data_coleta !== undefined ? p.data_coleta : padrao.data_coleta,
            idVersao: p.id_versao !== undefined ? p.id_versao : padrao.id_versao,
          };
        }),
      };
    }),
  };
}

const cache = new Map<Rede, Promise<ArquivoRede>>();

export function urlDados(rede: Rede): string {
  return `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}data/rede-${rede}.json`;
}

export function carregarRede(rede: Rede): Promise<ArquivoRede> {
  let p = cache.get(rede);
  if (!p) {
    p = fetch(urlDados(rede), { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`Falha ao carregar os dados (${r.status})`);
      return r.json() as Promise<ArquivoRede>;
    });
    p.catch(() => cache.delete(rede));
    cache.set(rede, p);
  }
  return p;
}

export function semearCache(rede: Rede, arquivo: ArquivoRede): void {
  if (!cache.has(rede)) cache.set(rede, Promise.resolve(arquivo));
}

/** Pontos com número (o que pode ser desenhado). */
export const temValor = (p: Ponto) => p.valor !== null && Number.isFinite(p.valor);

export function serieTemDado(s: Serie): boolean {
  return s.pontos.some(temValor);
}
