// Operações geoespaciais do Radar Sobral.
// As coordenadas chegam em graus (WGS 84 / EPSG:4326), como o GPS e o GeoJSON entregam.

const RAIO_MEDIO_TERRA_METROS = 6371000;
const GRAUS_PARA_RADIANOS = Math.PI / 180;

// Centro aproximado da sede de Sobral: [latitude, longitude]
export const CENTRO_SOBRAL = [-3.6880, -40.3497];

/**
 * Distância em metros entre dois pontos sobre a curvatura da Terra (Fórmula de Haversine).
 */
export function haversine(lat1, lng1, lat2, lng2) {
    const phi1 = lat1 * GRAUS_PARA_RADIANOS;
    const phi2 = lat2 * GRAUS_PARA_RADIANOS;
    const deltaPhi = (lat2 - lat1) * GRAUS_PARA_RADIANOS;
    const deltaLambda = (lng2 - lng1) * GRAUS_PARA_RADIANOS;

    const a =
        Math.sin(deltaPhi / 2) ** 2 +
        Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return RAIO_MEDIO_TERRA_METROS * c;
}

/**
 * Mostra a distância em metros (até 1 km) ou em quilômetros.
 */
export function formatarDistancia(metros) {
    if (!Number.isFinite(metros)) return "-";
    if (metros < 1000) return `${Math.round(metros)} m`;
    return `${(metros / 1000).toFixed(1).replace(".", ",")} km`;
}

/**
 * Ordena as unidades (feições GeoJSON de ponto) pela distância até um local.
 * Devolve uma lista nova com a distância calculada em cada item.
 */
export function ordenarPorDistancia(unidades, lat, lng) {
    return unidades
        .map((unidade) => {
            const [lngU, latU] = unidade.geometry.coordinates;
            return { ...unidade, distancia: haversine(lat, lng, latU, lngU) };
        })
        .sort((a, b) => a.distancia - b.distancia);
}

/**
 * A unidade mais próxima de um local (opcionalmente só de um grupo: "educacao" ou "saude").
 */
export function unidadeMaisProxima(unidades, lat, lng, grupo) {
    const lista = grupo ? unidades.filter((u) => u.properties.grupo === grupo) : unidades;
    return ordenarPorDistancia(lista, lat, lng)[0] || null;
}

/**
 * Ponto dentro de polígono (algoritmo do raio / ray casting).
 * Um raio horizontal saindo do ponto cruza a borda um número ímpar de vezes se o ponto está dentro.
 * "anel" é uma lista de [longitude, latitude], como no GeoJSON.
 */
function pontoNoAnel(lng, lat, anel) {
    let dentro = false;
    for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
        const [xi, yi] = anel[i];
        const [xj, yj] = anel[j];
        const cruza = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
        if (cruza) dentro = !dentro;
    }
    return dentro;
}

/**
 * Verifica se um ponto está dentro de uma feição GeoJSON de Polygon ou MultiPolygon
 * (respeitando os buracos do polígono).
 */
export function pontoDentroDoPoligono(lat, lng, feicao) {
    const { type, coordinates } = feicao.geometry;
    const poligonos = type === "Polygon" ? [coordinates] : coordinates;

    return poligonos.some(([exterior, ...buracos]) => {
        if (!pontoNoAnel(lng, lat, exterior)) return false;
        return !buracos.some((buraco) => pontoNoAnel(lng, lat, buraco));
    });
}
