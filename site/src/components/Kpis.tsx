// "Juazeiro em números": seis cartões com o valor mais recente (e o ano real), minigráfico e variação.
import { useEffect, useRef, useState } from 'preact/hooks';
import { POR_ID, REDE_ROTULO, rotuloRecorte } from '../lib/catalogo';
import { caminhoComLacunas, easeOut, escalaLinear } from '../lib/escala';
import { temValor } from '../lib/dados';
import { arquivos, definirRede, existeNaRede, grafico, movimentoReduzido, pendente, rede, redeVisivel } from '../lib/estado';
import { casasPadrao, formatar, formatarNumero, sufixoUnidade, tipoUnidade, variacao } from '../lib/formato';
import type { Ponto, Rede, Serie } from '../lib/tipos';
import { Icone } from './Icone';
import { useHidratado } from '../lib/hidratacao';

interface Cartao { grafico: string; rotulo: string; casas?: number; minimo?: number }
const CARTOES: Cartao[] = [
  { grafico: 'matriculas_total', rotulo: 'Matrículas na educação básica' },
  { grafico: 'escolas_total', rotulo: 'Escolas em atividade' },
  { grafico: 'ideb_ai', rotulo: 'Ideb · anos iniciais do fundamental' },
  { grafico: 'ideb_af', rotulo: 'Ideb · anos finais do fundamental' },
  { grafico: 'docentes_superior', rotulo: 'Docentes com curso superior' },
  { grafico: 'mde', rotulo: 'Receita de impostos aplicada em educação (MDE)', casas: 2, minimo: 25 },
];

function serieDoMunicipio(series: Serie[]): Serie | undefined {
  return series.find((s) => s.cod_territorio === '2918407');
}

export default function Kpis() {
  const hidratado = useHidratado();
  const r = hidratado ? rede.value : 'todas';
  const pend = hidratado ? pendente.value : false;
  void arquivos.value;
  const rd: Rede = pend ? redeVisivel.value : r;
  const ref = useRef<HTMLDivElement>(null);
  const [visto, setVisto] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setVisto(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy={pend}>
      {CARTOES.map((c, i) => {
        const existe = existeNaRede(rd, c.grafico);
        const g = existe === false ? null : grafico(rd, c.grafico);
        const s = g ? serieDoMunicipio(g.series) : undefined;
        return <CartaoKpi key={c.grafico} c={c} s={s} rede={r} visto={visto} indice={i} pendente={pend} />;
      })}
    </div>
  );
}

