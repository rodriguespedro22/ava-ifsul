/**
 * Valida o parâmetro "voltar" do login: devolve "caminho?busca#âncora" só se apontar para a mesma origem.
 * Resolver com URL evita truques como "/\evil.com", que o navegador trata como "//evil.com".
 */
export function caminhoInterno(voltar, origem) {
    if (!voltar) return null;
    try {
        const url = new URL(voltar, origem);
        return url.origin === origem ? url.pathname + url.search + url.hash : null;
    } catch {
        return null;
    }
}
