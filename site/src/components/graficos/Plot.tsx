// Motor de gráficos em SVG (linha, colunas, agrupado, empilhado e 100%).
// Regras: lacuna interrompe a linha ou vira "s/d" (nunca zero); estimado = tracejado/vazado; colunas partem de zero.
// Animação: barras e marcas mudam por CSS transform/opacity; a linha é interpolada (rAF) só quando o dado muda.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import type { ConfigGrafico, Marcador as TipoMarcador, Modo } from '../../lib/catalogo';
import { caminhoComLacunas, easeOut, escalaLinear, segmentosEstimados } from '../../lib/escala';
import { formatar, formatarEixo, compacto, STATUS_ROTULO, tipoUnidade } from '../../lib/formato';
import type { Ponto, Serie } from '../../lib/tipos';
import { Marcador } from './Marcador';

export interface SerieVisual {
  serie: Serie;
  cor: string;
  marcador: TipoMarcador;
}

interface Props {
  id: string;
  config: ConfigGrafico;
  series: SerieVisual[];
  modo?: Modo;
  eixoZero: boolean;
  destaque: string | null;
  /** Série com traço mais forte por padrão (sem apagar as outras). */
  enfase?: string;
  aoDestacar: (s: string | null) => void;
  reduzido: boolean;
  chaveDados: string;
  pendente: boolean;
  alto?: boolean;
  totalReferencia?: Map<number, number>;
  descricao: string;
}

type Fase = 'ssr' | 'oculto' | 'revelando' | 'pronto';
type Pos = Record<string, Record<number, [number, number] | null>>;

const LARGURA_SSR = 720;
const ALTURA_SSR = 360;

function useTamanho(ref: { current: HTMLDivElement | null }) {
  const [tam, setTam] = useState({ w: LARGURA_SSR, h: ALTURA_SSR, medido: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let quadro = 0;
    const medir = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      if (w < 40 || h < 80) return; // aba oculta ou ainda sem layout: mantém a última medida
      setTam((t) => (t.w === w && t.h === h && t.medido ? t : { w, h, medido: true }));
    };
    medir();
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(medir);
    });
    ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(quadro); };
  }, []);
  return tam;
}

function useTween(alvo: Pos, animar: boolean, reduzido: boolean): Pos {
  const [atual, setAtual] = useState(alvo);
  const atualRef = useRef(alvo);
  const raf = useRef(0);
  const assinatura = JSON.stringify(alvo);
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const de = atualRef.current;
    if (!animar || reduzido) {
      atualRef.current = alvo;
      setAtual(alvo);
      return;
    }
    const t0 = performance.now();
    const passo = (t: number) => {
      const k = easeOut(Math.min(1, (t - t0) / 620));
      const prox: Pos = {};
      for (const s of Object.keys(alvo)) {
        prox[s] = {};
        for (const a of Object.keys(alvo[s])) {
          const b = alvo[s][+a];
          const o = de[s]?.[+a];
          prox[s][+a] = b && o ? [o[0] + (b[0] - o[0]) * k, o[1] + (b[1] - o[1]) * k] : b;
        }
      }
      atualRef.current = prox;
      setAtual(prox);
      if (k < 1) raf.current = requestAnimationFrame(passo);
    };
    raf.current = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf.current);
  }, [assinatura]);
  return atual;
}

