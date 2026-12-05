-- Camada bi: os gráficos do painel com o filtro de rede de ensino (usado pelo site).
-- bi.painel_serie fica como está (o Power BI usa). Aqui cada gráfico aparece até três vezes,
-- uma por opção do seletor do site:
--   todas     -> recorte "total" (ou o recorte mais amplo publicado, ex.: Ideb = rede pública)
--   municipal -> recorte "rede:municipal"
--   privada   -> recorte "rede:privada"
-- O recorte de fato usado em cada série está na coluna cod_recorte (o site mostra no título).
-- Quando a combinação não existe na fonte, a coluna do mapa fica vazia e a série não entra:
-- o site mostra "sem dado para esta rede", nunca zero. Lacunas da fonte (sem_dado, nao_se_aplica)
-- continuam como linhas com valor vazio.
-- Financiamento (MDE, Fundeb, despesa, investimento por aluno) é dado da Prefeitura: aparece em
-- "todas" e em "municipal" com o mesmo recorte, e não existe em "privada".

CREATE VIEW bi.painel_mapa_rede AS
WITH mapa (pagina, ordem_pagina, grafico, titulo, cod_indicador, cod_etapa, cod_territorio, serie, ordem_serie,
           rec_todas, rec_municipal, rec_privada) AS (
  VALUES
  -- 1. Acesso e matrículas ------------------------------------------------------------------------
  -- Taxas de atendimento: indicador populacional (matrícula / população), não se divide por rede.
  ('1. Acesso e matrículas', 1, 'acesso_taxas', 'Taxa de atendimento escolar por faixa etária (%) - Juazeiro', 'A1', 'total', '2918407', '0 a 3 anos', 1, 'total', NULL, NULL),
  ('1. Acesso e matrículas', 1, 'acesso_taxas', 'Taxa de atendimento escolar por faixa etária (%) - Juazeiro', 'A2', 'total', '2918407', '4 a 5 anos', 2, 'total', NULL, NULL),
  ('1. Acesso e matrículas', 1, 'acesso_taxas', 'Taxa de atendimento escolar por faixa etária (%) - Juazeiro', 'A3', 'total', '2918407', '6 a 14 anos', 3, 'total', NULL, NULL),
  ('1. Acesso e matrículas', 1, 'acesso_taxas', 'Taxa de atendimento escolar por faixa etária (%) - Juazeiro', 'A4', 'total', '2918407', '15 a 17 anos', 4, 'total', NULL, NULL),
  ('1. Acesso e matrículas', 1, 'matriculas_total', 'Matrículas na educação básica - Juazeiro', 'A6', 'bas', '2918407', 'Juazeiro', 1, 'total', 'rede:municipal', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'matriculas_etapa', 'Matrículas por etapa - Juazeiro', 'A6', 'inf_cre', '2918407', 'Creche', 1, 'total', 'rede:municipal', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'matriculas_etapa', 'Matrículas por etapa - Juazeiro', 'A6', 'inf_pre', '2918407', 'Pré-escola', 2, 'total', 'rede:municipal', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'matriculas_etapa', 'Matrículas por etapa - Juazeiro', 'A6', 'fund_ai', '2918407', 'Fundamental - anos iniciais', 3, 'total', 'rede:municipal', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'matriculas_etapa', 'Matrículas por etapa - Juazeiro', 'A6', 'fund_af', '2918407', 'Fundamental - anos finais', 4, 'total', 'rede:municipal', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'matriculas_etapa', 'Matrículas por etapa - Juazeiro', 'A6', 'med', '2918407', 'Ensino médio', 5, 'total', 'rede:municipal', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'matriculas_etapa', 'Matrículas por etapa - Juazeiro', 'A6', 'eja', '2918407', 'EJA', 6, 'total', 'rede:municipal', 'rede:privada'),
  -- Gráficos que já mostram as redes lado a lado: o mesmo conteúdo nas três opções (o site destaca a rede escolhida).
  ('1. Acesso e matrículas', 1, 'matriculas_rede', 'Matrículas por rede - Juazeiro', 'A6', 'bas', '2918407', 'Municipal', 1, 'rede:municipal', 'rede:municipal', 'rede:municipal'),
  ('1. Acesso e matrículas', 1, 'matriculas_rede', 'Matrículas por rede - Juazeiro', 'A6', 'bas', '2918407', 'Estadual', 2, 'rede:estadual', 'rede:estadual', 'rede:estadual'),
  ('1. Acesso e matrículas', 1, 'matriculas_rede', 'Matrículas por rede - Juazeiro', 'A6', 'bas', '2918407', 'Federal', 3, 'rede:federal', 'rede:federal', 'rede:federal'),
  ('1. Acesso e matrículas', 1, 'matriculas_rede', 'Matrículas por rede - Juazeiro', 'A6', 'bas', '2918407', 'Privada', 4, 'rede:privada', 'rede:privada', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'escolas_total', 'Escolas em atividade - Juazeiro', 'A7', 'total', '2918407', 'Juazeiro', 1, 'total', 'rede:municipal', 'rede:privada'),
  ('1. Acesso e matrículas', 1, 'escolas_rede', 'Escolas em atividade por rede - Juazeiro', 'A7', 'total', '2918407', 'Municipal', 1, 'rede:municipal', 'rede:municipal', 'rede:municipal'),
  ('1. Acesso e matrículas', 1, 'escolas_rede', 'Escolas em atividade por rede - Juazeiro', 'A7', 'total', '2918407', 'Estadual', 2, 'rede:estadual', 'rede:estadual', 'rede:estadual'),
  ('1. Acesso e matrículas', 1, 'escolas_rede', 'Escolas em atividade por rede - Juazeiro', 'A7', 'total', '2918407', 'Federal', 3, 'rede:federal', 'rede:federal', 'rede:federal'),
  ('1. Acesso e matrículas', 1, 'escolas_rede', 'Escolas em atividade por rede - Juazeiro', 'A7', 'total', '2918407', 'Privada', 4, 'rede:privada', 'rede:privada', 'rede:privada'),
  -- 2. Rendimento e fluxo -------------------------------------------------------------------------
  ('2. Rendimento e fluxo', 2, 'aprovacao_etapa', 'Taxa de aprovação por etapa (%) - Juazeiro', 'B1.aprovacao', 'fund_ai', '2918407', 'Fundamental - anos iniciais', 3, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'aprovacao_etapa', 'Taxa de aprovação por etapa (%) - Juazeiro', 'B1.aprovacao', 'fund_af', '2918407', 'Fundamental - anos finais', 4, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'aprovacao_etapa', 'Taxa de aprovação por etapa (%) - Juazeiro', 'B1.aprovacao', 'med', '2918407', 'Ensino médio', 5, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'abandono_etapa', 'Taxa de abandono por etapa (%) - Juazeiro', 'B1.abandono', 'fund_ai', '2918407', 'Fundamental - anos iniciais', 3, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'abandono_etapa', 'Taxa de abandono por etapa (%) - Juazeiro', 'B1.abandono', 'fund_af', '2918407', 'Fundamental - anos finais', 4, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'abandono_etapa', 'Taxa de abandono por etapa (%) - Juazeiro', 'B1.abandono', 'med', '2918407', 'Ensino médio', 5, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'distorcao_etapa', 'Distorção idade-série por etapa (%) - Juazeiro', 'B2', 'fund_ai', '2918407', 'Fundamental - anos iniciais', 3, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'distorcao_etapa', 'Distorção idade-série por etapa (%) - Juazeiro', 'B2', 'fund_af', '2918407', 'Fundamental - anos finais', 4, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'distorcao_etapa', 'Distorção idade-série por etapa (%) - Juazeiro', 'B2', 'med', '2918407', 'Ensino médio', 5, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'distorcao_comparacao', 'Distorção idade-série no ensino fundamental (%) - comparação', 'B2', 'fund', '2918407', 'Juazeiro', 1, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'distorcao_comparacao', 'Distorção idade-série no ensino fundamental (%) - comparação', 'B2', 'fund', '29', 'Bahia', 2, 'total', 'rede:municipal', 'rede:privada'),
  ('2. Rendimento e fluxo', 2, 'distorcao_comparacao', 'Distorção idade-série no ensino fundamental (%) - comparação', 'B2', 'fund', '1', 'Brasil', 3, 'total', 'rede:municipal', 'rede:privada'),
  -- 3. Aprendizagem (Ideb) ------------------------------------------------------------------------
  -- O INEP não publica Ideb do total do município: em "todas" usa-se a rede pública (todas as esferas).
  ('3. Aprendizagem (Ideb)', 3, 'ideb_ai', 'Ideb - anos iniciais do fundamental', 'C1', 'fund_ai', '2918407', 'Juazeiro', 1, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_ai', 'Ideb - anos iniciais do fundamental', 'C1', 'fund_ai', '29', 'Bahia', 2, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_ai', 'Ideb - anos iniciais do fundamental', 'C1', 'fund_ai', '1', 'Brasil', 3, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_af', 'Ideb - anos finais do fundamental', 'C1', 'fund_af', '2918407', 'Juazeiro', 1, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_af', 'Ideb - anos finais do fundamental', 'C1', 'fund_af', '29', 'Bahia', 2, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_af', 'Ideb - anos finais do fundamental', 'C1', 'fund_af', '1', 'Brasil', 3, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_em', 'Ideb - ensino médio', 'C1', 'med', '2918407', 'Juazeiro', 1, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_em', 'Ideb - ensino médio', 'C1', 'med', '29', 'Bahia', 2, 'rede:publica', 'rede:municipal', 'rede:privada'),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_em', 'Ideb - ensino médio', 'C1', 'med', '1', 'Brasil', 3, 'rede:publica', 'rede:municipal', 'rede:privada'),
  -- Meta e Saeb: só existem para a rede municipal de Juazeiro neste painel.
  ('3. Aprendizagem (Ideb)', 3, 'ideb_meta_municipal', 'Ideb anos iniciais - Juazeiro: observado x meta', 'C1', 'fund_ai', '2918407', 'Ideb observado', 1, 'rede:municipal', 'rede:municipal', NULL),
  ('3. Aprendizagem (Ideb)', 3, 'ideb_meta_municipal', 'Ideb anos iniciais - Juazeiro: observado x meta', 'C1.meta', 'fund_ai', '2918407', 'Meta do INEP', 2, 'rede:municipal', 'rede:municipal', NULL),
  ('3. Aprendizagem (Ideb)', 3, 'saeb_ai_municipal', 'Saeb 5º ano - Juazeiro (proficiência média)', 'C2.matematica', 'fund_ai', '2918407', 'Matemática', 1, 'rede:municipal', 'rede:municipal', NULL),
  ('3. Aprendizagem (Ideb)', 3, 'saeb_ai_municipal', 'Saeb 5º ano - Juazeiro (proficiência média)', 'C2.lingua_portuguesa', 'fund_ai', '2918407', 'Língua Portuguesa', 2, 'rede:municipal', 'rede:municipal', NULL),
  -- 4. Inclusão, jornada e infraestrutura ---------------------------------------------------------
  ('4. Inclusão e infraestrutura', 4, 'tempo_integral', 'Matrículas em tempo integral (%) - Juazeiro', 'D1', 'total', '2918407', 'Rede pública', 1, 'rede:publica', NULL, NULL),
  ('4. Inclusão e infraestrutura', 4, 'tempo_integral', 'Matrículas em tempo integral (%) - Juazeiro', 'D1', 'total', '2918407', 'Rede municipal', 2, 'rede:municipal', 'rede:municipal', NULL),
  ('4. Inclusão e infraestrutura', 4, 'educacao_especial', 'Educação especial em classes comuns (%) - Juazeiro', 'D4', 'esp', '2918407', 'Juazeiro', 1, 'total', 'rede:municipal', 'rede:privada'),
  ('4. Inclusão e infraestrutura', 4, 'infraestrutura', 'Índice de infraestrutura escolar (0 a 100) - Juazeiro', 'D3', 'total', '2918407', 'Municipal', 2, 'rede:municipal', 'rede:municipal', 'rede:municipal'),
  ('4. Inclusão e infraestrutura', 4, 'infraestrutura', 'Índice de infraestrutura escolar (0 a 100) - Juazeiro', 'D3', 'total', '2918407', 'Estadual', 3, 'rede:estadual', 'rede:estadual', 'rede:estadual'),
  ('4. Inclusão e infraestrutura', 4, 'infraestrutura', 'Índice de infraestrutura escolar (0 a 100) - Juazeiro', 'D3', 'total', '2918407', 'Privada', 4, 'rede:privada', 'rede:privada', 'rede:privada'),
  -- 5. Docentes -----------------------------------------------------------------------------------
  ('5. Docentes', 5, 'docentes_superior', 'Docentes com curso superior (%) - comparação', 'E1', 'bas', '2918407', 'Juazeiro', 1, 'total', 'rede:municipal', 'rede:privada'),
  ('5. Docentes', 5, 'docentes_superior', 'Docentes com curso superior (%) - comparação', 'E1', 'bas', '29', 'Bahia', 2, 'total', 'rede:municipal', 'rede:privada'),
  ('5. Docentes', 5, 'docentes_superior', 'Docentes com curso superior (%) - comparação', 'E1', 'bas', '1', 'Brasil', 3, 'total', 'rede:municipal', 'rede:privada'),
  -- E3 vem da Sinopse só para o total.
  ('5. Docentes', 5, 'docentes_pos', 'Docentes com pós-graduação (%) - comparação', 'E3', 'bas', '2918407', 'Juazeiro', 1, 'total', NULL, NULL),
  ('5. Docentes', 5, 'docentes_pos', 'Docentes com pós-graduação (%) - comparação', 'E3', 'bas', '29', 'Bahia', 2, 'total', NULL, NULL),
  ('5. Docentes', 5, 'docentes_pos', 'Docentes com pós-graduação (%) - comparação', 'E3', 'bas', '1', 'Brasil', 3, 'total', NULL, NULL),
  ('5. Docentes', 5, 'afd_grupo1', 'Docentes com formação adequada à disciplina - grupo 1 (%) - Juazeiro', 'E2', 'fund_ai', '2918407', 'Fundamental - anos iniciais', 3, 'total', 'rede:municipal', 'rede:privada'),
  ('5. Docentes', 5, 'afd_grupo1', 'Docentes com formação adequada à disciplina - grupo 1 (%) - Juazeiro', 'E2', 'fund_af', '2918407', 'Fundamental - anos finais', 4, 'total', 'rede:municipal', 'rede:privada'),
  ('5. Docentes', 5, 'afd_grupo1', 'Docentes com formação adequada à disciplina - grupo 1 (%) - Juazeiro', 'E2', 'med', '2918407', 'Ensino médio', 5, 'total', 'rede:municipal', 'rede:privada'),
  ('5. Docentes', 5, 'alunos_turma', 'Média de alunos por turma - Juazeiro', 'E5.alunos_por_turma', 'fund_ai', '2918407', 'Fundamental - anos iniciais', 3, 'total', 'rede:municipal', 'rede:privada'),
  ('5. Docentes', 5, 'alunos_turma', 'Média de alunos por turma - Juazeiro', 'E5.alunos_por_turma', 'fund_af', '2918407', 'Fundamental - anos finais', 4, 'total', 'rede:municipal', 'rede:privada'),
  ('5. Docentes', 5, 'alunos_turma', 'Média de alunos por turma - Juazeiro', 'E5.alunos_por_turma', 'med', '2918407', 'Ensino médio', 5, 'total', 'rede:municipal', 'rede:privada'),
  -- 6. Financiamento (recursos da Prefeitura) -----------------------------------------------------
  ('6. Financiamento', 6, 'mde', 'Receita de impostos aplicada em educação - MDE (%) - Juazeiro', 'F1', 'total', '2918407', 'Aplicado em MDE', 1, 'total', 'total', NULL),
  ('6. Financiamento', 6, 'investimento_aluno', 'Investimento por aluno (R$) - Juazeiro', 'F2.siope', 'total', '2918407', 'SIOPE (indicador 4.8)', 1, 'total', 'total', NULL),
  ('6. Financiamento', 6, 'investimento_aluno', 'Investimento por aluno (R$) - Juazeiro', 'F2', 'total', '2918407', 'Cálculo do Observatório (rede municipal)', 2, 'rede:municipal', 'rede:municipal', NULL),
  ('6. Financiamento', 6, 'fundeb', 'Recursos do Fundeb recebidos (R$) - Juazeiro', 'F4', 'total', '2918407', 'Fundeb', 1, 'total', 'total', NULL),
  ('6. Financiamento', 6, 'despesa_educacao', 'Despesa liquidada em educação (R$) - Juazeiro', 'F3', 'total', '2918407', 'Função 12 - Educação', 1, 'total', 'total', NULL)
)
SELECT m.pagina, m.ordem_pagina, m.grafico, m.titulo, m.cod_indicador, m.cod_etapa, m.cod_territorio,
       m.serie, m.ordem_serie, r.rede, r.cod_recorte
