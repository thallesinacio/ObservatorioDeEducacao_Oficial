// Catálogo dos gráficos do site: como cada "grafico" de bi.painel_serie_rede é desenhado.
// Os números vêm sempre dos JSON; aqui ficam só tipo de gráfico, escala, textos de leitura e
// as mensagens para quando a combinação gráfico x rede não existe na fonte.
import type { Rede, Serie } from './tipos';

export type Eixo = 'acesso' | 'fluxo' | 'aprendizagem' | 'financiamento';
export type TipoGrafico = 'linha' | 'colunas' | 'empilhado' | 'agrupado';
export type Modo = 'empilhado' | 'percentual' | 'linhas';

export interface ConfigGrafico {
  id: string;
  eixo: Eixo;
  nucleo?: boolean;
  titulo: string;
  resumo: string;
  tipo: TipoGrafico;
  casas?: number;
  /** Escala do eixo Y. Colunas sempre começam em zero. */
  y?: { min?: number; max?: number; zeroOpcional?: boolean };
  referencia?: { valor: number; rotulo: string; alertaAbaixo?: boolean };
  destaqueSerie?: string;
  /** Mostra na dica a diferença de Juazeiro para o Brasil. */
  lacunaBrasil?: boolean;
  modos?: Modo[];
  /** Compara a soma das séries com o total de matrículas (nota "soma das etapas exibidas"). */
  somaComTotal?: boolean;
  /** Gráficos que já mostram as redes lado a lado: destacam a rede escolhida no seletor. */
  destacaRede?: boolean;
  ausencia?: Partial<Record<Rede, string>>;
  notaRede?: Partial<Record<Rede, string>>;
  notas?: string[];
}

const PREFEITURA = 'Recursos da Prefeitura de Juazeiro: o financiamento não se divide entre redes, por isso é o mesmo em "Toda a rede" e na rede municipal.';
const NAO_PRIVADA_FIN = 'Este indicador não se aplica à rede particular: mede recursos públicos aplicados pela Prefeitura.';
const POPULACIONAL = 'Indicador populacional (matrículas ÷ população da faixa etária): não se divide por rede de ensino.';
const IDEB_PRIVADA = 'O INEP não divulga Ideb da rede particular de Juazeiro. Bahia e Brasil aparecem só como referência.';
const SO_TOTAL_SINOPSE = 'A Sinopse do INEP traz este indicador só para o total do município, não por rede.';

