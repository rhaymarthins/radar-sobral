import Link from "next/link";

// Tela provisória: a funcionalidade "Perto de mim" está prevista para a próxima etapa.
export default function TelaPerto() {
    return (
        <section className="cartao">
            <h2>🧭 Perto de mim</h2>
            <div className="aviso">🚧 Funcionalidade em desenvolvimento.</div>
            <p className="suave">
                Em breve esta tela vai usar o GPS para mostrar a escola e a unidade de saúde mais próximas de você, com a
                distância em linha reta e o tempo estimado a pé.
            </p>
            <Link className="botao secundario" href="/">
                Voltar para o mapa
            </Link>
        </section>
    );
}