FROM mapa m
CROSS JOIN LATERAL (VALUES ('todas', m.rec_todas), ('municipal', m.rec_municipal), ('privada', m.rec_privada))
     AS r (rede, cod_recorte)
WHERE r.cod_recorte IS NOT NULL;
COMMENT ON VIEW bi.painel_mapa_rede IS 'Mapa dos gráficos do site por rede: que indicador, etapa, território e recorte entram em cada série para cada opção do seletor (todas, municipal, privada). Combinação ausente = não existe na fonte.';
COMMENT ON COLUMN bi.painel_mapa_rede.rede IS 'Opção do seletor do site: todas, municipal ou privada.';
COMMENT ON COLUMN bi.painel_mapa_rede.cod_recorte IS 'Recorte de fato usado nesta série (bi.dim_recorte).';

CREATE VIEW bi.painel_serie_rede AS
SELECT m.pagina, m.ordem_pagina, m.grafico, m.titulo, m.serie, m.ordem_serie,
       f.ano, f.valor, i.unidade, f.status_valor,
       f.status_valor = 'estimado' AS eh_estimado,
       f.status_valor IN ('sem_dado', 'nao_se_aplica') AS eh_lacuna,
       f.eh_calculo_proprio, i.nome AS indicador, i.formula, i.nota_metodologica,
       fo.nome AS fonte, f.referencia, f.nota, f.data_coleta,
       m.rede, m.cod_recorte, rc.rotulo AS rotulo_recorte, m.cod_territorio, m.cod_indicador, m.cod_etapa, f.id_versao
