// Seletor global de rede (segmented control). Fica no cabeçalho fixo; a escolha vai para ?rede= na URL.
import { useEffect, useRef, useState } from 'preact/hooks';
import { REDE_ROTULO } from '../lib/catalogo';
import { definirRede, pendente, rede } from '../lib/estado';
import { REDES, type Rede } from '../lib/tipos';
import { useHidratado } from '../lib/hidratacao';

const COR: Record<Rede, string> = { todas: 'var(--c-juazeiro)', municipal: 'var(--c-municipal)', privada: 'var(--c-privada)' };

export default function SeletorRede() {
  const hidratado = useHidratado();
  const atual = hidratado ? rede.value : 'todas';
  const i = REDES.indexOf(atual);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [anuncio, setAnuncio] = useState('');
  const primeira = useRef(true);
  // Posição e largura da pílula medidas no botão ativo: os botões podem ter larguras diferentes
  // (no desktop cada um tem a largura do próprio rótulo). Antes de medir, vale o CSS (três terços).
  const [geo, setGeo] = useState<{ x: number; w: number } | null>(null);
  useEffect(() => {
    const medir = () => {
      const b = refs.current[i];
      if (b && b.offsetWidth) setGeo({ x: b.offsetLeft, w: b.offsetWidth });
    };
    medir();
    const ro = new ResizeObserver(medir);
    refs.current.forEach((b) => b && ro.observe(b));
    return () => ro.disconnect();
  }, [i]);

  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    setAnuncio(`Mostrando ${REDE_ROTULO[atual].longo}. Todos os cartões e gráficos foram atualizados.`);
  }, [atual]);

  const aoTeclar = (ev: KeyboardEvent) => {
    const passo = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
    if (!passo) return;
    ev.preventDefault();
    const prox = REDES[(i + passo + REDES.length) % REDES.length];
    definirRede(prox);
    refs.current[REDES.indexOf(prox)]?.focus();
  };

  return (
    <div class="w-full lg:w-auto">
      <div class="seletor" role="radiogroup" aria-label="Rede de ensino exibida em todo o site" aria-busy={hidratado && pendente.value} onKeyDown={aoTeclar} style={{ ['--i' as string]: i }}>
        <span class="seletor-pilula" aria-hidden="true" data-medida={geo ? '1' : undefined}
          style={geo ? { width: `${geo.w}px`, transform: `translateX(${geo.x}px)` } : undefined} />
        {REDES.map((r, k) => (
          <button
            type="button"
            key={r}
            ref={(el) => { refs.current[k] = el; }}
            role="radio"
            aria-checked={r === atual}
            aria-label={REDE_ROTULO[r].longo}
            tabIndex={r === atual ? 0 : -1}
            onClick={() => definirRede(r)}
          >
            <span class="ponto" style={{ background: COR[r] }} aria-hidden="true" />
            <span class="sm:hidden">{REDE_ROTULO[r].curto}</span>
            <span class="hidden sm:inline xl:hidden">{REDE_ROTULO[r].longo}</span>
            <span class="hidden xl:inline" title={REDE_ROTULO[r].longo}>{REDE_ROTULO[r].medio}</span>
          </button>
        ))}
      </div>
      <p class="sr-only" aria-live="polite">{anuncio}</p>
    </div>
  );
}