interface Caixa { x0: number; x1: number; y0: number; y1: number }
function colide(a: Caixa, lista: Caixa[]) {
  return lista.some((b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0);
}
const larguraTexto = (t: string) => t.length * 6.6 + 4;
/** Coordenadas com 0,1 px: HTML menor, sem diferença visível. */
const q = (v: number) => Math.round(v * 10) / 10;
const atraso = (ms: number) => (ms ? `${ms}ms` : undefined);

export function Plot(props: Props) {
  const { id, config, series, modo, eixoZero, destaque, enfase, aoDestacar, reduzido, chaveDados, pendente, alto, totalReferencia, descricao } = props;
  const ref = useRef<HTMLDivElement>(null);
  const { w, h, medido } = useTamanho(ref);
  const [fase, setFase] = useState<Fase>('ssr');
  const [ativo, setAtivo] = useState<number | null>(null);
  const [teclado, setTeclado] = useState(false);
  const chaveAnterior = useRef(chaveDados);
  const animar = chaveAnterior.current !== chaveDados;
  useEffect(() => { chaveAnterior.current = chaveDados; }, [chaveDados]);

  // Entrada: desenha quando o gráfico entra na tela (o HTML do build já vem completo, sem JS).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduzido) { setFase('pronto'); return; }
    const r = el.getBoundingClientRect();
    const naTela = r.top < window.innerHeight * 0.92 && r.bottom > 0;
    if (naTela) { setFase('pronto'); return; }
    setFase('oculto');
    const io = new IntersectionObserver((ent) => {
      if (ent.some((e) => e.isIntersecting)) {
        io.disconnect();
        requestAnimationFrame(() => setFase('revelando'));
        setTimeout(() => setFase('pronto'), 1700);
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const mobile = w < 560;
  const unidade = series[0]?.serie.unidade ?? config.id;
  const casas = config.casas;
  const tipo: 'linha' | 'colunas' | 'agrupado' | 'empilhado' =
    config.tipo === 'empilhado' && modo === 'linhas' ? 'linha' : config.tipo === 'colunas' && series.length > 1 ? 'agrupado' : config.tipo;
  const pct = config.tipo === 'empilhado' && modo === 'percentual';

  const anos = useMemo(() => {
    const s = new Set<number>();
    series.forEach((v) => v.serie.pontos.forEach((p) => s.add(p.ano)));
    return [...s].sort((a, b) => a - b);
  }, [series]);
  const idxAno = useMemo(() => new Map(anos.map((a, i) => [a, i])), [anos]);
  const pontoDe = (s: Serie, ano: number): Ponto | undefined => s.pontos.find((p) => p.ano === ano);
  const val = (p?: Ponto) => (p && p.valor !== null && Number.isFinite(p.valor) ? (p.valor as number) : null);

  // Somas por ano (empilhado) — só valores existentes; se faltar parte, a soma é marcada como incompleta.
  const somas = useMemo(() => anos.map((a) => {
    let soma = 0; let falta = false; let algum = false;
    for (const v of series) { const x = val(pontoDe(v.serie, a)); if (x === null) falta = true; else { soma += x; algum = true; } }
    return { soma: algum ? soma : null, falta };
  }), [anos, series]);

  // ------------------------------------------------------------ escala Y
  const todosValores: number[] = [];
  if (tipo === 'empilhado') {
    if (pct) todosValores.push(0, 100);
    else somas.forEach((s) => s.soma !== null && todosValores.push(s.soma));
  } else {
    series.forEach((v) => v.serie.pontos.forEach((p) => { const x = val(p); if (x !== null) todosValores.push(x); }));
  }
  if (config.referencia) todosValores.push(config.referencia.valor);
  const truncado = tipo === 'linha' && !!config.y?.zeroOpcional && !eixoZero;
  const mt = 30;
  const mb = 30;
  const yProv = escalaLinear(todosValores, [h - mb, mt], {
    min: pct ? 0 : tipo === 'linha' ? (truncado ? undefined : config.y?.min ?? 0) : 0,
    max: pct ? 100 : config.y?.max,
    zero: truncado ? false : true,
    marcas: mobile ? 4 : 5,
  });
  const rotTick = (t: number) => (pct ? `${t.toLocaleString('pt-BR')}%` : formatarEixo(t, unidade, yProv.passo));
  const ml = Math.round(Math.min(84, Math.max(30, ...yProv.ticks.map((t) => larguraTexto(rotTick(t)))) + 8));
  const mr = (mobile ? 10 : 18) + (config.referencia ? 34 : 0);
  const x0 = ml;
  const x1 = Math.max(x0 + 40, w - mr);
  const y = yProv;
  const yBase = y(Math.max(y.dominio[0], 0));
  const n = Math.max(anos.length, 1);
  const banda = (x1 - x0) / n;
  const cx = (i: number) => x0 + banda * (i + 0.5);

  const oculto = fase === 'oculto';
  const stagger = fase === 'revelando';

  // ------------------------------------------------------------ linhas (posições interpoladas)
  const alvo: Pos = {};
  if (tipo === 'linha') {
    for (const v of series) {
      alvo[v.serie.serie] = {};
      for (const a of anos) {
        const p = pontoDe(v.serie, a);
        const x = val(p);
        let yy: number | null = null;
        if (x !== null) {
          if (pct) { const s = somas[idxAno.get(a)!].soma; yy = s ? y((x / s) * 100) : null; } else yy = y(x);
        }
        alvo[v.serie.serie][a] = yy === null ? null : [cx(idxAno.get(a)!), yy];
      }
    }
  }
  const pos = useTween(alvo, animar && medido, reduzido);

  // ------------------------------------------------------------ rótulos diretos (sem sobreposição)
  const ocupadas: Caixa[] = [];
  const rotulos: JSX.Element[] = [];
  const colocar = (texto: string, x: number, yTopo: number, cor?: string, alternativaAbaixo?: number) => {
    const lw = larguraTexto(texto);
    const tentar = (yy: number) => {
      const cx0 = Math.min(Math.max(x - lw / 2, 2), w - lw - 2);
      const c = { x0: cx0, x1: cx0 + lw, y0: yy - 12, y1: yy + 2 };
      if (yy < 12 || yy > h - mb - 3 || colide(c, ocupadas)) return false;
      ocupadas.push(c);
      rotulos.push(
        <text key={`r${rotulos.length}`} class="rotulo-dado g-fade" x={q(cx0 + lw / 2)} y={q(yy)} text-anchor="middle" style={{ fill: cor, opacity: oculto ? 0 : undefined, transitionDelay: stagger ? '900ms' : undefined }}>
          {texto}
        </text>,
      );
      return true;
    };
    if (!tentar(yTopo) && alternativaAbaixo !== undefined) tentar(alternativaAbaixo);
  };
  const fmt = (x: number) => formatar(x, unidade, casas);
  const fmtCurto = (x: number) => (tipoUnidade(unidade) === 'moeda' ? `R$ ${compacto(x, 1).replace(' milhões', ' mi').replace(' milhão', ' mi')}` : tipoUnidade(unidade) === 'contagem' && x >= 1e4 ? compacto(x, 1) : fmt(x));

  // ------------------------------------------------------------ desenho
  const elementos: JSX.Element[] = [];
  const marcasLacuna: JSX.Element[] = [];
  const anosLacuna = new Set<number>();

  const refY = config.referencia ? y(config.referencia.valor) : null;
  const abaixoRef = (x: number | null) => !!config.referencia?.alertaAbaixo && x !== null && x < config.referencia.valor;

  if (tipo === 'linha') {
    series.forEach((v) => {
      const nome = v.serie.serie;
      const p = pos[nome] ?? {};
      const pts = anos.map((a) => (p[a] ? { x: p[a]![0], y: p[a]![1], estimado: !!pontoDe(v.serie, a)?.estimado } : null));
      const apagada = destaque !== null && destaque !== nome;
      const forte = destaque === nome || (destaque === null && enfase === nome);
      const d = caminhoComLacunas(pts);
      const dEst = segmentosEstimados(pts);
      elementos.push(
        <g key={`s-${nome}`} class="g-serie" data-apagada={apagada ? '1' : '0'}>
          <path d={d} fill="none" stroke={v.cor} stroke-width={forte ? 3.4 : 2.3} stroke-linejoin="round" stroke-linecap="round" clip-path={`url(#clip-${id})`} />
          {dEst && <path d={dEst} fill="none" stroke="var(--surface)" stroke-width={forte ? 3.6 : 2.6} stroke-dasharray="3 4" clip-path={`url(#clip-${id})`} />}
          <path d={d} fill="none" stroke="transparent" stroke-width={16} onPointerEnter={() => aoDestacar(nome)} onPointerLeave={() => aoDestacar(null)} />
          {anos.map((a, i) => {
            const pt = pts[i];
            const pp = pontoDe(v.serie, a);
            if (pp?.lacuna) anosLacuna.add(a);
            if (!pt) return null;
            return (
              <g key={a} class="g-fade" style={{ opacity: oculto ? 0 : undefined, transitionDelay: stagger ? atraso(700 + i * 60) : undefined }}>
                <Marcador tipo={v.marcador} x={q(pt.x)} y={q(pt.y)} r={mobile ? 3.2 : forte ? 4.6 : 4} cor={v.cor} vazado={pp?.estimado} />
              </g>
            );
          })}
        </g>,
      );
      // Rótulos: primeiro, último, máximo e mínimo (no celular, só o último).
      const comValor = anos.map((a, i) => ({ a, i, x: val(pontoDe(v.serie, a)), pt: pts[i] })).filter((o) => o.x !== null && o.pt);
      if (comValor.length && !(destaque && apagada)) {
        const escolhidos = new Set<number>();
        escolhidos.add(comValor[comValor.length - 1].i);
        if (!mobile || series.length === 1) escolhidos.add(comValor[0].i);
        if (!mobile) {
          const max = comValor.reduce((m, o) => (o.x! > m.x! ? o : m));
          const min = comValor.reduce((m, o) => (o.x! < m.x! ? o : m));
          escolhidos.add(max.i); escolhidos.add(min.i);
        }
        if (pct) escolhidos.clear();
        for (const o of comValor) if (escolhidos.has(o.i)) colocar(fmt(o.x!), o.pt!.x, o.pt!.y - 10, v.cor, o.pt!.y + 20);
      }
    });
  } else if (tipo === 'colunas' || tipo === 'agrupado') {
    const k = series.length;
    const gap = Math.min(10, banda * 0.22);
    const larguraGrupo = Math.max(2, banda - gap * 2);
    const sub = larguraGrupo / k;
    const largura = Math.max(1.5, sub - (k > 1 ? Math.min(3, sub * 0.18) : 0));
    const mostrarTodos = k === 1 ? banda >= 44 : sub >= 19;
    series.forEach((v, si) => {
      const nome = v.serie.serie;
      const apagada = destaque !== null && destaque !== nome;
      const comValor: { i: number; x: number; topo: number; bx: number }[] = [];
      elementos.push(
        <g key={`s-${nome}`} class="g-serie" data-apagada={apagada ? '1' : '0'}>
          {anos.map((a, i) => {
            const pp = pontoDe(v.serie, a);
            const x = val(pp);
            const bx = x0 + banda * i + gap + sub * si + (sub - largura) / 2;
            if (x === null) {
              if (pp) {
                anosLacuna.add(a);
                return (
                  <g key={a}>
                    <rect x={bx} y={yBase - 22} width={largura} height={22} fill="none" stroke="var(--line-strong)" stroke-dasharray="3 3" rx={2} />
                  </g>
                );
              }
              return null;
            }
            const topo = y(Math.max(x, 0));
            const alt = Math.max(0, yBase - topo);
            comValor.push({ i, x, topo, bx });
            const alerta = abaixoRef(x);
            const cor = alerta ? 'var(--alerta)' : v.cor;
            const delay = stagger ? atraso(i * 45 + si * 20) : undefined;
            return (
              <g key={a}>
                <rect class="g-anima g-barra" x={0} y={0} width={1} height={1}
                  style={{ fill: cor, opacity: pp?.estimado ? 0.55 : undefined, transform: `translate(${q(bx)}px, ${q(oculto ? yBase : topo)}px) scale(${q(largura)}, ${oculto ? 0 : q(alt)})`, transitionDelay: delay }} />
                {pp?.estimado && <rect x={bx} y={topo} width={largura} height={alt} fill="none" stroke={cor} stroke-dasharray="3 2" />}
              </g>
            );
          })}
        </g>,
      );
      if (!(destaque && apagada)) {
        const escolhidos = new Set<number>();
        if (mostrarTodos) comValor.forEach((o) => escolhidos.add(o.i));
        else if (comValor.length && (k === 1 || si === 0)) {
          // Pouco espaço: só o último valor (e, com várias séries, só o da primeira — Juazeiro).
          escolhidos.add(comValor[comValor.length - 1].i);
          if (k === 1) {
            escolhidos.add(comValor[0].i);
            escolhidos.add(comValor.reduce((m, o) => (o.x > m.x ? o : m)).i);
            escolhidos.add(comValor.reduce((m, o) => (o.x < m.x ? o : m)).i);
          }
        }
        comValor.forEach((o) => { if (abaixoRef(o.x)) escolhidos.add(o.i); });
        for (const o of comValor) if (escolhidos.has(o.i)) colocar(k === 1 ? fmtCurto(o.x) : fmt(o.x), o.bx + largura / 2, o.topo - 7, abaixoRef(o.x) ? 'var(--alerta)' : undefined);
      }
    });
  } else {
    // Empilhado (absoluto ou 100%)
    const gap = Math.min(12, banda * 0.24);
    const largura = Math.max(2, banda - gap * 2);
    anos.forEach((a, i) => {
      const s = somas[i];
      let acumulado = 0;
      const bx = x0 + banda * i + gap;
      series.forEach((v, si) => {
        const pp = pontoDe(v.serie, a);
        const x = val(pp);
        if (x === null) { if (pp) anosLacuna.add(a); return; }
        const valor = pct ? (s.soma ? (x / s.soma) * 100 : 0) : x;
        const yTopo = y(acumulado + valor);
        const yFundo = y(acumulado);
        acumulado += valor;
        const alt = Math.max(0, yFundo - yTopo - (si < series.length - 1 ? 1 : 0));
        const apagada = destaque !== null && destaque !== v.serie.serie;
        elementos.push(
          <rect key={`${a}-${v.serie.serie}`} class="g-anima g-barra" x={0} y={0} width={1} height={1} data-apagada={apagada ? '1' : '0'}
            style={{ fill: v.cor, opacity: apagada ? 0.22 : pp?.estimado ? 0.55 : undefined, transform: `translate(${q(bx)}px, ${q(oculto ? yBase : yTopo)}px) scale(${q(largura)}, ${oculto ? 0 : q(alt)})`, transitionDelay: stagger ? atraso(i * 45) : undefined }} />,
        );
      });
    });
    if (!pct) {
      const comSoma = somas.map((s, i) => ({ ...s, i })).filter((s) => s.soma !== null);
      const escolhidos = new Set<number>();
      if (banda >= 52) comSoma.forEach((s) => escolhidos.add(s.i));
      else if (comSoma.length) {
        escolhidos.add(comSoma[0].i); escolhidos.add(comSoma[comSoma.length - 1].i);
        if (!mobile) escolhidos.add(comSoma.reduce((m, o) => (o.soma! > m.soma! ? o : m)).i);
      }
      for (const s of comSoma) if (escolhidos.has(s.i)) colocar(fmtCurto(s.soma!) + (s.falta ? '*' : ''), cx(s.i), y(s.soma!) - 7);
    }
  }

  // Lacunas: "s/d" sobre o eixo X no ano sem dado.
  anosLacuna.forEach((a) => {
    const i = idxAno.get(a)!;
    marcasLacuna.push(
      <g key={`l${a}`} aria-hidden="true">
        <text x={q(cx(i))} y={q(yBase - 6)} text-anchor="middle" class="eixo-texto" style={{ fontSize: '10px', fontStyle: 'italic' }}>s/d</text>
      </g>,
    );
  });

  // ------------------------------------------------------------ eixo X
  const passoX = banda >= 38 ? 1 : banda >= 20 ? 2 : 3;
  const ultimo = anos.length - 1;
  const rotulosX = anos.map((a, i) => ((ultimo - i) % passoX === 0 ? (
    <text key={a} x={q(cx(i))} y={h - mb + 18} text-anchor="middle" class="eixo-texto" style={{ fontWeight: ativo === i ? 700 : 400, fill: ativo === i ? 'var(--fg)' : undefined }}>{a}</text>
  ) : null));

  // ------------------------------------------------------------ interação
  const indiceDoPonteiro = (ev: PointerEvent) => {
    const r = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
    const escalaX = w / r.width;
    const px = (ev.clientX - r.left) * escalaX;
    return Math.min(anos.length - 1, Math.max(0, Math.floor((px - x0) / banda)));
  };
  const aoMover = (ev: PointerEvent) => { if (ev.pointerType === 'mouse') { setTeclado(false); setAtivo(indiceDoPonteiro(ev)); } };
  const aoTocar = (ev: PointerEvent) => {
    if (ev.pointerType === 'mouse') return;
    const i = indiceDoPonteiro(ev);
    setTeclado(false);
    setAtivo((atual) => (atual === i ? null : i));
  };
  const aoTeclar = (ev: KeyboardEvent) => {
    if (!anos.length) return;
    const mapa: Record<string, () => number | null> = {
      ArrowRight: () => Math.min(ultimo, (ativo ?? -1) + 1),
      ArrowLeft: () => Math.max(0, (ativo ?? anos.length) - 1),
      Home: () => 0,
      End: () => ultimo,
      Escape: () => null,
    };
    const f = mapa[ev.key];
    if (!f) return;
    ev.preventDefault();
    setTeclado(true);
    setAtivo(f());
  };
  useEffect(() => { if (ativo !== null && ativo > ultimo) setAtivo(null); }, [ultimo]);

  const anoAtivo = ativo !== null ? anos[ativo] : null;
  const dicaEsquerda = ativo !== null && cx(ativo) > w * 0.55;
  const dica = anoAtivo !== null ? (
    <ConteudoDica ano={anoAtivo} series={series} config={config} unidade={unidade} pct={pct} soma={somas[ativo!]} totalReferencia={totalReferencia} empilhado={config.tipo === 'empilhado'} />
  ) : null;

  const textoAnuncio = anoAtivo !== null && teclado ? textoDica(anoAtivo, series, unidade, casas) : '';

  return (
    <div
      ref={ref}
      class={`grafico-area${alto ? ' alto' : ''}`}
      data-pendente={pendente ? '1' : '0'}
      tabIndex={0}
      role="group"
      aria-roledescription="gráfico interativo"
      aria-label={`${config.titulo}. Use as setas para percorrer os anos.`}
      aria-describedby={`desc-${id}`}
      onKeyDown={aoTeclar}
      onBlur={() => teclado && setAtivo(null)}
      onPointerLeave={(ev: PointerEvent) => ev.pointerType === 'mouse' && setAtivo(null)}
    >
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-labelledby={`desc-${id}`} class={!medido || fase === 'oculto' ? 'g-sem-transicao' : ''} preserveAspectRatio="xMidYMid meet"
        onPointerMove={aoMover} onPointerDown={aoTocar}>
        <defs>
          <clipPath id={`clip-${id}`}>
            <rect class="g-revela" x={x0 - 8} y={0} width={x1 - x0 + 16} height={h} style={{ transform: oculto ? 'scaleX(0)' : 'scaleX(1)' }} />
          </clipPath>
        </defs>
        {/* fundo que recebe o ponteiro em toda a área do gráfico */}
        <rect x={x0} y={mt - 10} width={Math.max(0, x1 - x0)} height={h - mt - mb + 10} fill="transparent" />
        {/* grade e eixo Y */}
        {y.ticks.map((t) => (
          <g key={`t${t}`} class="g-anima" style={{ transform: `translateY(${q(y(t))}px)` }}>
            <line class={t === 0 ? 'base-zero' : 'grade'} x1={x0} x2={q(x1)} y1={0} y2={0} />
            <text class="eixo-texto" x={x0 - 8} y={4} text-anchor="end">{rotTick(t)}</text>
          </g>
        ))}
        {truncado && (
          <g aria-hidden="true">
            <path d={`M${x0 - 4},${h - mb - 3}l4,-4l4,4l4,-4`} fill="none" stroke="var(--fg-muted)" stroke-width="1.2" />
          </g>
        )}
        {/* faixa do ano ativo */}
        {ativo !== null && (
          tipo === 'linha'
            ? <line class="g-anima" x1={0} x2={0} y1={mt - 6} y2={h - mb} stroke="var(--line-strong)" stroke-width={1} stroke-dasharray="2 3" style={{ transform: `translateX(${cx(ativo)}px)` }} />
            : <rect class="g-anima" x={0} y={mt - 6} width={1} height={h - mb - mt + 6} style={{ fill: 'color-mix(in srgb, var(--fg) 6%, transparent)', transform: `translateX(${x0 + banda * ativo}px) scaleX(${banda})` }} />
        )}
        {elementos}
        {/* linha de referência (ex.: mínimo constitucional de 25%) */}
        {refY !== null && config.referencia && (
          <g aria-hidden="true">
            <line x1={x0} x2={x1} y1={refY} y2={refY} stroke="var(--alerta)" stroke-width={1.6} stroke-dasharray="6 5" />
            <text x={x1 + 6} y={refY + 4} class="rotulo-dado" style={{ fill: 'var(--alerta)', fontSize: '11px' }}>{formatar(config.referencia.valor, unidade, 0)}</text>
          </g>
        )}
        {marcasLacuna}
        {rotulos}
        {/* marcadores do ano ativo (linhas) */}
        {tipo === 'linha' && anoAtivo !== null && series.map((v) => {
          const p = pos[v.serie.serie]?.[anoAtivo];
          return p ? <circle key={`a-${v.serie.serie}`} cx={p[0]} cy={p[1]} r={7} fill="none" stroke={v.cor} stroke-width={2} /> : null;
        })}
        {rotulosX}
      </svg>
      <div class="dica" data-visivel={dica ? '1' : '0'} aria-hidden="true"
        style={{ transform: ativo !== null ? `translate(${dicaEsquerda ? `calc(${cx(ativo)}px - 100% - 16px)` : `${cx(ativo) + 16}px`}, ${mt}px)` : `translate(${x0}px, ${mt}px)` }}>
        {dica}
      </div>
      <p class="sr-only" aria-live="polite">{textoAnuncio}</p>
      <p class="sr-only" id={`desc-${id}`}>{descricao}</p>
    </div>
  );
}

function textoDica(ano: number, series: SerieVisual[], unidade: string, casas?: number): string {
  return `${ano}: ` + series.map((v) => {
    const p = v.serie.pontos.find((x) => x.ano === ano);
    if (!p) return `${v.serie.serie} sem dado`;
    const t = p.valor === null ? STATUS_ROTULO[p.status] ?? 'sem dado' : formatar(p.valor, unidade, casas);
    return `${v.serie.serie} ${t}${p.estimado ? ' (estimado)' : ''}`;
  }).join('; ');
}

function ConteudoDica({ ano, series, config, unidade, pct, soma, totalReferencia, empilhado }: {
  ano: number; series: SerieVisual[]; config: ConfigGrafico; unidade: string; pct: boolean;
  soma: { soma: number | null; falta: boolean }; totalReferencia?: Map<number, number>; empilhado: boolean;
}) {
  const casas = config.casas;
  const linhas = series.map((v) => ({ v, p: v.serie.pontos.find((x) => x.ano === ano) }));
  const jz = linhas.find((l) => l.v.serie.cod_territorio === '2918407')?.p?.valor;
  const br = linhas.find((l) => l.v.serie.cod_territorio === '1')?.p?.valor;
  const notas = [...new Set(linhas.map((l) => l.p?.nota).filter(Boolean))] as string[];
  return (
    <>
      <div style={{ fontWeight: 750, fontFamily: 'var(--font-display)', marginBottom: '0.3rem' }}>{ano}</div>
      {linhas.map(({ v, p }) => {
        const valor = p?.valor ?? null;
        const alerta = config.referencia?.alertaAbaixo && valor !== null && valor < config.referencia.valor;
        return (
          <div class="dica-linha" key={v.serie.serie}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
              <svg width="10" height="10" aria-hidden="true"><Marcador tipo={v.marcador} x={5} y={5} r={3.6} cor={v.cor} vazado={p?.estimado} /></svg>
              <span style={{ color: 'var(--fg-muted)' }}>{v.serie.serie}</span>
            </span>
            <b style={{ color: alerta ? 'var(--alerta)' : undefined }}>
              {!p ? 'sem dado' : valor === null ? STATUS_ROTULO[p.status] ?? 'sem dado' : formatar(valor, unidade, casas)}
              {pct && valor !== null && soma.soma ? <span style={{ fontWeight: 500, color: 'var(--fg-muted)' }}> · {formatar((valor / soma.soma) * 100, '%', 1)}</span> : null}
              {p?.estimado ? <span style={{ fontWeight: 500, color: 'var(--fg-muted)' }}> (estimado)</span> : null}
            </b>
          </div>
        );
      })}
      {empilhado && soma.soma !== null && (
        <div class="dica-linha" style={{ borderTop: '1px solid var(--line)', marginTop: '0.3rem', paddingTop: '0.35rem' }}>
          <span>Soma das séries exibidas{soma.falta ? '*' : ''}</span><b>{formatar(soma.soma, unidade, casas)}</b>
        </div>
      )}
      {config.somaComTotal && totalReferencia?.has(ano) && (
        <div class="dica-linha"><span>Total da educação básica</span><b>{formatar(totalReferencia.get(ano)!, unidade, casas)}</b></div>
      )}
      {config.lacunaBrasil && typeof jz === 'number' && typeof br === 'number' && (
        <div style={{ marginTop: '0.35rem', color: 'var(--fg-muted)' }}>
          {jz === br ? 'Juazeiro igual ao Brasil' : `Juazeiro ${formatar(Math.abs(jz - br), unidade, 1)} ${Math.abs(jz - br) === 1 ? 'ponto' : 'pontos'} ${jz < br ? 'abaixo' : 'acima'} do Brasil`}
        </div>
      )}
      {config.referencia?.alertaAbaixo && linhas.some((l) => l.p?.valor !== null && l.p?.valor !== undefined && l.p.valor < config.referencia!.valor) && (
        <div style={{ marginTop: '0.35rem', color: 'var(--alerta)', fontWeight: 600 }}>Abaixo do mínimo constitucional de {formatar(config.referencia.valor, '%', 0)}</div>
      )}
      {linhas.some((l) => l.p?.calculoProprio) && <div style={{ marginTop: '0.35rem', color: 'var(--accent-text)', fontSize: '0.78rem' }}>Cálculo do Observatório (não é número oficial)</div>}
      {notas.map((t) => <div key={t} style={{ marginTop: '0.35rem', color: 'var(--fg-muted)', fontSize: '0.78rem' }}>{t}</div>)}
    </>
  );
}
