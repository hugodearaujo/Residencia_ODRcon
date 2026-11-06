package com.hugodearaujo.painel.comum;

import java.util.Map;

import org.springframework.http.HttpStatus;

/** Erro com status e mensagem prontos para a pessoa (formato do contrato: { erro, campos }). */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final Map<String, String> campos;

    public ApiException(HttpStatus status, String mensagem) {
        this(status, mensagem, Map.of());
    }

    public ApiException(HttpStatus status, String mensagem, Map<String, String> campos) {
        super(mensagem);
        this.status = status;
        this.campos = campos;
    }

    public HttpStatus status() {
        return status;
    }

    public Map<String, String> campos() {
        return campos;
    }

    public static ApiException naoEncontrado(String oque) {
        return new ApiException(HttpStatus.NOT_FOUND, oque + " não encontrado.");
    }

    public static ApiException proibido() {
        return new ApiException(HttpStatus.FORBIDDEN, "Você não tem acesso a isso.");
    }

    public static ApiException invalido(String campo, String mensagem) {
        return new ApiException(HttpStatus.BAD_REQUEST, mensagem, Map.of(campo, mensagem));
    }
}
