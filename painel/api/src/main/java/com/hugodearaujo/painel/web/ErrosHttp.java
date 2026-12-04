package com.hugodearaujo.painel.web;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import com.hugodearaujo.painel.auth.LoginService;
import com.hugodearaujo.painel.comum.ErroHandler.Erro;

/**
 * Erros do próprio Spring MVC no formato { erro, campos } do contrato. Vem antes do ErroHandler,
 * que trataria estes casos como 500.
 */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ErrosHttp {

    @ExceptionHandler(LoginService.MuitasTentativas.class)
    public ResponseEntity<Erro> muitasTentativas(LoginService.MuitasTentativas e) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(e.segundos()))
                .body(new Erro(e.getMessage(), null));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Erro> naoEncontrado(NoResourceFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new Erro("Não encontrado.", null));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Erro> metodo(HttpRequestMethodNotSupportedException e) {
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(new Erro("Operação não permitida.", null));
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<Erro> tipo(HttpMediaTypeNotSupportedException e) {
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(new Erro("Envie os dados em JSON.", null));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Erro> ilegivel(HttpMessageNotReadableException e) {
        return ResponseEntity.badRequest().body(new Erro("Não entendi os dados enviados.", null));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Erro> tipoDeParametro(MethodArgumentTypeMismatchException e) {
        return ResponseEntity.badRequest().body(new Erro("Valor inválido em " + e.getName() + ".",
                Map.of(e.getName(), "Valor inválido.")));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Erro> faltando(MissingServletRequestParameterException e) {
        return ResponseEntity.badRequest().body(new Erro("Informe " + e.getParameterName() + ".",
                Map.of(e.getParameterName(), "Obrigatório.")));
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<Erro> validacao(HandlerMethodValidationException e) {
        Map<String, String> campos = new LinkedHashMap<>();
        e.getParameterValidationResults().forEach(r -> r.getResolvableErrors().forEach(erro -> campos.putIfAbsent(
                r.getMethodParameter().getParameterName() == null ? "valor" : r.getMethodParameter().getParameterName(),
                erro.getDefaultMessage())));
        return ResponseEntity.badRequest().body(new Erro("Confira os campos destacados.", campos.isEmpty() ? null : campos));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<Erro> duplicado(DuplicateKeyException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new Erro("Esse registro já existe.", null));
    }
}
