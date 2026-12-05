from observatorio.exportar_site import _compactar, _montar_rede


def _ponto(ano, valor, status="observado", nota=None, ref="r"):
    return {"grafico": "g", "titulo": "T", "pagina": "p", "ordem_pagina": 1, "unidade": "%", "serie": "S",
            "ordem_serie": 1, "cod_territorio": "2918407", "cod_recorte": "total", "rotulo_recorte": "Total",
            "cod_indicador": "X", "cod_etapa": "total", "indicador": "X", "formula": "f", "nota_metodologica": "n",
            "fonte": "F", "eh_calculo_proprio": False, "ano": ano, "valor": valor, "status_valor": status,
            "nota": nota, "referencia": ref, "data_coleta": "2026-09-29", "id_versao": 1}


def test_lacuna_continua_nula_e_status_fica_no_ponto():
    pontos = [_ponto(2023, 10.5), _ponto(2024, None, "sem_dado", "sem rubrica"), _ponto(2025, 11)]
    r = _montar_rede("todas", pontos, [], [])
    s = r["graficos"]["g"]["series"][0]
    assert s["padrao"]["status"] == "observado"
    lacuna = s["pontos"][1]
    assert lacuna["valor"] is None and lacuna["status"] == "sem_dado" and lacuna["nota"] == "sem rubrica"
    assert s["pontos"][0] == {"ano": 2023, "valor": 10.5}


def test_serie_prevista_sem_dado_vira_ausente():
    mapa = [{"grafico": "g", "serie": "S", "cod_territorio": "2918407", "cod_recorte": "total"},
            {"grafico": "g", "serie": "Bahia", "cod_territorio": "29", "cod_recorte": "rede:municipal"}]
    r = _montar_rede("municipal", [_ponto(2025, 5.5)], mapa, [])
    assert r["graficos"]["g"]["series_ausentes"] == [{"serie": "Bahia", "cod_territorio": "29", "cod_recorte": "rede:municipal"}]


def test_compactar_mantem_campo_que_difere():
    s = {"pontos": [{"ano": a, "valor": 1, "status": "observado", "calculo_proprio": False, "nota": None,
                     "referencia": "a" if a < 2025 else "b", "data_coleta": "d", "id_versao": 1}
                    for a in (2023, 2024, 2025)]}
    _compactar(s)
    assert s["padrao"]["referencia"] == "a"
    assert s["pontos"][2] == {"ano": 2025, "valor": 1, "referencia": "b"}
