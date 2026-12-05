"""Exporta os dados do painel para o site estático (site/public/data/).

Lê só o esquema ``bi`` com o papel somente leitura ``powerbi_leitor`` (o mesmo do Power BI) e grava
JSON: um arquivo por opção do seletor de rede (todas, municipal, privada), com todos os gráficos, e um
``manifesto.json`` com a versão do esquema, a versão do cálculo e as fontes. O navegador nunca acessa
o banco.

Regras: valor vazio continua vazio (``null``), nunca zero; nenhum número é arredondado aqui (o site
só formata para exibir).
"""

from __future__ import annotations

import hashlib
import json
from datetime import UTC, date, datetime
from decimal import Decimal
from pathlib import Path
from typing import Any

import psycopg

from observatorio.config import RAIZ, configuracoes, versao_calculo_indicadores
from observatorio.log import obter_logger

log = obter_logger(__name__)

VERSAO_ESQUEMA = 1
REDES = ("todas", "municipal", "privada")
DIR_SAIDA_PADRAO = RAIZ / "site" / "public" / "data"


def _conectar_leitor() -> psycopg.Connection:
    cfg = configuracoes()
    if not cfg.powerbi_senha:
        raise RuntimeError("OBS_POWERBI_SENHA vazia no .env: o export usa o papel powerbi_leitor.")
    return psycopg.connect(
        host=cfg.db_host,
        port=cfg.db_porta,
        dbname=cfg.db_nome,
        user="powerbi_leitor",
        password=cfg.powerbi_senha,
        application_name="observatorio_export_site",
    )


def _json(valor: Any) -> Any:
    if isinstance(valor, Decimal):
        # Decimal -> número JSON sem perder casas (ex.: 25.61, 64967).
        return int(valor) if valor == valor.to_integral_value() else float(valor)
    if isinstance(valor, (date, datetime)):
        return valor.isoformat()
    return valor


def _linhas(cur: psycopg.Cursor, consulta: str) -> list[dict[str, Any]]:
    cur.execute(consulta)
    nomes = [d.name for d in cur.description]
    return [{n: _json(v) for n, v in zip(nomes, linha)} for linha in cur.fetchall()]


# Campos do ponto que costumam se repetir em toda a série: o valor mais comum vai para "padrao"
# da série e o ponto só traz o campo quando difere. O site expande de volta (site/src/lib/dados.ts).
CAMPOS_PADRAO = ("status", "calculo_proprio", "nota", "referencia", "data_coleta", "id_versao")


def _compactar(serie: dict) -> None:
    padrao: dict[str, Any] = {}
    for campo in CAMPOS_PADRAO:
        contagem: dict[str, tuple[int, Any]] = {}
        for p in serie["pontos"]:
            chave = json.dumps(p[campo])
            contagem[chave] = (contagem.get(chave, (0, None))[0] + 1, p[campo])
        padrao[campo] = max(contagem.values(), key=lambda x: x[0])[1]
    serie["padrao"] = padrao
    compactos = []
    for p in serie["pontos"]:
        c = {"ano": p["ano"], "valor": p["valor"]}
        c.update({k: p[k] for k in CAMPOS_PADRAO if p[k] != padrao[k]})
        compactos.append(c)
    serie["pontos"] = compactos