function CartaoKpi({ c, s, rede: r, visto, indice, pendente: pend }: { c: Cartao; s?: Serie; rede: Rede; visto: boolean; indice: number; pendente: boolean }) {
  const cfg = POR_ID[c.grafico];
  const pontos = s?.pontos.filter(temValor) ?? [];
  const ultimo = pontos[pontos.length - 1];
  const anterior = pontos[pontos.length - 2];
  const unidade = s?.unidade ?? '';
  const casas = c.casas ?? casasPadrao(unidade);
  const valor = ultimo?.valor ?? null;
  const exibido = useContagem(valor, visto, movimentoReduzido.value, indice);

  if (!s || valor === null || !ultimo) {
    const motivo = cfg.ausencia?.[r] ?? 'A fonte não traz este indicador para esta rede.';
    return (
      <article class="cartao kpi" aria-label={`${c.rotulo}: sem dado para ${REDE_ROTULO[r].longo}`}>
        <h3 class="text-sm font-semibold" style={{ color: 'var(--fg-muted)' }}>{c.rotulo}</h3>
        <p class="kpi-valor" style={{ color: 'var(--fg-muted)', fontSize: '1.6rem' }}>Sem dado</p>
        <p class="text-sm" style={{ color: 'var(--fg-muted)' }}>{motivo ?? 'Sem dado para esta rede.'}</p>
        {r !== 'todas' && (
          <button type="button" class="btn-ferramenta mt-auto self-start" onClick={() => definirRede('todas')}>Ver em “Toda a rede” <Icone nome="seta" tamanho={15} /></button>
        )}
      </article>
    );
  }

  const v = anterior ? variacao(valor, anterior.valor as number, unidade, casas) : null;
  const t = tipoUnidade(unidade);
  const sufixo = sufixoUnidade(unidade);
  const textoValor = t === 'moeda' || t === 'moeda_unitaria' ? formatar(exibido, unidade, casas) : formatarNumero(exibido, casas);
  const recorte = cfg.eixo === 'financiamento' ? 'recursos da Prefeitura' : rotuloRecorte(s.cod_recorte);
  const abaixo = c.minimo !== undefined && valor < c.minimo;

  return (
    <article class="cartao kpi" aria-label={`${c.rotulo}: ${formatar(valor, unidade, casas)} em ${ultimo.ano}, ${recorte}`}>
      <div class="flex items-start justify-between gap-3">
        <h3 class="text-sm font-semibold leading-snug" style={{ color: 'var(--fg-muted)' }}>{c.rotulo}</h3>
        <span class="selo num" title="Ano do valor mais recente">{ultimo.ano}</span>
      </div>
      <p class="kpi-valor mt-1" data-pendente={pend ? '1' : '0'} style={{ color: abaixo ? 'var(--alerta)' : 'var(--fg)', opacity: pend ? 0.45 : 1, transition: 'opacity var(--dur-2)' }}>
        {textoValor}{sufixo && t !== 'contagem' ? <span class="kpi-unidade">{sufixo}</span> : null}
      </p>
      <p class="text-xs" style={{ color: 'var(--fg-muted)' }}>
        {t === 'contagem' ? `${unidade} · ` : ''}{recorte}{ultimo.calculoProprio ? ' · cálculo do Observatório' : ''}{ultimo.estimado ? ' · estimado' : ''}
      </p>
      <Sparkline pontos={s.pontos} />
      <div class="mt-auto flex flex-wrap items-center gap-2 text-xs">
        {v && anterior && (
          <span class="selo num" aria-label={`Variação desde ${anterior.ano}: ${v.texto}`}>
            <span aria-hidden="true">{v.sinal > 0 ? '▲' : v.sinal < 0 ? '▼' : '■'}</span>
            {v.texto} desde {anterior.ano}
          </span>
        )}
        {c.minimo !== undefined && (
          abaixo
            ? <span class="selo selo-alerta"><Icone nome="alerta" tamanho={13} />abaixo do mínimo de {c.minimo}%</span>
            : <span class="selo selo-ok"><Icone nome="ok" tamanho={13} />mínimo de {c.minimo}% cumprido</span>
        )}
      </div>
    </article>
  );
}

function Sparkline({ pontos }: { pontos: Ponto[] }) {
  const W = 220;
  const H = 40;
  const vs = pontos.filter(temValor).map((p) => p.valor as number);
  if (vs.length < 2) return <div style={{ height: H }} />;
  const anos = pontos.map((p) => p.ano);
  const a0 = Math.min(...anos);
  const a1 = Math.max(...anos);
  const y = escalaLinear(vs, [H - 4, 4], { zero: false, marcas: 2 });
  const x = (a: number) => 3 + ((a - a0) / Math.max(1, a1 - a0)) * (W - 6);
  const pts = pontos.map((p) => (temValor(p) ? { x: x(p.ano), y: y(p.valor as number) } : null));
  const ult = [...pts].reverse().find(Boolean)!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" aria-hidden="true" style={{ overflow: 'visible', marginBlock: '0.25rem' }}>
      <path d={caminhoComLacunas(pts)} fill="none" stroke="var(--c-juazeiro)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" />
      <circle cx={ult.x} cy={ult.y} r="3.2" fill="var(--c-juazeiro)" />
    </svg>
  );
}

/** Contagem animada até o valor (do zero na primeira vez, do valor anterior ao trocar de rede). */
function useContagem(alvo: number | null, visto: boolean, reduzido: boolean, indice: number): number {
  const [v, setV] = useState(alvo ?? 0);
  const atual = useRef(alvo ?? 0);
  const primeira = useRef(true);
  useEffect(() => {
    if (alvo === null) return;
    if (reduzido) { atual.current = alvo; setV(alvo); return; }
    if (!visto) {
      // Antes de aparecer na tela o cartão já mostra o número final (sem JS ele é o mesmo do HTML).
      atual.current = alvo; setV(alvo); return;
    }
    const de = primeira.current ? 0 : atual.current;
    primeira.current = false;
    const t0 = performance.now() + (de === 0 ? indice * 70 : 0);
    const dur = de === 0 ? 1100 : 650;
    let raf = 0;
    const passo = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - t0) / dur));
      const x = de + (alvo - de) * easeOut(k);
      atual.current = x;
      setV(k >= 1 ? alvo : x);
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [alvo, visto, reduzido]);
  return v;
}