export const CATALOGO: ConfigGrafico[] = [
  // ---------------------------------------------------------------- Acesso
  {
    id: 'matriculas_total', eixo: 'acesso', nucleo: true, tipo: 'linha',
    titulo: 'Matrículas na educação básica em Juazeiro',
    resumo: 'Total de matrículas em todas as etapas e modalidades, por ano do Censo Escolar.',
    y: { zeroOpcional: true },
  },
  {
    id: 'matriculas_etapa', eixo: 'acesso', nucleo: true, tipo: 'empilhado', modos: ['empilhado', 'percentual', 'linhas'],
    titulo: 'Matrículas por etapa de ensino em Juazeiro',
    resumo: 'Como as matrículas se distribuem entre creche, pré-escola, ensino fundamental, ensino médio e EJA.',
    somaComTotal: true,
  },
  {
    id: 'acesso_taxas', eixo: 'acesso', tipo: 'linha', y: { min: 0 },
    titulo: 'Taxa de atendimento escolar por faixa etária (%) em Juazeiro',
    resumo: 'Matrículas de cada faixa de idade divididas pela população estimada da mesma faixa.',
    ausencia: { municipal: POPULACIONAL, privada: POPULACIONAL },
    notas: ['Valores acima de 100% podem ocorrer: a matrícula é contada no município da escola e a população é estimada.'],
  },
  {
    id: 'matriculas_rede', eixo: 'acesso', tipo: 'empilhado', destacaRede: true, modos: ['empilhado', 'percentual', 'linhas'],
    titulo: 'Matrículas por rede de ensino em Juazeiro',
    resumo: 'Quanto cada rede (municipal, estadual, federal e particular) responde pelas matrículas da educação básica.',
  },
  {
    id: 'escolas_total', eixo: 'acesso', tipo: 'colunas',
    titulo: 'Escolas em atividade em Juazeiro',
    resumo: 'Número de escolas em atividade segundo o Censo Escolar.',
  },
  {
    id: 'escolas_rede', eixo: 'acesso', tipo: 'empilhado', destacaRede: true, modos: ['empilhado', 'linhas'],
    titulo: 'Escolas em atividade por rede em Juazeiro',
    resumo: 'Escolas municipais, estaduais, federais e particulares em atividade.',
  },
  {
    id: 'tempo_integral', eixo: 'acesso', tipo: 'linha', y: { min: 0 },
    titulo: 'Matrículas em tempo integral (%) em Juazeiro',
    resumo: 'Parcela das matrículas do ensino regular (infantil, fundamental e médio) com 35 horas semanais ou mais, segundo o INEP.',
    ausencia: { privada: 'O indicador de tempo integral do Observatório é calculado só para as escolas públicas.' },
  },
  {
    id: 'educacao_especial', eixo: 'acesso', tipo: 'linha', y: { min: 0, max: 100 },
    titulo: 'Educação especial em classes comuns (%) em Juazeiro',
    resumo: 'Estudantes da educação especial matriculados em classes comuns (inclusão), sobre o total da educação especial.',
  },
  {
    id: 'infraestrutura', eixo: 'acesso', tipo: 'linha', destacaRede: true, y: { min: 0, max: 100 },
    titulo: 'Índice de infraestrutura escolar (0 a 100) em Juazeiro',
    resumo: 'Média, por rede, de cinco itens presentes nas escolas: internet, biblioteca ou sala de leitura, laboratório, quadra de esportes e algum recurso de acessibilidade.',
  },
  // ---------------------------------------------------------------- Fluxo
  {
    id: 'distorcao_comparacao', eixo: 'fluxo', nucleo: true, tipo: 'linha', y: { min: 0 },
    titulo: 'Distorção idade-série no ensino fundamental (%)',
    resumo: 'Estudantes com 2 anos ou mais de atraso escolar. Juazeiro comparado com Bahia e Brasil.',
  },
  {
    id: 'abandono_etapa', eixo: 'fluxo', nucleo: true, tipo: 'linha', y: { min: 0 }, destaqueSerie: 'Ensino médio',
    titulo: 'Taxa de abandono escolar por etapa (%) em Juazeiro',
    resumo: 'Estudantes que deixaram de frequentar a escola durante o ano letivo.',
    notas: ['A rede municipal não oferece ensino médio: nessa rede a série aparece como "não se aplica".'],
  },
  {
    id: 'aprovacao_etapa', eixo: 'fluxo', tipo: 'linha', y: { min: 0, max: 100 },
    titulo: 'Taxa de aprovação por etapa (%) em Juazeiro',
    resumo: 'Estudantes aprovados ao fim do ano letivo, por etapa.',
  },
  {
    id: 'distorcao_etapa', eixo: 'fluxo', tipo: 'linha', y: { min: 0 },
    titulo: 'Distorção idade-série por etapa (%) em Juazeiro',
    resumo: 'Atraso escolar de 2 anos ou mais nos anos iniciais, anos finais e ensino médio.',
  },
  // ---------------------------------------------------------------- Aprendizagem
  {
    id: 'ideb_ai', eixo: 'aprendizagem', nucleo: true, tipo: 'agrupado', y: { min: 0, max: 10 }, lacunaBrasil: true,
    titulo: 'Ideb dos anos iniciais do ensino fundamental',
    resumo: 'Índice de 0 a 10 que combina aprendizagem (Saeb) e fluxo (aprovação). Divulgado a cada dois anos.',
    ausencia: { privada: IDEB_PRIVADA },
  },
  {
    id: 'ideb_af', eixo: 'aprendizagem', tipo: 'agrupado', y: { min: 0, max: 10 }, lacunaBrasil: true,
    titulo: 'Ideb dos anos finais do ensino fundamental',
    resumo: 'Índice de 0 a 10 para o 9º ano, combinando Saeb e aprovação.',
    ausencia: { privada: IDEB_PRIVADA },
  },
  {
    id: 'ideb_em', eixo: 'aprendizagem', tipo: 'agrupado', y: { min: 0, max: 10 }, lacunaBrasil: true,
    titulo: 'Ideb do ensino médio',
    resumo: 'Índice de 0 a 10 para a 3ª série do ensino médio. O Ideb municipal do ensino médio só existe a partir de 2017.',
    ausencia: {
      municipal: 'A rede municipal de Juazeiro não oferece ensino médio.',
      privada: IDEB_PRIVADA,
    },
  },
  {
    id: 'ideb_meta_municipal', eixo: 'aprendizagem', tipo: 'linha', y: { min: 0, max: 10 },
    titulo: 'Ideb dos anos iniciais: observado x meta (rede municipal)',
    resumo: 'Ideb da rede municipal de Juazeiro comparado com a meta projetada pelo INEP (metas publicadas até 2021).',
    ausencia: { privada: 'Metas do Ideb não são publicadas para a rede particular.' },
    notaRede: { todas: 'Este gráfico é sempre da rede municipal (as metas do INEP são por rede).' },
  },
  {
    id: 'saeb_ai_municipal', eixo: 'aprendizagem', tipo: 'linha', y: { zeroOpcional: true },
    titulo: 'Saeb do 5º ano: proficiência média (rede municipal)',
    resumo: 'Nota média dos estudantes do 5º ano da rede municipal na escala do Saeb.',
    ausencia: { privada: 'O Saeb por rede municipal não tem equivalente divulgado para a rede particular de Juazeiro.' },
    notaRede: { todas: 'Este gráfico é sempre da rede municipal.' },
  },
  {
    id: 'docentes_superior', eixo: 'aprendizagem', tipo: 'linha', y: { min: 0, max: 100 },
    titulo: 'Docentes com curso superior (%)',
    resumo: 'Docentes da educação básica com graduação. Juazeiro comparado com Bahia e Brasil.',
  },
  {
    id: 'docentes_pos', eixo: 'aprendizagem', tipo: 'linha', y: { min: 0, max: 100 },
    titulo: 'Docentes com pós-graduação (%)',
    resumo: 'Docentes da educação básica com especialização, mestrado ou doutorado.',
    ausencia: { municipal: SO_TOTAL_SINOPSE, privada: SO_TOTAL_SINOPSE },
  },
  {
    id: 'afd_grupo1', eixo: 'aprendizagem', tipo: 'linha', y: { min: 0, max: 100 },
    titulo: 'Docentes com formação adequada à disciplina (%) em Juazeiro',
    resumo: 'Disciplinas ministradas por docentes com licenciatura na mesma área (grupo 1 do indicador AFD do INEP).',
  },
  {
    id: 'alunos_turma', eixo: 'aprendizagem', tipo: 'linha', y: { min: 0 },
    titulo: 'Média de alunos por turma em Juazeiro',
    resumo: 'Número médio de alunos por turma, por etapa.',
  },
  // ---------------------------------------------------------------- Financiamento
  {
    id: 'mde', eixo: 'financiamento', nucleo: true, tipo: 'colunas', casas: 2,
    referencia: { valor: 25, rotulo: 'Mínimo constitucional (25%)', alertaAbaixo: true },
    titulo: 'Receita de impostos aplicada em educação – MDE (%)',
    resumo: 'Percentual da receita de impostos e transferências aplicado em manutenção e desenvolvimento do ensino, declarado pelo município ao SIOPE. A Constituição exige no mínimo 25%.',
    ausencia: { privada: NAO_PRIVADA_FIN }, notaRede: { todas: PREFEITURA, municipal: PREFEITURA },
  },
  {
    id: 'investimento_aluno', eixo: 'financiamento', tipo: 'linha', y: { min: 0 },
    titulo: 'Investimento por aluno (R$) em Juazeiro',
    resumo: 'Despesa em educação dividida pelas matrículas: o indicador oficial do SIOPE e o cálculo do Observatório para a rede municipal.',
    ausencia: { privada: NAO_PRIVADA_FIN }, notaRede: { todas: PREFEITURA, municipal: PREFEITURA },
  },
  {
    id: 'fundeb', eixo: 'financiamento', tipo: 'colunas',
    titulo: 'Recursos do Fundeb recebidos (R$) por Juazeiro',
    resumo: 'Transferências do Fundeb e complementação da União declaradas ao SIOPE. Valores nominais (sem correção pela inflação).',
    ausencia: { privada: NAO_PRIVADA_FIN }, notaRede: { todas: PREFEITURA, municipal: PREFEITURA },
  },
  {
    id: 'despesa_educacao', eixo: 'financiamento', tipo: 'colunas',
    titulo: 'Despesa liquidada em educação (R$) em Juazeiro',
    resumo: 'Despesa da função 12 (Educação) do município. Valores nominais (sem correção pela inflação).',
    ausencia: { privada: NAO_PRIVADA_FIN }, notaRede: { todas: PREFEITURA, municipal: PREFEITURA },
  },
  {
    id: 'despesa_subfuncao', eixo: 'financiamento', tipo: 'empilhado', modos: ['empilhado', 'percentual', 'linhas'],
    titulo: 'Despesa em educação por subfunção (R$) em Juazeiro',
    resumo: 'Como a despesa liquidada em educação se divide entre ensino fundamental, educação infantil, administração e outras subfunções.',
    ausencia: { privada: NAO_PRIVADA_FIN }, notaRede: { todas: PREFEITURA, municipal: PREFEITURA },
  },
];

