// Guarda as ocorrências no próprio aparelho, com IndexedDB (banco de dados do navegador).
// Funciona sem internet e não precisa de servidor: ideal para o protótipo.
// Na versão completa, estas funções seriam trocadas por chamadas à API do servidor.

const NOME_BANCO = "radar-sobral";
const VERSAO_BANCO = 1;
const TABELA = "ocorrencias";

function abrirBanco() {
    return new Promise((resolver, rejeitar) => {
        const pedido = indexedDB.open(NOME_BANCO, VERSAO_BANCO);

        // Roda só na primeira vez (ou quando a versão muda): cria a "tabela"
        pedido.onupgradeneeded = () => {
            const banco = pedido.result;
            if (!banco.objectStoreNames.contains(TABELA)) {
                banco.createObjectStore(TABELA, { keyPath: "id" });
            }
        };

        pedido.onsuccess = () => resolver(pedido.result);
        pedido.onerror = () => rejeitar(pedido.error);
    });
}

async function executar(modo, operacao) {
    const banco = await abrirBanco();
    return new Promise((resolver, rejeitar) => {
        const transacao = banco.transaction(TABELA, modo);
        const pedido = operacao(transacao.objectStore(TABELA));
        transacao.oncomplete = () => resolver(pedido?.result);
        transacao.onerror = () => rejeitar(transacao.error);
    });
}

export function salvarOcorrencia(ocorrencia) {
    return executar("readwrite", (tabela) => tabela.put(ocorrencia));
}

export function excluirOcorrencia(id) {
    return executar("readwrite", (tabela) => tabela.delete(id));
}

export async function listarOcorrencias() {
    const lista = (await executar("readonly", (tabela) => tabela.getAll())) || [];
    // Mais recentes primeiro
    return lista.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm));
}

/**
 * Converte as ocorrências para GeoJSON (FeatureCollection de pontos),
 * o mesmo formato que o servidor receberia na versão completa.
 */
export function ocorrenciasParaGeoJSON(ocorrencias) {
    return {
        type: "FeatureCollection",
        features: ocorrencias.map(({ latitude, longitude, foto, ...atributos }) => ({
            type: "Feature",
            properties: { ...atributos, temFoto: Boolean(foto) },
            geometry: { type: "Point", coordinates: [longitude, latitude] },
        })),
    };
}