FROM bi.painel_mapa_rede m
JOIN core.v_fato_indicador f
  ON f.cod_indicador = m.cod_indicador AND f.cod_etapa = m.cod_etapa AND f.cod_recorte = m.cod_recorte
 AND f.cod_territorio = m.cod_territorio AND f.co_entidade IS NULL
JOIN core.dim_indicador i ON i.cod_indicador = f.cod_indicador
JOIN core.dim_fonte fo ON fo.id_fonte = f.id_fonte
JOIN core.dim_recorte rc ON rc.cod_recorte = m.cod_recorte
UNION ALL
-- Despesa por subfunção (as subfunções variam por ano: entram todas as que vierem na DCA).
SELECT '6. Financiamento', 6, 'despesa_subfuncao', 'Despesa liquidada em educação por subfunção (R$) - Juazeiro',
       replace(r.rotulo, 'Subfunção: ', ''), 20,
       f.ano, f.valor, i.unidade, f.status_valor, f.status_valor = 'estimado',
       f.status_valor IN ('sem_dado', 'nao_se_aplica'), f.eh_calculo_proprio, i.nome, i.formula, i.nota_metodologica,
       fo.nome, f.referencia, f.nota, f.data_coleta,
       rd.rede, f.cod_recorte, r.rotulo, f.cod_territorio, f.cod_indicador, f.cod_etapa, f.id_versao
