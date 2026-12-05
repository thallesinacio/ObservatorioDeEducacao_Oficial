// Cartão de um gráfico (ilha Preact): título com o recorte usado, legenda, gráfico, notas e ferramentas
// (ver dados, como ler, baixar CSV, copiar link). Reage ao seletor de rede global.
import { useMemo, useState } from 'preact/hooks';
import { corDaSerie, marcadorDaSerie, POR_ID, REDE_ROTULO, redeDoRecorte, rotuloRecorte } from '../lib/catalogo';
import type { Modo } from '../lib/catalogo';
import { baixarCsv } from '../lib/csv';
import { serieTemDado, temValor } from '../lib/dados';
import { arquivos, avisar, erroCarga, existeNaRede, grafico, definirRede, movimentoReduzido, pendente, rede, redeVisivel, tentarDeNovo } from '../lib/estado';
import { data, formatar } from '../lib/formato';
import { resumoGrafico } from '../lib/resumo';
import type { Grafico } from '../lib/tipos';
import { Icone } from './Icone';
import { AmostraLegenda } from './graficos/Marcador';
import { Plot, type SerieVisual } from './graficos/Plot';
import { TabelaDados } from './TabelaDados';
import { useHidratado } from '../lib/hidratacao';

const MODO_ROTULO: Record<Modo, string> = { empilhado: 'Empilhado', percentual: '100%', linhas: 'Linhas' };
const RECORTE_DA_REDE: Record<string, string> = { todas: 'toda a rede', municipal: 'rede municipal', privada: 'rede particular' };
const EIXO_ROTULO: Record<string, string> = { acesso: 'Acesso', fluxo: 'Fluxo', aprendizagem: 'Aprendizagem', financiamento: 'Financiamento' };

