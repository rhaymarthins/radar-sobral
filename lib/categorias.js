// Categorias de ocorrência que o cidadão pode registrar
export const CATEGORIAS_OCORRENCIA = [
    { id: "atendimento", nome: "Atendimento / falta de profissional", icone: "🩺", cor: "#ef4444" },
    { id: "estrutura", nome: "Estrutura do prédio", icone: "🏚️", cor: "#f97316" },
    { id: "dengue", nome: "Foco de dengue / água parada", icone: "🦟", cor: "#a855f7" },
    { id: "lixo", nome: "Lixo / entulho", icone: "🗑️", cor: "#84cc16" },
    { id: "iluminacao", nome: "Iluminação pública", icone: "💡", cor: "#eab308" },
    { id: "via", nome: "Buraco / calçada", icone: "🚧", cor: "#f59e0b" },
    { id: "seguranca", nome: "Segurança no entorno", icone: "🚨", cor: "#3b82f6" },
    { id: "outro", nome: "Outro", icone: "📌", cor: "#64748b" },
];

export function buscarCategoria(id) {
    return CATEGORIAS_OCORRENCIA.find((c) => c.id === id) || CATEGORIAS_OCORRENCIA.at(-1);
}

// Cores e ícones das camadas de unidades públicas
export const GRUPOS_UNIDADE = {
    educacao: { nome: "Educação", icone: "🏫", cor: "#2563eb" },
    saude: { nome: "Saúde", icone: "🏥", cor: "#dc2626" },
};

// Raio usado para ligar ocorrências a uma unidade ("ocorrências no entorno")
export const RAIO_ENTORNO_METROS = 300;