export const POR_ID: Record<string, ConfigGrafico> = Object.fromEntries(CATALOGO.map((c) => [c.id, c]));

export const EIXOS: { id: Eixo; nome: string; descricao: string; inclui: string }[] = [
  { id: 'acesso', nome: 'Acesso', descricao: 'Quem está na escola, em que etapa e em que rede.', inclui: 'Matrículas, escolas, atendimento, tempo integral, inclusão e infraestrutura' },
  { id: 'fluxo', nome: 'Fluxo', descricao: 'Como os estudantes avançam: aprovação, abandono e atraso escolar.', inclui: 'Aprovação, abandono e distorção idade-série' },
  { id: 'aprendizagem', nome: 'Aprendizagem', descricao: 'O que os estudantes aprendem e quem ensina.', inclui: 'Ideb, Saeb e formação docente' },
  { id: 'financiamento', nome: 'Financiamento', descricao: 'Quanto o município aplica em educação e de onde vêm os recursos.', inclui: 'MDE, Fundeb, despesa e investimento por aluno' },
];

export const REDE_ROTULO: Record<Rede, { longo: string; medio: string; curto: string }> = {
  todas: { longo: 'Toda a rede', medio: 'Toda a rede', curto: 'Todas' },
  municipal: { longo: 'Rede pública municipal', medio: 'Pública municipal', curto: 'Municipal' },
  privada: { longo: 'Rede particular', medio: 'Particular', curto: 'Particular' },
};

