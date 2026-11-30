"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import MapaDinamico from "../components/MapaDinamico";
import { useCamadas, useOcorrencias } from "../lib/useDados";
import { haversine, formatarDistancia } from "../lib/geodesia";
import { GRUPOS_UNIDADE, RAIO_ENTORNO_METROS, buscarCategoria } from "../lib/categorias";

function Atributo({ rotulo, valor, largo }) {
    if (!valor) return null;
    return (
        <div className={`atributo ${largo ? "largo" : ""}`}>
            <div className="atributo-rotulo">{rotulo}</div>
            <div className="atributo-valor">{valor}</div>
        </div>
    );
}

function TelaMapa() {
    const { unidades, limite, carregando, erro } = useCamadas();
    const { ocorrencias } = useOcorrencias();
    const parametros = useSearchParams();

    // Filtros de camadas (ligar/desligar)
    const [camadas, setCamadas] = useState({ educacao: true, saude: true, ocorrencias: true });
    const [busca, setBusca] = useState("");
    // Se a tela foi aberta com ?unidade=ID (vindo de "Perto de mim"), já começa com ela selecionada
    const [selecionadaId, setSelecionadaId] = useState(() => parametros.get("unidade"));
    const selecionada = unidades.find((u) => u.properties.id === selecionadaId) || null;

    const unidadesVisiveis = useMemo(
        () => unidades.filter((u) => camadas[u.properties.grupo]),
        [unidades, camadas]
    );

    const resultadosBusca = useMemo(() => {
        const termo = busca.trim().toLowerCase();
        if (termo.length < 2) return [];
        return unidades.filter((u) => u.properties.nome.toLowerCase().includes(termo)).slice(0, 6);
    }, [busca, unidades]);

    // Ocorrências num raio de 300 m da unidade selecionada (Haversine)
    const ocorrenciasNoEntorno = useMemo(() => {
        if (!selecionada) return [];
        const [lng, lat] = selecionada.geometry.coordinates;
        return ocorrencias
            .map((o) => ({ ...o, distancia: haversine(lat, lng, o.latitude, o.longitude) }))
            .filter((o) => o.distancia <= RAIO_ENTORNO_METROS)
            .sort((a, b) => a.distancia - b.distancia);
    }, [selecionada, ocorrencias]);

    function alternarCamada(nome) {
        setCamadas((atual) => ({ ...atual, [nome]: !atual[nome] }));
    }

    function selecionar(unidade) {
        setSelecionadaId(unidade.properties.id);
        setBusca("");
    }

    const totais = {
        educacao: unidades.filter((u) => u.properties.grupo === "educacao").length,
        saude: unidades.filter((u) => u.properties.grupo === "saude").length,
    };

    const enquadrar = selecionada
        ? [[selecionada.geometry.coordinates[1], selecionada.geometry.coordinates[0]]]
        : null;

    const p = selecionada?.properties;
    const grupo = p ? GRUPOS_UNIDADE[p.grupo] : null;

    return (
        <>
            {/* Busca por nome */}
            <div className="cartao" style={{ padding: 10 }}>
                <input
                    type="search"
                    placeholder="🔎 Buscar escola, posto ou hospital..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                />
                {resultadosBusca.length > 0 && (
                    <div className="lista">
                        {resultadosBusca.map((u) => (
                            <button key={u.properties.id} className="item-lista" onClick={() => selecionar(u)}>
                                <span className="item-icone">{GRUPOS_UNIDADE[u.properties.grupo].icone}</span>
                                <span className="item-texto">
                                    <strong>{u.properties.nome}</strong>
                                    <span className="suave">{u.properties.tipo}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Liga/desliga das camadas */}
            <div className="chips">
                <button className={`chip ${camadas.educacao ? "ativo" : ""}`} onClick={() => alternarCamada("educacao")}>
                    🏫 Educação ({totais.educacao})
                </button>
                <button className={`chip ${camadas.saude ? "ativo" : ""}`} onClick={() => alternarCamada("saude")}>
                    🏥 Saúde ({totais.saude})
                </button>
                <button className={`chip ${camadas.ocorrencias ? "ativo" : ""}`} onClick={() => alternarCamada("ocorrencias")}>
                    ⚠️ Ocorrências ({ocorrencias.length})
                </button>
            </div>

            {erro && <div className="aviso erro">Erro ao carregar os dados: {erro}</div>}

            <MapaDinamico
                unidades={unidadesVisiveis}
                ocorrencias={camadas.ocorrencias ? ocorrencias : []}
                limite={limite}
                unidadeDestacadaId={p?.id}
                enquadrar={enquadrar}
                onSelecionarUnidade={selecionar}
            />

            {/* Painel: detalhes da unidade (tabela de atributos) */}
            {selecionada ? (
                <section className="cartao">
                    <div>
                        <span className={`selo ${p.grupo}`}>
                            {grupo.icone} {p.tipo}
                        </span>
                    </div>
                    <h2>{p.nome}</h2>

                    <div className="atributos">
                        <Atributo rotulo="Rede" valor={p.rede} />
                        <Atributo rotulo="Bairro" valor={p.bairro || "Não informado"} />
                        <Atributo rotulo="Endereço" valor={p.endereco} largo />
                        <Atributo rotulo="Telefone" valor={p.telefone} />
                        <Atributo rotulo="Horário" valor={p.horario} />
                        <Atributo rotulo="Coordenadas (WGS 84)" valor={`${selecionada.geometry.coordinates[1].toFixed(5)}, ${selecionada.geometry.coordinates[0].toFixed(5)}`} largo />
                    </div>

                    <h3>Ocorrências no entorno ({RAIO_ENTORNO_METROS} m)</h3>
                    {ocorrenciasNoEntorno.length === 0 ? (
                        <p className="suave">Nenhuma ocorrência registrada perto desta unidade.</p>
                    ) : (
                        <div className="lista">
                            {ocorrenciasNoEntorno.map((o) => {
                                const categoria = buscarCategoria(o.categoria);
                                return (
                                    <div key={o.id} className="item-lista">
                                        <span className="item-icone">{categoria.icone}</span>
                                        <span className="item-texto">
                                            <strong>{categoria.nome}</strong>
                                            <span className="suave">{o.descricao || "Sem descrição"}</span>
                                        </span>
                                        <span className="item-distancia">{formatarDistancia(o.distancia)}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <div className="linha-botoes">
                        <button className="botao secundario" onClick={() => setSelecionadaId(null)}>
                            Fechar
                        </button>
                        <Link className="botao" href={`/registrar?unidade=${p.id}`}>
                            ➕ Registrar aqui
                        </Link>
                    </div>
                </section>
            ) : (
                <section className="cartao">
                    <h2>Como usar</h2>
                    <p className="suave">
                        {carregando
                            ? "Carregando as camadas..."
                            : "Toque em um ponto para ver a tabela de atributos da unidade e as ocorrências registradas no entorno."}
                    </p>
                    <div className="resumo">
                        <div>
                            <strong style={{ color: "var(--educacao)" }}>{totais.educacao}</strong>
                            <span className="suave">Educação</span>
                        </div>
                        <div>
                            <strong style={{ color: "var(--saude)" }}>{totais.saude}</strong>
                            <span className="suave">Saúde</span>
                        </div>
                        <div>
                            <strong style={{ color: "var(--verde)" }}>{ocorrencias.length}</strong>
                            <span className="suave">Ocorrências</span>
                        </div>
                    </div>
                    <p className="suave">Fontes: OpenStreetMap (unidades) e IBGE, Malha Municipal 2025 (limite de Sobral).</p>
                </section>
            )}
        </>
    );
}

// useSearchParams precisa de um limite de Suspense na página
export default function Pagina() {
    return (
        <Suspense>
            <TelaMapa />
        </Suspense>
    );
}