export default function CartaoGrafico({ id, nucleo = false }: { id: string; nucleo?: boolean }) {
  const cfg = POR_ID[id];
  const hidratado = useHidratado();
  // Na hidratação, igual ao HTML do build ("Toda a rede"); depois, a rede escolhida.
  const r = hidratado ? rede.value : 'todas';
  const rv = hidratado ? redeVisivel.value : 'todas';
  const pend = hidratado ? pendente.value : false;
  void arquivos.value; // assina as mudanças de dados
  const existe = existeNaRede(r, id);
  const g = existe === false ? null : grafico(pend ? rv : r, id) ?? grafico(rv, id);
  const comDado = g ? g.series.filter(serieTemDado) : [];

  const [modo, setModo] = useState<Modo | undefined>(cfg.modos?.[0]);
  const [eixoZero, setEixoZero] = useState(false);
  const [ocultas, setOcultas] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<string | null>(null);
  const [painel, setPainel] = useState<'dados' | 'como' | null>(null);

  const visuais: SerieVisual[] = useMemo(() => {
    if (!g) return [];
    return g.series.map((s, i) => ({ serie: s, cor: corDaSerie(s, g.series), marcador: marcadorDaSerie(i) }));
  }, [g]);
  // Série sem valor em nenhum ano (ex.: ensino médio na rede municipal) sai do desenho e vira nota.
  const vazias = visuais.filter((v) => !serieTemDado(v.serie));
  const visiveis = visuais.filter((v) => !ocultas.has(v.serie.serie) && serieTemDado(v.serie));

  const destaqueRede = cfg.destacaRede && r !== 'todas' ? visuais.find((v) => redeDoRecorte(v.serie.cod_recorte) === r)?.serie.serie ?? null : null;
  const destaque = hover ?? destaqueRede;

  // Total da educação básica (para a nota "soma das etapas exibidas").
  const total = cfg.somaComTotal ? grafico(pend ? rv : r, 'matriculas_total') : null;
  const totalMapa = useMemo(() => {
    const m = new Map<number, number>();
    total?.series[0]?.pontos.forEach((p) => temValor(p) && m.set(p.ano, p.valor as number));
    return m;
  }, [total]);

  const alternarSerie = (nome: string) =>
    setOcultas((o) => {
      const n = new Set(o);
      if (n.has(nome)) n.delete(nome);
      else if (visuais.length - n.size > 1) n.add(nome);
      return n;
    });

  const recortes = g ? [...new Set(g.series.map((s) => s.cod_recorte))] : [];
  const rotuloRec = cfg.destacaRede ? 'redes lado a lado' : cfg.eixo === 'financiamento' ? 'recursos da Prefeitura' : recortes.map(rotuloRecorte).join(' e ');
  const fontes = g ? [...new Set(g.series.map((s) => s.fonte))] : [];
  const temProprio = g?.series.some((s) => s.eh_calculo_proprio || s.pontos.some((p) => p.calculoProprio)) ?? false;
  const temEstimado = g?.series.some((s) => s.pontos.some((p) => p.estimado)) ?? false;
  const temLacuna = g?.series.some((s) => s.pontos.some((p) => p.lacuna)) ?? false;
  const truncavel = !!cfg.y?.zeroOpcional && (cfg.tipo === 'linha' || modo === 'linhas');

  const notaAutomatica = r === 'todas' && g && !cfg.destacaRede && !cfg.notaRede?.todas && !recortes.includes('total') && !recortes.some((c) => c.startsWith('subfuncao:'))
    ? `Este indicador não é publicado para o total do município: em “Toda a rede” o gráfico usa a ${recortes.map(rotuloRecorte).join(' e ')}.`
    : null;
  const notaRede = cfg.notaRede?.[r] ?? notaAutomatica;

  const notaSoma = useMemo(() => {
    if (!cfg.somaComTotal || !g) return null;
    const anos = [...new Set(g.series.flatMap((s) => s.pontos.map((p) => p.ano)))].sort((a, b) => b - a);
    for (const ano of anos) {
      const vals = g.series.map((s) => s.pontos.find((p) => p.ano === ano)?.valor ?? null);
      if (vals.some((v) => v === null) || !totalMapa.has(ano)) continue;
      const soma = (vals as number[]).reduce((a, b) => a + b, 0);
      const tot = totalMapa.get(ano)!;
      return { ano, soma, tot, dif: tot - soma };
    }
    return null;
  }, [g, totalMapa]);

  const somaIncompleta = cfg.tipo === 'empilhado' && modo === 'empilhado' && visiveis.length > 1 && (() => {
    const anos = new Set(visiveis.flatMap((v) => v.serie.pontos.map((p) => p.ano)));
    return [...anos].some((a) => visiveis.some((v) => { const p = v.serie.pontos.find((x) => x.ano === a); return !p || p.valor === null; }));
  })();
  const descricao = g ? `${cfg.titulo} (${rotuloRec}). ${resumoGrafico(g, cfg.casas)}` : cfg.titulo;
  const chaveDados = `${pend ? rv : r}|${modo}|${eixoZero}|${[...ocultas].join(',')}`;
  const legendaTabela = `${cfg.titulo}, ${REDE_ROTULO[r].longo.toLowerCase()} (${rotuloRec})`;

  const copiarLink = async () => {
    const url = new URL(location.href);
    url.hash = `g-${id}`;
    try {
      await navigator.clipboard.writeText(url.toString());
      avisar('Link copiado com a rede e o gráfico atuais');
    } catch {
      window.prompt('Copie o link:', url.toString());
    }
  };

  const estadoVazio = (() => {
    if (erroCarga.value && pend) {
      return (
        <div class="estado-vazio" role="alert">
          <Icone nome="alerta" tamanho={28} />
          <strong>Não foi possível carregar os dados desta rede</strong>
          <span>Verifique a conexão e tente de novo.</span>
          <button type="button" class="btn-ferramenta" onClick={tentarDeNovo}>Tentar de novo</button>
        </div>
      );
    }
    if (g && comDado.length) return null;
    const msg = cfg.ausencia?.[r] ?? 'Sem dado para esta rede nesta fonte.';
    const titulo = existe === false ? (r === 'privada' ? 'Não disponível para a rede particular' : 'Não disponível para esta rede') : 'Sem dado para esta rede';
    return (
      <div class="estado-vazio">
        <Icone nome="vazio" tamanho={28} />
        <strong>{titulo}</strong>
        <span style={{ maxWidth: '34rem' }}>{msg}</span>
        <span style={{ fontSize: '0.85rem' }}>O site nunca mostra zero no lugar de dado ausente.</span>
        {r !== 'todas' && existeNaRede('todas', id) && (
          <button type="button" class="btn-ferramenta" onClick={() => definirRede('todas')}>Ver em “Toda a rede” <Icone nome="seta" tamanho={16} /></button>
        )}
      </div>
    );
  })();

  return (
    <article class="cartao cartao-grafico" id={`g-${id}`} aria-labelledby={`t-${id}`} style={{ scrollMarginTop: 'calc(var(--header-h) + 1rem)' }}>
      <header class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="eyebrow" style={{ fontSize: '0.7rem' }}>{EIXO_ROTULO[cfg.eixo]}</span>
          {temProprio && <span class="selo selo-proprio"><Icone nome="calculo" tamanho={13} />Cálculo do Observatório</span>}
          {temEstimado && <span class="selo">Inclui valores estimados</span>}
        </div>
        <h3 id={`t-${id}`} class={nucleo ? 'text-xl md:text-2xl font-bold leading-snug' : 'text-lg md:text-xl font-bold leading-snug'}>
          {cfg.titulo}
          <span class="block text-sm font-semibold mt-1" style={{ color: 'var(--primary)', fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>
            {REDE_ROTULO[r].longo}{g && rotuloRec !== RECORTE_DA_REDE[r] ? <> · recorte usado: {rotuloRec}</> : null}
          </span>
        </h3>
        <p class="text-sm" style={{ color: 'var(--fg-muted)', maxWidth: '46rem' }}>{cfg.resumo}</p>
        {fontes.length > 0 && <p class="text-xs" style={{ color: 'var(--fg-muted)' }}>Fonte: {fontes.join('; ')}{g?.datas_coleta.length ? ` · coletado em ${data(g.datas_coleta[g.datas_coleta.length - 1])}` : ''}</p>}
      </header>

      {!estadoVazio && (
        <div class="flex flex-wrap items-center justify-between gap-3 mt-4">
          {visuais.filter((v) => serieTemDado(v.serie)).length > 1 ? (
            <div class="legenda" role="group" aria-label="Séries (clique para mostrar ou ocultar)">
              {visuais.filter((v) => serieTemDado(v.serie)).map((v) => (
                <button type="button" key={v.serie.serie} aria-pressed={!ocultas.has(v.serie.serie)} onClick={() => alternarSerie(v.serie.serie)}
                  onPointerEnter={() => setHover(v.serie.serie)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(v.serie.serie)} onBlur={() => setHover(null)}>
                  <AmostraLegenda tipo={v.marcador} cor={v.cor} barra={cfg.tipo !== 'linha' && modo !== 'linhas'} />
                  {v.serie.serie}
                </button>
              ))}
            </div>
          ) : cfg.referencia ? (
            <span class="inline-flex items-center gap-2 text-sm" style={{ color: 'var(--alerta)', fontWeight: 600 }}>
              <svg width="26" height="8" aria-hidden="true"><line x1="0" y1="4" x2="26" y2="4" stroke="currentColor" stroke-width="2" stroke-dasharray="5 4" /></svg>
              {cfg.referencia.rotulo}
            </span>
          ) : <span />}
          <div class="flex flex-wrap gap-2">
            {cfg.modos && (
              <div class="segmento" role="group" aria-label="Forma de exibição">
                {cfg.modos.map((m) => <button type="button" key={m} aria-pressed={modo === m} onClick={() => setModo(m)}>{MODO_ROTULO[m]}</button>)}
              </div>
            )}
            {truncavel && (
              <button type="button" class="btn-ferramenta" aria-pressed={eixoZero} onClick={() => setEixoZero((z) => !z)}>
                Eixo a partir de zero
              </button>
            )}
          </div>
        </div>
      )}

      <div class="mt-3">
        {estadoVazio ?? (
          <Plot id={id} config={cfg} series={visiveis} modo={modo} eixoZero={eixoZero} destaque={destaque} enfase={cfg.destaqueSerie}
            aoDestacar={setHover} reduzido={movimentoReduzido.value} chaveDados={chaveDados} pendente={pend}
            alto={nucleo} totalReferencia={cfg.somaComTotal ? totalMapa : undefined} descricao={descricao} />
        )}
      </div>

      <div class="mt-3 flex flex-col gap-1.5 text-xs" style={{ color: 'var(--fg-muted)' }}>
        {truncavel && !eixoZero && !estadoVazio && <p><strong>Atenção:</strong> o eixo vertical não começa em zero (marca em zigue-zague no eixo), o que amplia visualmente as variações. Use “Eixo a partir de zero” para ver a escala completa.</p>}
        {notaRede && <p>{notaRede}</p>}
        {r !== 'todas' && !cfg.destacaRede && g && comDado.length > 0 && cfg.eixo !== 'financiamento' && <p>A soma da rede municipal com a particular não dá o total: “Toda a rede” inclui também as redes estadual e federal.</p>}
        {vazias.map((v) => <p key={`v-${v.serie.serie}`}><strong>{v.serie.serie}:</strong> {v.serie.pontos.every((p) => p.status === 'nao_se_aplica') ? 'não se aplica' : 'sem dado'} nesta rede em todos os anos; a série não é desenhada (nunca vira zero).</p>)}
        {g?.series_ausentes?.map((a) => <p key={a.serie}><strong>{a.serie}:</strong> não há dado para a {rotuloRecorte(a.cod_recorte)} na fonte; a série foi ocultada.</p>)}
        {cfg.tipo === 'empilhado' && cfg.somaComTotal && modo !== 'linhas' && <p>As barras mostram a <strong>soma das etapas exibidas</strong>, não o total de matrículas.</p>}
        {notaSoma && notaSoma.dif !== 0 && (
          <p>Em {notaSoma.ano}, as etapas exibidas somam {formatar(notaSoma.soma, 'matrículas')} matrículas; o total da educação básica é {formatar(notaSoma.tot, 'matrículas')}. A diferença ({formatar(notaSoma.dif, 'matrículas')}) são matrículas de outras modalidades (como educação profissional e educação especial em classes exclusivas), que não aparecem neste gráfico.</p>
        )}
        {(temLacuna || temEstimado) && !estadoVazio && (
          <p>{temLacuna && <>“s/d” e linha interrompida = sem dado (nunca zero). </>}{temEstimado && <>Marcador vazado e traço pontilhado = valor estimado.</>}</p>
        )}
        {somaIncompleta && <p>* Soma incompleta: nesse ano alguma série não tem dado na fonte (a parte ausente não é tratada como zero).</p>}
        {cfg.notas?.map((t) => <p key={t}>{t}</p>)}
      </div>

      <div class="mt-4 flex flex-wrap gap-2" role="toolbar" aria-label={`Ferramentas do gráfico ${cfg.titulo}`}>
        <button type="button" class="btn-ferramenta" aria-expanded={painel === 'dados'} aria-controls={`p-${id}`} disabled={!g} onClick={() => setPainel((p) => (p === 'dados' ? null : 'dados'))}>
          <Icone nome="tabela" tamanho={16} />Ver dados
        </button>
        <button type="button" class="btn-ferramenta" aria-expanded={painel === 'como'} aria-controls={`p-${id}`} onClick={() => setPainel((p) => (p === 'como' ? null : 'como'))}>
          <Icone nome="info" tamanho={16} />Como ler
        </button>
        <button type="button" class="btn-ferramenta" disabled={!g} onClick={() => { if (g) { baixarCsv(g, r); avisar('CSV baixado'); } }}>
          <Icone nome="baixar" tamanho={16} />Baixar CSV
        </button>
        <button type="button" class="btn-ferramenta" onClick={copiarLink}>
          <Icone nome="link" tamanho={16} />Copiar link
        </button>
      </div>

      <div id={`p-${id}`}>
        {painel === 'dados' && g && <div class="painel-extra"><TabelaDados g={g} legenda={legendaTabela} casas={cfg.casas} /></div>}
        {painel === 'como' && <div class="painel-extra"><ComoLer g={g} rotuloRec={rotuloRec} /></div>}
      </div>
    </article>
  );
}

function ComoLer({ g, rotuloRec }: { g: Grafico | null; rotuloRec: string }) {
  if (!g) return <p class="text-sm" style={{ color: 'var(--fg-muted)' }}>Sem dado para esta rede.</p>;
  const porIndicador = new Map<string, Grafico['series']>();
  g.series.forEach((s) => porIndicador.set(s.cod_indicador, [...(porIndicador.get(s.cod_indicador) ?? []), s]));
  return (
    <div class="grid gap-4 text-sm" style={{ maxWidth: '52rem' }}>
      {[...porIndicador.values()].map((ss) => {
        const s = ss[0];
        const refs = [...new Set(ss.flatMap((x) => x.pontos.map((p) => p.referencia)).filter(Boolean))] as string[];
        const coletas = [...new Set(ss.flatMap((x) => x.pontos.map((p) => p.dataColeta)).filter(Boolean))] as string[];
        return (
          <dl key={s.cod_indicador} class="grid gap-1.5" style={{ gridTemplateColumns: 'minmax(7rem, auto) 1fr' }}>
            <dt style={{ color: 'var(--fg-muted)' }}>Indicador</dt><dd class="font-semibold">{s.indicador} <span style={{ color: 'var(--fg-muted)', fontWeight: 400 }}>({s.cod_indicador})</span></dd>
            <dt style={{ color: 'var(--fg-muted)' }}>Fórmula</dt><dd>{s.formula ?? '—'}</dd>
            <dt style={{ color: 'var(--fg-muted)' }}>Nota metodológica</dt><dd>{s.nota_metodologica ?? '—'}</dd>
            <dt style={{ color: 'var(--fg-muted)' }}>Fonte</dt><dd>{s.fonte}</dd>
            {refs.length > 0 && <><dt style={{ color: 'var(--fg-muted)' }}>Referência</dt><dd>{refs.map((t) => <span key={t} class="block">{t}</span>)}</dd></>}
            <dt style={{ color: 'var(--fg-muted)' }}>Unidade</dt><dd>{s.unidade}</dd>
            <dt style={{ color: 'var(--fg-muted)' }}>Recorte</dt><dd>{rotuloRec}</dd>
            <dt style={{ color: 'var(--fg-muted)' }}>Data da coleta</dt><dd>{coletas.map(data).join(', ') || '—'}</dd>
            {s.eh_calculo_proprio && <><dt style={{ color: 'var(--fg-muted)' }}>Atenção</dt><dd style={{ color: 'var(--accent-text)' }}>Cálculo do Observatório: não é número oficial.</dd></>}
          </dl>
        );
      })}
      <p style={{ color: 'var(--fg-muted)' }}>Valor vazio significa sem dado ou não se aplica: aparece como lacuna (“s/d”, linha interrompida), nunca como zero. Os números são os da camada <code>bi</code> do banco do Observatório, sem arredondamento; o gráfico só formata para exibir.</p>
    </div>
  );
}
