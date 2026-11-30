"use client";

import dynamic from "next/dynamic";

// O Leaflet precisa do objeto window, que só existe no navegador.
// Por isso o mapa é importado sem SSR (ssr: false).
const MapaDinamico = dynamic(() => import("./Mapa"), {
    ssr: false,
    loading: () => <div className="mapa-moldura mapa-carregando">Carregando o mapa...</div>,
});

export default MapaDinamico;
