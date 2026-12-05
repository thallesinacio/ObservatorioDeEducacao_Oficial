import { aviso } from '../lib/estado';

/** Aviso breve (link copiado, CSV baixado). Não rouba o foco; anunciado por aria-live. */
export default function Aviso() {
  const a = aviso.value;
  return (
    <div class="aviso-toast" role="status" aria-live="polite" data-visivel={a ? '1' : '0'}>
      {a?.texto ?? ''}
    </div>
  );
}
