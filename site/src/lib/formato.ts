// Formatação pt-BR. Só formata para exibir: o dado não é alterado (a tabela e o CSV trazem o valor exato).

const cacheFmt = new Map<string, Intl.NumberFormat>();
function nf(min: number, max: number, extra: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const chave = `${min}|${max}|${JSON.stringify(extra)}`;
  let f = cacheFmt.get(chave);
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: min, maximumFractionDigits: max, ...extra });
    cacheFmt.set(chave, f);
  }
  return f;
}

export type TipoUnidade = 'contagem' | 'percentual' | 'indice' | 'moeda' | 'moeda_unitaria' | 'media';

export function tipoUnidade(unidade: string): TipoUnidade {
  const u = unidade.toLowerCase();
  if (u === '%') return 'percentual';
  if (u.startsWith('r$ por')) return 'moeda_unitaria';
  if (u.startsWith('r$')) return 'moeda';
  if (u.startsWith('índice') || u.startsWith('indice') || u.startsWith('pontos')) return 'indice';
  if (u.includes('por turma')) return 'media';
  return 'contagem';
}

/** Casas decimais padrão de exibição por tipo (contagens inteiras, índices e percentuais com 1 casa). */
export function casasPadrao(unidade: string): number {
  const t = tipoUnidade(unidade);
  return t === 'contagem' ? 0 : t === 'moeda' ? 0 : t === 'moeda_unitaria' ? 0 : 1;
}

export const SEM_DADO = 'sem dado';

/** Valor completo para cartões, rótulos e dica: "64.967", "5,5", "25,61%", "R$ 343,8 milhões". */
export function formatar(valor: number | null | undefined, unidade: string, casas = casasPadrao(unidade)): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return SEM_DADO;
  const t = tipoUnidade(unidade);
  if (t === 'percentual') return `${nf(casas, casas).format(valor)}%`;
  if (t === 'moeda') return `R$ ${compacto(valor, 1)}`;
  if (t === 'moeda_unitaria') return `R$ ${nf(casas, casas).format(valor)}`;
  return nf(casas, casas).format(valor);
}

/** Sufixo de unidade para exibir ao lado do número grande do cartão. */
export function sufixoUnidade(unidade: string): string {
  const t = tipoUnidade(unidade);
  if (t === 'percentual') return '%';
  if (t === 'contagem' || t === 'media') return unidade;
  return '';
}

/** Só o número (sem "%" nem "R$"), para a contagem animada. */
export function formatarNumero(valor: number, casas: number): string {
  return nf(casas, casas).format(valor);
}

/** Eixos e rótulos curtos: "65 mil", "1,2 mi", "343,8 milhões". */
export function compacto(valor: number, casas = 1): string {
  const a = Math.abs(valor);
  if (a >= 1e9) return `${nf(0, casas).format(valor / 1e9)} ${a >= 2e9 ? 'bilhões' : 'bilhão'}`;
  if (a >= 1e6) return `${nf(0, casas).format(valor / 1e6)} ${a >= 2e6 ? 'milhões' : 'milhão'}`;
  if (a >= 1e4) return `${nf(0, casas).format(valor / 1e3)} mil`;
  return nf(0, casas).format(valor);
}

export function formatarEixo(valor: number, unidade: string, passo: number): string {
  const t = tipoUnidade(unidade);
  // Casas decimais do próprio passo (2,5 -> 1 casa; 0,25 -> 2), para a marca não ser arredondada.
  const casas = Math.min(2, (String(Number(passo.toFixed(6))).split('.')[1] ?? '').length);
  if (t === 'moeda') return `R$ ${compacto(valor, 0).replace(' milhões', ' mi').replace(' milhão', ' mi').replace(' bilhões', ' bi').replace(' bilhão', ' bi')}`;
  if (t === 'moeda_unitaria') return `R$ ${compacto(valor, 0)}`;
  if (t === 'contagem' && Math.abs(valor) >= 1e4) return compacto(valor, passo >= 1000 ? 0 : 1);
  const s = nf(casas, casas).format(valor);
  return t === 'percentual' ? `${s}%` : s;
}

/** Valor exato (todas as casas significativas, até 4; no mínimo as casas padrão do indicador), para a tabela. */
export function exato(valor: number | null, unidade: string, casas = casasPadrao(unidade)): string {
  if (valor === null || !Number.isFinite(valor)) return '—';
  const t = tipoUnidade(unidade);
  const casasMin = t === 'moeda' || t === 'moeda_unitaria' ? 2 : Math.min(casas, 4);
  const s = nf(casasMin, 4).format(valor);
  if (t === 'percentual') return `${s}%`;
  if (t === 'moeda' || t === 'moeda_unitaria') return `R$ ${s}`;
  return s;
}

/** Variação em relação a um valor anterior: pontos percentuais para %, pontos para índice, % para contagens e R$. */
export function variacao(atual: number, anterior: number, unidade: string, casas: number): { texto: string; sinal: -1 | 0 | 1 } {
  const t = tipoUnidade(unidade);
  const sinalDe = (d: number): -1 | 0 | 1 => (d > 0 ? 1 : d < 0 ? -1 : 0);
  if (t === 'percentual' || t === 'indice' || t === 'media') {
    const d = atual - anterior;
    const dr = Number(d.toFixed(casas));
    const txt = nf(casas, casas, { signDisplay: 'exceptZero' }).format(dr);
    const un = t === 'percentual' ? ' p.p.' : dr === 1 || dr === -1 ? ' ponto' : ' pontos';
    return { texto: `${txt}${un}`, sinal: sinalDe(dr) };
  }
  if (anterior === 0) return { texto: '—', sinal: 0 };
  const p = ((atual - anterior) / Math.abs(anterior)) * 100;
  const pr = Number(p.toFixed(1));
  return { texto: `${nf(1, 1, { signDisplay: 'exceptZero' }).format(pr)}%`, sinal: sinalDe(pr) };
}

export function data(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export const STATUS_ROTULO: Record<string, string> = {
  observado: 'observado',
  estimado: 'estimado',
  sem_dado: 'sem dado',
  nao_se_aplica: 'não se aplica',
};
