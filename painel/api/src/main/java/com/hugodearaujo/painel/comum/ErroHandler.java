package com.hugodearaujo.painel.comum;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Todo erro da API sai no formato { erro, campos } do contrato. */
@RestControllerAdvice
public class ErroHandler {

    private static final Logger log = LoggerFactory.getLogger(ErroHandler.class);

    public record Erro(String erro, Map<String, String> campos) {
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Erro> api(ApiException e) {
        return ResponseEntity.status(e.status())
                .body(new Erro(e.getMessage(), e.campos().isEmpty() ? null : e.campos()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Erro> validacao(MethodArgumentNotValidException e) {
        Map<String, String> campos = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> campos.putIfAbsent(f.getField(), f.getDefaultMessage()));
        return ResponseEntity.badRequest().body(new Erro("Confira os campos destacados.", campos));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Erro> inesperado(Exception e) {
        log.error("Erro inesperado na API", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new Erro("Algo deu errado do nosso lado. Tente de novo em instantes.", null));
    }
}