FROM core.v_fato_indicador f
JOIN core.dim_recorte r ON r.cod_recorte = f.cod_recorte
JOIN core.dim_indicador i ON i.cod_indicador = f.cod_indicador
JOIN core.dim_fonte fo ON fo.id_fonte = f.id_fonte
CROSS JOIN (VALUES ('todas'), ('municipal')) AS rd (rede)
WHERE f.cod_indicador = 'F3' AND f.cod_territorio = '2918407' AND f.co_entidade IS NULL
  AND f.cod_recorte LIKE 'subfuncao:%';
COMMENT ON VIEW bi.painel_serie_rede IS 'Igual a bi.painel_serie, com o filtro de rede do site: cada linha é um ponto de um gráfico para uma opção do seletor (coluna rede). Lacunas têm valor vazio. Não substitui bi.painel_serie (usado pelo Power BI).';
COMMENT ON COLUMN bi.painel_serie_rede.rede IS 'Opção do seletor do site: todas, municipal ou privada.';
COMMENT ON COLUMN bi.painel_serie_rede.cod_recorte IS 'Recorte de fato usado nesta série (ex.: Ideb em "todas" = rede:publica).';
COMMENT ON COLUMN bi.painel_serie_rede.rotulo_recorte IS 'Rótulo do recorte usado.';
COMMENT ON COLUMN bi.painel_serie_rede.cod_territorio IS 'Território da série (2918407 Juazeiro, 29 Bahia, 1 Brasil).';
COMMENT ON COLUMN bi.painel_serie_rede.cod_indicador IS 'Código do indicador (bi.dim_indicador).';
COMMENT ON COLUMN bi.painel_serie_rede.cod_etapa IS 'Etapa (bi.dim_etapa).';
COMMENT ON COLUMN bi.painel_serie_rede.id_versao IS 'Versão do cálculo de onde veio o valor (etl.versao_dados).';

-- Cartões por rede: valor mais recente (com número) de cada série.
CREATE VIEW bi.painel_destaque_rede AS
SELECT DISTINCT ON (rede, grafico, serie)
       rede, grafico, serie, titulo, cod_recorte, ano AS ano_mais_recente, valor, unidade, eh_estimado,
       eh_calculo_proprio, fonte, serie || ' (' || ano || ')' AS rotulo
FROM bi.painel_serie_rede
WHERE valor IS NOT NULL
ORDER BY rede, grafico, serie, ano DESC;
COMMENT ON VIEW bi.painel_destaque_rede IS 'Valor mais recente de cada série do site, por rede (cartões).';
COMMENT ON COLUMN bi.painel_destaque_rede.rede IS 'Opção do seletor do site: todas, municipal ou privada.';
COMMENT ON COLUMN bi.painel_destaque_rede.ano_mais_recente IS 'Ano do valor mais recente.';
