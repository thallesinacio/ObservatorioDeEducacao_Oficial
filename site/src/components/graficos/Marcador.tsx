import type { Marcador as TipoMarcador } from '../../lib/catalogo';

interface Props {
  tipo: TipoMarcador;
  x: number;
  y: number;
  r?: number;
  cor: string;
  vazado?: boolean;
  fundo?: string;
}

/** Marcador de série com forma própria: as séries não se distinguem só pela cor. */
export function Marcador({ tipo, x, y, r = 4, cor, vazado = false, fundo = 'var(--surface)' }: Props) {
  const p = { fill: vazado ? fundo : cor, stroke: cor, 'stroke-width': vazado ? 1.8 : 1.4 };
  switch (tipo) {
    case 'quadrado':
      return <rect x={x - r * 0.88} y={y - r * 0.88} width={r * 1.76} height={r * 1.76} rx={0.8} {...p} />;
    case 'triangulo':
      return <path d={`M${x},${y - r * 1.15}L${x + r * 1.05},${y + r * 0.75}L${x - r * 1.05},${y + r * 0.75}Z`} {...p} />;
    case 'triangulo-inv':
      return <path d={`M${x},${y + r * 1.15}L${x + r * 1.05},${y - r * 0.75}L${x - r * 1.05},${y - r * 0.75}Z`} {...p} />;
    case 'losango':
      return <path d={`M${x},${y - r * 1.2}L${x + r * 1.2},${y}L${x},${y + r * 1.2}L${x - r * 1.2},${y}Z`} {...p} />;
    case 'cruz':
      return <path d={`M${x - r},${y - r}L${x + r},${y + r}M${x + r},${y - r}L${x - r},${y + r}`} stroke={cor} stroke-width={2} fill="none" />;
    default:
      return <circle cx={x} cy={y} r={r} {...p} />;
  }
}

/** Amostra da legenda: traço + marcador (linhas) ou bloco (colunas). */
export function AmostraLegenda({ tipo, cor, barra = false }: { tipo: TipoMarcador; cor: string; barra?: boolean }) {
  return (
    <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true" focusable="false">
      {barra ? (
        <rect x="3" y="1.5" width="16" height="11" rx="2.5" fill={cor} />
      ) : (
        <>
          <line x1="1" y1="7" x2="21" y2="7" stroke={cor} stroke-width="2.2" stroke-linecap="round" />
          <Marcador tipo={tipo} x={11} y={7} r={3.4} cor={cor} />
        </>
      )}
    </svg>
  );
}
