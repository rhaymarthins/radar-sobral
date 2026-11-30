"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import MapaDinamico from "../../components/MapaDinamico";
import { useCamadas } from "../../lib/useDados";
import { salvarOcorrencia } from "../../lib/armazenamento";
import { comprimirImagem } from "../../lib/imagem";
import { CATEGORIAS_OCORRENCIA, GRUPOS_UNIDADE } from "../../lib/categorias";
import { formatarDistancia, pontoDentroDoPoligono, unidadeMaisProxima } from "../../lib/geodesia";

// Caixa de busca do geocodificador limitada à região de Sobral: oeste, norte, leste, sul
const CAIXA_SOBRAL = "-40.75,-3.40,-39.85,-4.15";

function novoId() {
    return globalThis.crypto?.randomUUID?.() || `oc-${Date.now()}`;
}

function TelaRegistrar() {
    const router = useRouter();
    const parametros = useSearchParams();
    const { unidades, limite } = useCamadas();

    const [categoria, setCategoria] = useState("");
    const [descricao, setDescricao] = useState("");
    const [foto, setFoto] = useState(null);
    const [pontoEscolhido, setPonto] = useState(null); // { lat, lng, origem, precisao }
    const [buscandoGPS, setBuscandoGPS] = useState(false);
    const [endereco, setEndereco] = useState("");
    const [resultadosEndereco, setResultadosEndereco] = useState([]);
    const [mensagem, setMensagem] = useState(null);
    const [salvando, setSalvando] = useState(false);

    // Se veio do detalhe de uma unidade (?unidade=ID), o ponto começa nela
    const idUnidadeInicial = parametros.get("unidade");
    const ponto = useMemo(() => {
        if (pontoEscolhido) return pontoEscolhido;
        const unidade = unidades.find((u) => u.properties.id === idUnidadeInicial);
        if (!unidade) return null;
        const [lng, lat] = unidade.geometry.coordinates;
        return { lat, lng, origem: "unidade" };
    }, [pontoEscolhido, unidades, idUnidadeInicial]);

    // 1º jeito: GPS do aparelho (Geolocation API, igual à Aula 04)
    function usarGPS() {
        if (!navigator.geolocation) {
            setMensagem({ tipo: "erro", texto: "Este navegador não tem suporte à Geolocation API." });
            return;
        }
        setBuscandoGPS(true);
        setMensagem(null);

        navigator.geolocation.getCurrentPosition(
            (posicao) => {
                setPonto({
                    lat: posicao.coords.latitude,
                    lng: posicao.coords.longitude,
                    precisao: posicao.coords.accuracy,
                    origem: "gps",
                });
                setBuscandoGPS(false);
            },
            (erro) => {
                setMensagem({ tipo: "erro", texto: `Não foi possível ler o GPS (${erro.message}). Toque no mapa para marcar o local.` });
                setBuscandoGPS(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    }

    // 2º jeito: tocar no mapa
    function aoTocarNoMapa({ lat, lng }) {
        setPonto({ lat, lng, origem: "mapa" });
    }

    // 3º jeito: buscar um endereço (geocodificação com o Nominatim, do OpenStreetMap)
    async function buscarEndereco(evento) {
        evento.preventDefault();
        if (endereco.trim().length < 3) return;
        setMensagem(null);
        try {
            const parametros = new URLSearchParams({
                q: `${endereco}, Sobral, Ceará`,
                format: "jsonv2",
                limit: "5",
                countrycodes: "br",
                viewbox: CAIXA_SOBRAL,
                bounded: "1",
            });
            const resposta = await fetch(`https://nominatim.openstreetmap.org/search?${parametros}`);
            const resultados = await resposta.json();
            setResultadosEndereco(resultados);
            if (resultados.length === 0) {
                setMensagem({ tipo: "aviso", texto: "Endereço não encontrado. Tente outro nome ou toque no mapa." });
            }
        } catch {
            setMensagem({ tipo: "erro", texto: "Sem conexão para buscar o endereço. Use o GPS ou toque no mapa." });
        }
    }

    function escolherEndereco(resultado) {
        setPonto({ lat: Number(resultado.lat), lng: Number(resultado.lon), origem: "endereco" });
        setResultadosEndereco([]);
    }

    async function escolherFoto(evento) {
        const arquivo = evento.target.files?.[0];
        if (!arquivo) return;
        try {
            setFoto(await comprimirImagem(arquivo));
        } catch {
            setMensagem({ tipo: "erro", texto: "Não foi possível carregar a foto." });
        }
    }

    // Operações espaciais sobre o ponto escolhido
    const dentroDeSobral = useMemo(
        () => (ponto && limite ? pontoDentroDoPoligono(ponto.lat, ponto.lng, limite) : null),
        [ponto, limite]
    );

    const maisProxima = useMemo(
        () => (ponto && unidades.length ? unidadeMaisProxima(unidades, ponto.lat, ponto.lng) : null),
        [ponto, unidades]
    );

    const podeSalvar = categoria && ponto && dentroDeSobral && !salvando;

    async function salvar() {
        if (!podeSalvar) return;
        setSalvando(true);
        await salvarOcorrencia({
            id: novoId(),
            categoria,
            descricao: descricao.trim(),
            foto,
            latitude: ponto.lat,
            longitude: ponto.lng,
            origemLocalizacao: ponto.origem,
            precisao: ponto.precisao ?? null,
            unidadeId: maisProxima?.properties.id ?? null,
            unidadeNome: maisProxima?.properties.nome ?? null,
            unidadeGrupo: maisProxima?.properties.grupo ?? null,
            unidadeDistancia: maisProxima?.distancia ?? null,
            status: "Registrada",
            criadaEm: new Date().toISOString(),
        });
        router.push("/ocorrencias?nova=1");
    }

    const ORIGENS = { gps: "GPS do aparelho", mapa: "toque no mapa", endereco: "busca por endereço", unidade: "unidade selecionada" };

    return (
        <>
            <section className="cartao">
                <h2>➕ Registrar ocorrência</h2>

                <label className="campo">
                    1. O que você encontrou?
                    <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                        <option value="">Escolha a categoria...</option>
                        {CATEGORIAS_OCORRENCIA.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.icone} {c.nome}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="campo">
                    2. Descreva (opcional)
                    <textarea
                        placeholder="Ex.: posto sem médico pela manhã, fila desde as 6h"
                        value={descricao}
                        onChange={(e) => setDescricao(e.target.value)}
                    />
                </label>

                <label className="campo">
                    3. Foto (abre a câmera no celular)
                    <input type="file" accept="image/*" capture="environment" onChange={escolherFoto} />
                </label>
                {foto && (
                    <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={foto} alt="Prévia da foto" className="foto-previa" />
                        <button className="botao perigo" onClick={() => setFoto(null)}>
                            Remover foto
                        </button>
                    </>
                )}
            </section>

            <section className="cartao">
                <h2>4. Onde foi?</h2>
                <div className="linha-botoes">
                    <button className="botao" onClick={usarGPS} disabled={buscandoGPS}>
                        {buscandoGPS ? "Lendo GPS..." : "📍 Usar meu GPS"}
                    </button>
                    <span className="suave" style={{ alignSelf: "center" }}>
                        ou toque no mapa abaixo
                    </span>
                </div>

                <form onSubmit={buscarEndereco} style={{ display: "flex", gap: 8 }}>
                    <input
                        style={{ flex: 1 }}
                        placeholder="Buscar endereço em Sobral"
                        value={endereco}
                        onChange={(e) => setEndereco(e.target.value)}
                    />
                    <button className="botao secundario" type="submit">
                        Buscar
                    </button>
                </form>
                {resultadosEndereco.length > 0 && (
                    <div className="lista">
                        {resultadosEndereco.map((r) => (
                            <button key={r.place_id} className="item-lista" onClick={() => escolherEndereco(r)}>
                                <span className="item-icone">📍</span>
                                <span className="item-texto suave">{r.display_name}</span>
                            </button>
                        ))}
                    </div>
                )}

                {mensagem && <div className={`aviso ${mensagem.tipo}`}>{mensagem.texto}</div>}

                <MapaDinamico
                    unidades={unidades}
                    limite={limite}
                    pontoSelecionado={ponto}
                    posicaoUsuario={ponto?.origem === "gps" ? ponto : null}
                    unidadeDestacadaId={maisProxima?.properties.id}
                    enquadrar={ponto ? [[ponto.lat, ponto.lng]] : null}
                    onCliqueMapa={aoTocarNoMapa}
                    altura="40vh"
                />

                {ponto && (
                    <div className="atributos">
                        <div className="atributo largo">
                            <div className="atributo-rotulo">Local ({ORIGENS[ponto.origem]})</div>
                            <div className="atributo-valor">
                                {ponto.lat.toFixed(5)}, {ponto.lng.toFixed(5)}
                                {ponto.precisao ? ` (± ${Math.round(ponto.precisao)} m)` : ""}
                            </div>
                        </div>
                        {maisProxima && (
                            <div className="atributo largo">
                                <div className="atributo-rotulo">Unidade mais próxima (vinculada)</div>
                                <div className="atributo-valor">
                                    {GRUPOS_UNIDADE[maisProxima.properties.grupo].icone} {maisProxima.properties.nome} ·{" "}
                                    {formatarDistancia(maisProxima.distancia)}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {ponto && dentroDeSobral === false && (
                    <div className="aviso erro">
                        Este ponto está fora do município de Sobral. Toque no mapa dentro da linha tracejada.
                    </div>
                )}
            </section>

            <button className="botao" onClick={salvar} disabled={!podeSalvar}>
                {salvando ? "Salvando..." : "✅ Enviar ocorrência"}
            </button>
            {!podeSalvar && !salvando && (
                <p className="suave" style={{ textAlign: "center" }}>
                    Para enviar, escolha a categoria e marque um local dentro de Sobral.
                </p>
            )}
        </>
    );
}

// useSearchParams precisa de um limite de Suspense na página
export default function Pagina() {
    return (
        <Suspense>
            <TelaRegistrar />
        </Suspense>
    );
}
