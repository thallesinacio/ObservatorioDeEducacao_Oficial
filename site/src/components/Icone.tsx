// Ícones SVG de traço único (1,75 px, cantos arredondados), no estilo Lucide/Phosphor.
// Decorativos ao lado de texto visível: aria-hidden.
const CAMINHOS: Record<string, string> = {
  tabela: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01',
  baixar: 'M12 4v11M7 10.5l5 5 5-5M4 19.5h16',
  link: 'M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1',
  alerta: 'M12 3.5l9.5 16.5h-19zM12 10v4.5M12 17.5v.01',
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  sol: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4',
  lua: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  fechar: 'M6 6l12 12M18 6L6 18',
  seta: 'M5 12h14M13 6l6 6-6 6',
  baixo: 'M6 9l6 6 6-6',
  vazio: 'M4 20L20 4M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  calculo: 'M5 4h14v16H5zM8 8h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01',
  escola: 'M3 9.5L12 5l9 4.5-9 4.5zM7 11.5v4.5c0 1 2.2 2.5 5 2.5s5-1.5 5-2.5v-4.5M21 9.5v5',
  fonte: 'M6 3.5h9l4 4V20.5H6zM14.5 3.5v4.5H19M9 12h7M9 16h7',
  sistema: 'M4 5h16v11H4zM9 20h6M12 16v4',
};

export function Icone({ nome, tamanho = 18, classe = '' }: { nome: keyof typeof CAMINHOS | string; tamanho?: number; classe?: string }) {
  return (
    <svg class={classe} width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d={CAMINHOS[nome] ?? ''} />
    </svg>
  );
}
