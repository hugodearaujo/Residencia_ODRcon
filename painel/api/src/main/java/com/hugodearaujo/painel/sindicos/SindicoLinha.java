package com.hugodearaujo.painel.sindicos;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.hugodearaujo.painel.comum.CondominioResumo;

/**
 * SindicoLinha do contrato. {@code pendentes}: diálogos abertos em que ele é o requerido num
 * condomínio do qual é síndico e a vez é dele; {@code chamadosAbertos}: chamados que ele abriu e
 * ainda não foram resolvidos.
 */
public record SindicoLinha(UUID userId, String nome, String email, String telefone,
                           List<CondominioResumo> condominios, OffsetDateTime ultimoAcesso,
                           long pendentes, OffsetDateTime pendenteMaisAntigoDesde,
                           long chamadosAbertos, OffsetDateTime criadoEm) {
}