export const RECORTE_ROTULO: Record<string, string> = {
  total: 'toda a rede',
  'rede:publica': 'rede pública (municipal, estadual e federal)',
  'rede:municipal': 'rede municipal',
  'rede:estadual': 'rede estadual',
  'rede:federal': 'rede federal',
  'rede:privada': 'rede particular',
};
export function rotuloRecorte(cod: string): string {
  if (RECORTE_ROTULO[cod]) return RECORTE_ROTULO[cod];
  if (cod.startsWith('subfuncao:')) return 'por subfunção';
  return cod;
}

const TERRITORIO_COR: Record<string, string> = { '2918407': 'juazeiro', '29': 'bahia', '1': 'brasil' };
const RECORTE_COR: Record<string, string> = {
  'rede:municipal': 'municipal', 'rede:estadual': 'estadual', 'rede:federal': 'federal', 'rede:privada': 'privada', 'rede:publica': 'juazeiro',
};
const REDE_DO_RECORTE: Record<string, Rede> = { 'rede:municipal': 'municipal', 'rede:privada': 'privada' };
export const redeDoRecorte = (cod: string): Rede | undefined => REDE_DO_RECORTE[cod];

/** Cor fixa da série: território quando compara territórios; etapa; rede; senão paleta de apoio. */
export function corDaSerie(s: Serie, todas: Serie[]): string {
  const varia = (f: (x: Serie) => string) => new Set(todas.map(f)).size > 1;
  if (varia((x) => x.cod_territorio)) return `var(--c-${TERRITORIO_COR[s.cod_territorio] ?? 's1'})`;
  if (s.cod_indicador === 'C1.meta') return 'var(--c-meta)';
  if (varia((x) => x.cod_etapa) && ['inf_cre', 'inf_pre', 'fund_ai', 'fund_af', 'med', 'eja'].includes(s.cod_etapa)) return `var(--c-${s.cod_etapa})`;
  if (varia((x) => x.cod_recorte) && RECORTE_COR[s.cod_recorte]) return `var(--c-${RECORTE_COR[s.cod_recorte]})`;
  if (todas.length === 1) return 'var(--c-juazeiro)';
  const i = todas.indexOf(s);
  return `var(--c-s${(i % 6) + 1})`;
}

export type Marcador = 'circulo' | 'quadrado' | 'triangulo' | 'losango' | 'triangulo-inv' | 'cruz';
const MARCADORES: Marcador[] = ['circulo', 'quadrado', 'triangulo', 'losango', 'triangulo-inv', 'cruz'];
export const marcadorDaSerie = (i: number): Marcador => MARCADORES[i % MARCADORES.length];
