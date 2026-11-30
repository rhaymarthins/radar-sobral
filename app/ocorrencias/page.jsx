"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useOcorrencias } from "../../lib/useDados";
import { excluirOcorrencia, ocorrenciasParaGeoJSON } from "../../lib/armazenamento";
import { buscarCategoria, GRUPOS_UNIDADE } from "../../lib/categorias";
import { formatarDistancia } from "../../lib/geodesia";

function formatarData(iso) {
    return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function TelaOcorrencias() {
    const { ocorrencias, recarregar } = useOcorrencias();
    const acabouDeRegistrar = useSearchParams().has("nova");

    async function excluir(id) {
        await excluirOcorrencia(id);
        recarregar();
    }

    // Saída de dados: baixa as ocorrências em GeoJSON
    function exportarGeoJSON() {
        const conteudo = JSON.stringify(ocorrenciasParaGeoJSON(ocorrencias), null, 2);
        const arquivo = new Blob([conteudo], { type: "application/geo+json" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(arquivo);
        link.download = "ocorrencias-radar-sobral.geojson";
        link.click();
        URL.revokeObjectURL(link.href);
    }

    return (
        <>
            {acabouDeRegistrar && <div className="aviso ok">✅ Ocorrência registrada com sucesso!</div>}

            <section className="cartao">
                <h2>📋 Minhas ocorrências ({ocorrencias.length})</h2>
                <p className="suave">Ficam salvas neste aparelho e funcionam mesmo sem internet.</p>
                {ocorrencias.length > 0 && (
                    <button className="botao secundario" onClick={exportarGeoJSON}>
                        ⬇️ Exportar em GeoJSON
                    </button>
                )}
            </section>

            {ocorrencias.length === 0 && (
                <section className="cartao">
                    <p className="suave">Você ainda não registrou nenhuma ocorrência.</p>
                    <Link className="botao" href="/registrar">
                        ➕ Registrar a primeira
                    </Link>
                </section>
            )}

            {ocorrencias.map((o) => {
                const categoria = buscarCategoria(o.categoria);
                return (
                    <section key={o.id} className="cartao">
                        <div style={{ display: "flex", gap: 12 }}>
                            {o.foto ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={o.foto} alt="Foto da ocorrência" className="foto-miniatura" />
                            ) : (
                                <div className="foto-miniatura" style={{ display: "grid", placeItems: "center", background: "var(--fundo)", fontSize: 28 }}>
                                    {categoria.icone}
                                </div>
                            )}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <strong>
                                    {categoria.icone} {categoria.nome}
                                </strong>
                                <p className="suave">{formatarData(o.criadaEm)}</p>
                                <span className="selo">{o.status}</span>
                            </div>
                        </div>

                        {o.descricao && <p>{o.descricao}</p>}

                        <div className="atributos">
                            {o.unidadeNome && (
                                <div className="atributo largo">
                                    <div className="atributo-rotulo">Unidade vinculada</div>
                                    <div className="atributo-valor">
                                        {GRUPOS_UNIDADE[o.unidadeGrupo]?.icone} {o.unidadeNome} · {formatarDistancia(o.unidadeDistancia)}
                                    </div>
                                </div>
                            )}
                            <div className="atributo largo">
                                <div className="atributo-rotulo">Coordenadas (WGS 84)</div>
                                <div className="atributo-valor">
                                    {o.latitude.toFixed(5)}, {o.longitude.toFixed(5)}
                                </div>
                            </div>
                        </div>

                        <button className="botao perigo" onClick={() => excluir(o.id)}>
                            Excluir
                        </button>
                    </section>
                );
            })}
        </>
    );
}

// useSearchParams precisa de um limite de Suspense na página
export default function Pagina() {
    return (
        <Suspense>
            <TelaOcorrencias />
        </Suspense>
    );
}
