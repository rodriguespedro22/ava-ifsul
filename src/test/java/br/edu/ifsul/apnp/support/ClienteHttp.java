package br.edu.ifsul.apnp.support;

import java.net.CookieManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

/** Cliente HTTP de teste que guarda o cookie de sessão, como um navegador. */
public class ClienteHttp {

    private final int porta;
    private final HttpClient http = HttpClient.newBuilder().cookieHandler(new CookieManager()).build();

    public ClienteHttp(int porta) {
        this.porta = porta;
    }

    public HttpResponse<String> get(String caminho) {
        return enviar("GET", caminho, null);
    }

    public HttpResponse<String> post(String caminho, String json) {
        return enviar("POST", caminho, json);
    }

    public HttpResponse<String> put(String caminho, String json) {
        return enviar("PUT", caminho, json);
    }

    public HttpResponse<String> delete(String caminho) {
        return enviar("DELETE", caminho, null);
    }

    public HttpResponse<String> login(String username, String senha) {
        return post("/api/auth/login", "{\"username\":\"" + username + "\",\"senha\":\"" + senha + "\"}");
    }

    public HttpResponse<String> enviar(String metodo, String caminho, String json) {
        try {
            HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + caminho));
            if (json == null) {
                b.method(metodo, HttpRequest.BodyPublishers.noBody());
            } else {
                b.header("Content-Type", "application/json").method(metodo, HttpRequest.BodyPublishers.ofString(json));
            }
            return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public HttpResponse<byte[]> bytes(String caminho) {
        try {
            return http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + porta + caminho)).GET().build(),
                    HttpResponse.BodyHandlers.ofByteArray());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public HttpResponse<String> upload(String caminho, String nomeArquivo, byte[] conteudo) {
        try {
            String fronteira = "----apnp" + System.nanoTime();
            byte[] inicio = ("--" + fronteira + "\r\nContent-Disposition: form-data; name=\"arquivo\"; filename=\""
                    + nomeArquivo + "\"\r\nContent-Type: application/octet-stream\r\n\r\n")
                    .getBytes(java.nio.charset.StandardCharsets.UTF_8);
            byte[] fim = ("\r\n--" + fronteira + "--\r\n").getBytes(java.nio.charset.StandardCharsets.UTF_8);
            byte[] corpo = new byte[inicio.length + conteudo.length + fim.length];
            System.arraycopy(inicio, 0, corpo, 0, inicio.length);
            System.arraycopy(conteudo, 0, corpo, inicio.length, conteudo.length);
            System.arraycopy(fim, 0, corpo, inicio.length + conteudo.length, fim.length);
            HttpRequest r = HttpRequest.newBuilder(URI.create("http://localhost:" + porta + caminho))
                    .header("Content-Type", "multipart/form-data; boundary=" + fronteira)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(corpo)).build();
            return http.send(r, HttpResponse.BodyHandlers.ofString());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
