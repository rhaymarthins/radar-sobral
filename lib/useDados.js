"use client";

import { useCallback, useEffect, useState } from "react";
import { listarOcorrencias } from "./armazenamento";

// Busca um GeoJSON da pasta public/
async function buscarGeoJSON(caminho) {
    const resposta = await fetch(caminho);
    if (!resposta.ok) throw new Error(`Falha ao baixar ${caminho}: HTTP ${resposta.status}`);
    return resposta.json();
}

/**
 * Carrega as camadas fixas: unidades públicas (pontos) e o limite de Sobral (polígono do IBGE).
 * A lista de dependências vazia faz a requisição acontecer uma vez só.
 */
export function useCamadas() {
    const [unidades, setUnidades] = useState([]);
    const [limite, setLimite] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState(null);

    useEffect(() => {
        Promise.all([
            buscarGeoJSON("/dados/unidades.geojson"),
            buscarGeoJSON("/dados/limite-sobral.geojson"),
        ])
            .then(([dadosUnidades, dadosLimite]) => {
                setUnidades(dadosUnidades.features);
                setLimite(dadosLimite.features[0]);
            })
            .catch((e) => setErro(e.message))
            .finally(() => setCarregando(false));
    }, []);

    return { unidades, limite, carregando, erro };
}

/**
 * Carrega as ocorrências guardadas no aparelho (IndexedDB).
 */
export function useOcorrencias() {
    const [ocorrencias, setOcorrencias] = useState([]);

    const recarregar = useCallback(() => {
        listarOcorrencias()
            .then(setOcorrencias)
            .catch(() => setOcorrencias([]));
    }, []);

    useEffect(() => {
        recarregar();
    }, [recarregar]);

    return { ocorrencias, recarregar };
}
