// Escalas e geometria dos gráficos (sem dependências).

export interface Escala {
  (v: number): number;
  dominio: [number, number];
  ticks: number[];
  passo: number;
}

function passoBonito(bruto: number): number {
  const exp = Math.floor(Math.log10(bruto));
  const f = bruto / 10 ** exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * 10 ** exp;
}

/** Domínio "redondo" e marcas do eixo. Sem min/max fixos, a escala parte de zero (base zero) a menos que zero=false. */
export function escalaLinear(valores: number[], faixa: [number, number], op: { min?: number; max?: number; zero?: boolean; marcas?: number } = {}): Escala {
  const vs = valores.filter(Number.isFinite);
  let lo = op.min ?? (op.zero === false ? Math.min(...vs) : Math.min(0, ...vs));
  let hi = op.max ?? Math.max(...vs);
  if (!vs.length) { lo = op.min ?? 0; hi = op.max ?? 1; }
  if (hi === lo) hi = lo + (Math.abs(lo) || 1);
  const marcas = op.marcas ?? 5;
  let passo = passoBonito((hi - lo) / marcas);
  if (op.min === undefined) lo = Math.floor(lo / passo) * passo;
  if (op.max === undefined) hi = Math.ceil(hi / passo) * passo;
  // Respiro no topo quando o máximo encosta na última marca (rótulos não colam no limite).
  if (op.max === undefined && vs.length && Math.max(...vs) > hi - passo * 0.12) hi += passo;
  passo = passoBonito((hi - lo) / marcas);
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / passo) * passo; t <= hi + passo * 1e-6; t += passo) ticks.push(Number(t.toFixed(10)));
  const [r0, r1] = faixa;
  const f = ((v: number) => r0 + ((v - lo) / (hi - lo)) * (r1 - r0)) as Escala;
  f.dominio = [lo, hi];
  f.ticks = ticks;
  f.passo = passo;
  return f;
}

/** Caminho de linha reta entre pontos; um valor vazio interrompe a linha (lacuna nunca vira zero). */
export function caminhoComLacunas(pts: ({ x: number; y: number } | null)[]): string {
  let d = '';
  let aberto = false;
  for (const p of pts) {
    if (!p) { aberto = false; continue; }
    d += `${aberto ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    aberto = true;
  }
  return d;
}

/** Segmentos ligando pares de pontos consecutivos em que algum é estimado (desenhados tracejados). */
export function segmentosEstimados(pts: ({ x: number; y: number; estimado: boolean } | null)[]): string {
  let d = '';
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (a && b && (a.estimado || b.estimado)) d += `M${a.x.toFixed(1)},${a.y.toFixed(1)}L${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  }
  return d;
}

export function easeOut(t: number): number {
  // Aproxima cubic-bezier(0.22, 0.8, 0.24, 1), o mesmo das transições CSS.
  return 1 - Math.pow(1 - t, 3.2);
}
