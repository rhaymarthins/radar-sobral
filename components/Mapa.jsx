"use client";

import { useEffect } from "react";
import {
    MapContainer,
    TileLayer,
    GeoJSON,
    CircleMarker,
    Circle,
    Marker,
    Polyline,
    Tooltip,
    useMap,
    useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CENTRO_SOBRAL } from "../lib/geodesia";
import { GRUPOS_UNIDADE, buscarCategoria } from "../lib/categorias";

const ESTILO_LIMITE = {
    color: "#0f766e",
    weight: 2,
    dashArray: "6 6",
    fillColor: "#14b8a6",
    fillOpacity: 0.04,
};

// Ícone em formato de "gota" com um emoji dentro (usado nas ocorrências e no ponto escolhido)
function iconeEmoji(emoji, cor) {
    return L.divIcon({
        className: "",
        html: `<div class="pino" style="background:${cor}"><span>${emoji}</span></div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
    });
}

// Repassa os toques no mapa para quem usa o componente
function OuvirCliques({ onCliqueMapa }) {
    useMapEvents({
        click: (evento) => onCliqueMapa?.({ lat: evento.latlng.lat, lng: evento.latlng.lng }),
    });
    return null;
}

// Ajusta o zoom para mostrar todos os pontos pedidos (roda de novo quando a lista muda)
function Enquadrar({ pontos, zoomMaximo }) {
    const mapa = useMap();
    const chave = JSON.stringify(pontos);

    useEffect(() => {
        const lista = JSON.parse(chave);
        if (!lista || lista.length === 0) return;
        if (lista.length === 1) {
            mapa.setView(lista[0], zoomMaximo, { animate: true });
        } else {
            mapa.fitBounds(lista, { padding: [40, 40], maxZoom: zoomMaximo });
        }
    }, [chave, mapa, zoomMaximo]);

    return null;
}

export default function Mapa({
    unidades = [],
    ocorrencias = [],
    limite = null,
    posicaoUsuario = null,
    pontoSelecionado = null,
    unidadeDestacadaId = null,
    linhas = [],
    enquadrar = null,
    zoomMaximo = 17,
    zoomInicial = 14,
    onSelecionarUnidade,
    onCliqueMapa,
    altura = "55vh",
}) {
    return (
        <div className="mapa-moldura" style={{ height: altura }}>
            <MapContainer center={CENTRO_SOBRAL} zoom={zoomInicial} style={{ height: "100%", width: "100%" }}>
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution="&copy; OpenStreetMap"
                    maxZoom={19}
                />

                {/* Camada 1: limite municipal de Sobral (polígono do IBGE) */}
                {limite && <GeoJSON data={limite} style={ESTILO_LIMITE} interactive={false} />}

                {/* Linhas de distância (tela "Perto de mim") */}
                {linhas.map((linha, i) => (
                    <Polyline key={i} positions={linha} pathOptions={{ color: "#0f766e", weight: 2, dashArray: "4 6" }} />
                ))}

                {/* Camada 2: unidades públicas (pontos) */}
                {unidades.map((unidade) => {
                    const [lng, lat] = unidade.geometry.coordinates;
                    const grupo = GRUPOS_UNIDADE[unidade.properties.grupo];
                    const destacada = unidade.properties.id === unidadeDestacadaId;
                    return (
                        <CircleMarker
                            key={unidade.properties.id}
                            center={[lat, lng]}
                            radius={destacada ? 12 : 7}
                            pathOptions={{
                                color: "#ffffff",
                                weight: destacada ? 3 : 1.5,
                                fillColor: grupo.cor,
                                fillOpacity: 0.95,
                            }}
                            eventHandlers={{ click: () => onSelecionarUnidade?.(unidade) }}
                        >
                            <Tooltip direction="top" offset={[0, -6]}>
                                {grupo.icone} {unidade.properties.nome}
                            </Tooltip>
                        </CircleMarker>
                    );
                })}

                {/* Camada 3: ocorrências registradas pelos cidadãos */}
                {ocorrencias.map((ocorrencia) => {
                    const categoria = buscarCategoria(ocorrencia.categoria);
                    return (
                        <Marker
                            key={ocorrencia.id}
                            position={[ocorrencia.latitude, ocorrencia.longitude]}
                            icon={iconeEmoji(categoria.icone, categoria.cor)}
                        >
                            <Tooltip direction="top" offset={[0, -28]}>
                                {categoria.nome}
                            </Tooltip>
                        </Marker>
                    );
                })}

                {/* Posição do usuário com o círculo de precisão do GPS */}
                {posicaoUsuario && (
                    <>
                        {posicaoUsuario.precisao && (
                            <Circle
                                center={[posicaoUsuario.lat, posicaoUsuario.lng]}
                                radius={posicaoUsuario.precisao}
                                pathOptions={{ color: "#2563eb", weight: 1, fillOpacity: 0.1 }}
                            />
                        )}
                        <CircleMarker
                            center={[posicaoUsuario.lat, posicaoUsuario.lng]}
                            radius={8}
                            pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }}
                        >
                            <Tooltip>Você está aqui</Tooltip>
                        </CircleMarker>
                    </>
                )}

                {/* Ponto escolhido para registrar a ocorrência */}
                {pontoSelecionado && (
                    <Marker
                        position={[pontoSelecionado.lat, pontoSelecionado.lng]}
                        icon={iconeEmoji("📍", "#0f766e")}
                    />
                )}

                <OuvirCliques onCliqueMapa={onCliqueMapa} />
                <Enquadrar pontos={enquadrar} zoomMaximo={zoomMaximo} />
            </MapContainer>
        </div>
    );
}
