// Reduz a foto tirada pela câmera antes de guardar.
// Uma foto de celular tem ~4 MB; reduzida para 1024 px em JPEG fica com ~150-250 KB.

const LADO_MAXIMO = 1024;
const QUALIDADE_JPEG = 0.7;

export function comprimirImagem(arquivo) {
    return new Promise((resolver, rejeitar) => {
        const leitor = new FileReader();

        leitor.onload = () => {
            const imagem = new Image();
            imagem.onload = () => {
                const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
                const largura = Math.round(imagem.width * escala);
                const altura = Math.round(imagem.height * escala);

                const canvas = document.createElement("canvas");
                canvas.width = largura;
                canvas.height = altura;
                canvas.getContext("2d").drawImage(imagem, 0, 0, largura, altura);

                resolver(canvas.toDataURL("image/jpeg", QUALIDADE_JPEG));
            };
            imagem.onerror = () => rejeitar(new Error("Não foi possível ler a imagem."));
            imagem.src = leitor.result;
        };

        leitor.onerror = () => rejeitar(leitor.error);
        leitor.readAsDataURL(arquivo);
    });
}
