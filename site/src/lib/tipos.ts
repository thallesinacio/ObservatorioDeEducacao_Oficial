// Formato dos arquivos em public/data (gerados por src/observatorio/exportar_site.py).

export type Rede = 'todas' | 'municipal' | 'privada';
export const REDES: Rede[] = ['todas', 'municipal', 'privada'];

export type Status = 'observado' | 'estimado' | 'sem_dado' | 'nao_se_aplica' | string;

export interface PontoBruto {
  ano: number;
  valor: number | null;
  status?: Status;
  calculo_proprio?: boolean;
  nota?: string | null;
  referencia?: string | null;
  data_coleta?: string | null;
  id_versao?: number | null;
}

export interface Ponto {
  ano: number;
  valor: number | null;
  status: Status;
  estimado: boolean;
  lacuna: boolean;
  calculoProprio: boolean;
  nota: string | null;
  referencia: string | null;
  dataColeta: string | null;
  idVersao: number | null;
}

export interface SerieBruta {
  serie: string;
  ordem: number;
  cod_territorio: string;
  cod_recorte: string;
  rotulo_recorte: string;
  cod_indicador: string;
  cod_etapa: string;
  indicador: string;
  unidade: string;
  formula: string | null;
  nota_metodologica: string | null;
  fonte: string;
  eh_calculo_proprio: boolean;
  padrao: Required<Omit<PontoBruto, 'ano' | 'valor'>>;
  pontos: PontoBruto[];
}

export interface Serie extends Omit<SerieBruta, 'pontos' | 'padrao'> {
  pontos: Ponto[];
}

export interface GraficoBruto {
  grafico: string;
  titulo: string;
  pagina: string;
  ordem_pagina: number;
  unidade: string;
  recortes: string[];
  datas_coleta: string[];
  series: SerieBruta[];
  series_ausentes?: { serie: string; cod_territorio: string; cod_recorte: string }[];
}

export interface Grafico extends Omit<GraficoBruto, 'series'> {
  series: Serie[];
}

export interface Destaque {
  rede: Rede;
  grafico: string;
  serie: string;
  titulo: string;
  cod_recorte: string;
  ano_mais_recente: number;
  valor: number;
  unidade: string;
  eh_estimado: boolean;
  eh_calculo_proprio: boolean;
  fonte: string;
  rotulo: string;
}

export interface ArquivoRede {
  versao_esquema: number;
  rede: Rede;
  graficos: Record<string, GraficoBruto>;
  destaques: Destaque[];
}

export interface Manifesto {
  versao_esquema: number;
  gerado_em: string;
  versao_calculo_indicadores: string;
  versoes_dados: number[];
  ultima_coleta: string | null;
  primeira_coleta: string | null;
  redes: { rede: Rede; arquivo: string; sha256: string }[];
  fontes: { fonte: string; orgao: string; primeiro_ano: number | null; ultimo_ano: number | null; arquivos: number; ultima_coleta: string; ultimo_status: string }[];
  dados_de_exemplo: boolean;
}