def _montar_rede(rede: str, pontos: list[dict], mapa: list[dict], destaques: list[dict]) -> dict:
    graficos: dict[str, dict] = {}
    for p in pontos:
        g = graficos.setdefault(p["grafico"], {
            "grafico": p["grafico"], "titulo": p["titulo"], "pagina": p["pagina"],
            "ordem_pagina": p["ordem_pagina"], "unidade": p["unidade"], "series": {},
        })
        s = g["series"].setdefault(p["serie"], {
            "serie": p["serie"], "ordem": p["ordem_serie"], "cod_territorio": p["cod_territorio"],
            "cod_recorte": p["cod_recorte"], "rotulo_recorte": p["rotulo_recorte"],
            "cod_indicador": p["cod_indicador"], "cod_etapa": p["cod_etapa"], "indicador": p["indicador"],
            "unidade": p["unidade"], "formula": p["formula"], "nota_metodologica": p["nota_metodologica"],
            "fonte": p["fonte"], "eh_calculo_proprio": False, "pontos": [],
        })
        s["eh_calculo_proprio"] = s["eh_calculo_proprio"] or bool(p["eh_calculo_proprio"])
        # eh_estimado e eh_lacuna saem do status (mesma regra da view); o site recalcula.
        s["pontos"].append({
            "ano": p["ano"], "valor": p["valor"], "status": p["status_valor"],
            "calculo_proprio": bool(p["eh_calculo_proprio"]), "nota": p["nota"],
            "referencia": p["referencia"], "data_coleta": p["data_coleta"], "id_versao": p["id_versao"],
        })
    # Séries previstas no mapa que não vieram do banco (ex.: Ideb municipal da Bahia).
    for m in mapa:
        g = graficos.get(m["grafico"])
        if g is not None and m["serie"] not in g["series"]:
            g.setdefault("series_ausentes", []).append(
                {"serie": m["serie"], "cod_territorio": m["cod_territorio"], "cod_recorte": m["cod_recorte"]})
    for g in graficos.values():
        series = sorted(g["series"].values(), key=lambda s: (s["ordem"], s["serie"]))
        g["recortes"] = sorted({s["cod_recorte"] for s in series})
        g["datas_coleta"] = sorted({pt["data_coleta"] for s in series for pt in s["pontos"] if pt["data_coleta"]})
        for s in series:
            s["pontos"].sort(key=lambda x: x["ano"])
            _compactar(s)
        g["series"] = series
    return {
        "versao_esquema": VERSAO_ESQUEMA, "rede": rede,
        "graficos": dict(sorted(graficos.items())),
        "destaques": destaques,
    }


def exportar(saida: Path | None = None) -> dict[str, Any]:
    saida = Path(saida or DIR_SAIDA_PADRAO)
    saida.mkdir(parents=True, exist_ok=True)
    with _conectar_leitor() as conn, conn.cursor() as cur:
        pontos = _linhas(cur, "SELECT * FROM bi.painel_serie_rede ORDER BY rede, ordem_pagina, grafico, ordem_serie, serie, ano")
        mapa = _linhas(cur, "SELECT * FROM bi.painel_mapa_rede ORDER BY rede, grafico, ordem_serie")
        destaques = _linhas(cur, "SELECT * FROM bi.painel_destaque_rede ORDER BY rede, grafico, serie")
        fontes = _linhas(cur, "SELECT * FROM bi.painel_fontes ORDER BY orgao, fonte")
        versoes = _linhas(cur, "SELECT DISTINCT id_versao FROM bi.painel_serie_rede WHERE id_versao IS NOT NULL ORDER BY 1")

    arquivos: dict[str, str] = {}
    for rede in REDES:
        conteudo = _montar_rede(
            rede,
            [p for p in pontos if p["rede"] == rede],
            [m for m in mapa if m["rede"] == rede],
            [d for d in destaques if d["rede"] == rede],
        )
        texto = json.dumps(conteudo, ensure_ascii=False, separators=(",", ":"))
        (saida / f"rede-{rede}.json").write_text(texto, encoding="utf-8")
        arquivos[rede] = hashlib.sha256(texto.encode("utf-8")).hexdigest()[:16]

    datas = sorted({p["data_coleta"] for p in pontos if p["data_coleta"]})
    manifesto = {
        "versao_esquema": VERSAO_ESQUEMA,
        "gerado_em": datetime.now(UTC).isoformat(timespec="seconds"),
        "versao_calculo_indicadores": versao_calculo_indicadores(),
        "versoes_dados": [v["id_versao"] for v in versoes],
        "ultima_coleta": datas[-1] if datas else None,
        "primeira_coleta": datas[0] if datas else None,
        "redes": [{"rede": r, "arquivo": f"rede-{r}.json", "sha256": arquivos[r]} for r in REDES],
        "fontes": fontes,
        "dados_de_exemplo": False,
    }
    (saida / "manifesto.json").write_text(json.dumps(manifesto, ensure_ascii=False, indent=2), encoding="utf-8")
    log.info("Export do site gravado", extra={"pontos": len(pontos), "pasta": str(saida)})
    return {"pasta": saida, "pontos": len(pontos), "graficos": len({p["grafico"] for p in pontos}),
            "arquivos": len(REDES) + 1}
