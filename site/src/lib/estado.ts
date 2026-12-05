// Estado compartilhado entre as ilhas: rede escolhida (sincronizada com ?rede= na URL) e dados carregados.
import { computed, signal } from '@preact/signals';
import { carregarRede, expandirGrafico, semearCache } from './dados';
import type { ArquivoRede, Grafico, Rede } from './tipos';
import { REDES } from './tipos';

const ehNavegador = typeof window !== 'undefined';

export function redeDaUrl(): Rede {
  if (!ehNavegador) return 'todas';
  const v = new URLSearchParams(location.search).get('rede');
  if (v === 'particular') return 'privada';
  return (REDES as string[]).includes(v ?? '') ? (v as Rede) : 'todas';
}

function arquivoInicial(): Partial<Record<Rede, ArquivoRede>> {
  if (!ehNavegador) return {};
  const el = document.getElementById('dados-todas');
  if (!el?.textContent) return {};
  const a = JSON.parse(el.textContent) as ArquivoRede;
  semearCache('todas', a);
  return { todas: a };
}

export const rede = signal<Rede>(redeDaUrl());
export const arquivos = signal<Partial<Record<Rede, ArquivoRede>>>(arquivoInicial());
export const erroCarga = signal<string | null>(null);

/** Usado no build (SSR): os dados de "todas" entram direto, sem fetch. */
export function definirDadosServidor(a: ArquivoRede): void {
  arquivos.value = { ...arquivos.value, todas: a };
}

/** Rede cujos dados estão de fato na tela (a escolhida, ou a anterior enquanto carrega). */
const redeExibida = signal<Rede>('todas');
export const pendente = computed(() => rede.value !== redeExibida.value);
export const redeVisivel = computed(() => redeExibida.value);

async function garantir(r: Rede): Promise<void> {
  if (arquivos.value[r]) {
    redeExibida.value = r;
    return;
  }
  try {
    const a = await carregarRede(r);
    arquivos.value = { ...arquivos.value, [r]: a };
    erroCarga.value = null;
    if (rede.value === r) redeExibida.value = r;
  } catch (e) {
    erroCarga.value = (e as Error).message;
  }
}

export function definirRede(r: Rede): void {
  if (r === rede.value && redeExibida.value === r) return;
  rede.value = r;
  if (ehNavegador) {
    const url = new URL(location.href);
    if (r === 'todas') url.searchParams.delete('rede');
    else url.searchParams.set('rede', r);
    history.replaceState(history.state, '', url);
    document.documentElement.dataset.rede = r;
  }
  void garantir(r);
}

export function tentarDeNovo(): void {
  void garantir(rede.value);
}

if (ehNavegador) {
  if (rede.value !== 'todas') void garantir(rede.value);
  // Pré-carrega as outras redes quando o navegador estiver ocioso: a troca fica instantânea.
  const ocioso = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 2500));
  const conexao = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!conexao?.saveData) ocioso(() => REDES.forEach((r) => void carregarRede(r).catch(() => undefined)));
}

const cacheGraficos = new Map<string, Grafico | null>();
export function grafico(r: Rede, id: string): Grafico | null {
  const a = arquivos.value[r];
  if (!a) return null;
  const chave = `${r}|${id}`;
  if (!cacheGraficos.has(chave)) {
    const g = a.graficos[id];
    cacheGraficos.set(chave, g ? expandirGrafico(g) : null);
  }
  return cacheGraficos.get(chave) ?? null;
}

export function existeNaRede(r: Rede, id: string): boolean | undefined {
  const a = arquivos.value[r];
  return a ? Boolean(a.graficos[id]) : undefined;
}

// Movimento reduzido (e celulares com pouca memória ou economia de dados: menos efeitos).
function prefereReduzido(): boolean {
  if (!ehNavegador) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export const movimentoReduzido = signal(prefereReduzido());
if (ehNavegador) {
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => (movimentoReduzido.value = e.matches));
}

// Aviso breve (link copiado, CSV baixado).
export const aviso = signal<{ texto: string; id: number } | null>(null);
let idAviso = 0;
export function avisar(texto: string): void {
  const id = ++idAviso;
  aviso.value = { texto, id };
  setTimeout(() => {
    if (aviso.value?.id === id) aviso.value = null;
  }, 3200);
}
