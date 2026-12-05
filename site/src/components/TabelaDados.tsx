import { useMemo, useState } from 'preact/hooks';
import { exato, STATUS_ROTULO } from '../lib/formato';
import type { Grafico } from '../lib/tipos';

/** Tabela alternativa ao gráfico: valores exatos do banco, ordenável, com status de cada célula. */
export function TabelaDados({ g, legenda, casas }: { g: Grafico; legenda: string; casas?: number }) {
  const anos = useMemo(() => [...new Set(g.series.flatMap((s) => s.pontos.map((p) => p.ano)))].sort((a, b) => a - b), [g]);
  const [ordem, setOrdem] = useState<{ col: number; dir: 'ascending' | 'descending' }>({ col: -1, dir: 'ascending' });

  const linhas = useMemo(() => {
    const base = anos.map((ano) => ({ ano, celulas: g.series.map((s) => s.pontos.find((p) => p.ano === ano)) }));
    if (ordem.col < 0) return ordem.dir === 'descending' ? [...base].reverse() : base;
    const k = ordem.dir === 'ascending' ? 1 : -1;
    return [...base].sort((a, b) => {
      const va = a.celulas[ordem.col]?.valor ?? null;
      const vb = b.celulas[ordem.col]?.valor ?? null;
      if (va === null && vb === null) return 0;
      if (va === null) return 1; // lacunas sempre no fim
      if (vb === null) return -1;
      return (va - vb) * k;
    });
  }, [anos, g, ordem]);

  const alternar = (col: number) =>
    setOrdem((o) => ({ col, dir: o.col === col && o.dir === 'ascending' ? 'descending' : 'ascending' }));
  const sortDe = (col: number) => (ordem.col === col ? ordem.dir : 'none');

  return (
    <div class="rolagem-x" style={{ maxHeight: '26rem' }} tabIndex={0} role="region" aria-label={`Tabela: ${legenda}`}>
      <table class="tabela-dados">
        <caption class="sr-only">{legenda}. Valores exatos da fonte; células vazias são lacunas (sem dado), não zero.</caption>
        <thead>
          <tr>
            <th scope="col" aria-sort={sortDe(-1)}>
              <button type="button" onClick={() => alternar(-1)}>Ano <Seta dir={sortDe(-1)} /></button>
            </th>
            {g.series.map((s, i) => (
              <th scope="col" key={s.serie} aria-sort={sortDe(i)}>
                <button type="button" onClick={() => alternar(i)}>{s.serie} <Seta dir={sortDe(i)} /></button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map(({ ano, celulas }) => (
            <tr key={ano}>
              <th scope="row" style={{ fontWeight: 600 }}>{ano}</th>
              {celulas.map((p, i) => (
                <td key={i} title={p?.nota ?? undefined}>
                  {!p ? <span style={{ color: 'var(--fg-muted)' }}>—</span>
                    : p.valor === null ? <span style={{ color: 'var(--fg-muted)', fontStyle: 'italic' }}>{STATUS_ROTULO[p.status] ?? p.status}</span>
                    : <>{exato(p.valor, g.series[i].unidade, casas)}{p.estimado && <abbr title="estimado" style={{ color: 'var(--fg-muted)', marginLeft: 4, textDecoration: 'none' }}>(e)</abbr>}{p.calculoProprio && <abbr title="cálculo do Observatório" style={{ color: 'var(--accent-text)', marginLeft: 4, textDecoration: 'none' }}>(o)</abbr>}</>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Seta({ dir }: { dir: string }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" style={{ opacity: dir === 'none' ? 0.35 : 1 }}>
      {dir === 'descending' ? <path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" /> : <path d="M2 6.5l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.6" />}
    </svg>
  );
}
