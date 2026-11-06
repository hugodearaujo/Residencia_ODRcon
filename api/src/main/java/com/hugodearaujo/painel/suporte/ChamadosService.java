package com.hugodearaujo.painel.suporte;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.metricas.Tempo;

/**
 * Chamados de suporte: o síndico abre e responde pelo condomínio dele; a equipe da ODRCon vê todos,
 * responde e muda a situação. Abrir o detalhe marca o chamado como lido para quem abriu.
 */
@Service
public class ChamadosService {

    public static final Set<String> CATEGORIAS = Set.of("duvida", "problema", "regras", "cadastro", "outro");
    public static final Set<String> STATUS = Set.of("aberto", "em_atendimento", "resolvido");

    /** Não lidos primeiro, depois o atualizado mais recentemente. */
    private static final Comparator<ChamadoLinha> ORDEM = Comparator.comparing(ChamadoLinha::naoLido).reversed()
            .thenComparing(ChamadoLinha::atualizadoEm, Comparator.reverseOrder());

    private final ChamadosRepo repo;
    private final Auditoria auditoria;

    public ChamadosService(ChamadosRepo repo, Auditoria auditoria) {
        this.repo = repo;
        this.auditoria = auditoria;
    }

    public record NovoChamado(String assunto, String categoria, String mensagem) {
    }

    public record NovaMensagem(String mensagem) {
    }

    public record NovoStatus(String status) {
    }

    // ---------- síndico ----------

    public List<ChamadoLinha> listarDoCondominio(UUID condominioId) {
        OffsetDateTime agora = Tempo.agora();
        return repo.doCondominio(condominioId).stream().map(c -> c.linha(Papel.SINDICO, agora)).sorted(ORDEM).toList();
    }

    @Transactional
    public ChamadoDetalhe abrir(UUID condominioId, UUID sindicoId, NovoChamado pedido) {
        String assunto = limpo(pedido == null ? null : pedido.assunto());
        String categoria = limpo(pedido == null ? null : pedido.categoria());
        String mensagem = limpo(pedido == null ? null : pedido.mensagem());
        Map<String, String> erros = new LinkedHashMap<>();
        if (assunto == null || assunto.length() < 3 || assunto.length() > 140) {
            erros.put("assunto", "Escreva um assunto de 3 a 140 caracteres.");
        }
        if (categoria == null || !CATEGORIAS.contains(categoria)) {
            erros.put("categoria", "Escolha uma categoria.");
        }
        erroDeMensagem(mensagem).ifPresent(e -> erros.put("mensagem", e));
        if (!erros.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Confira os campos destacados.", erros);
        }
        auditoria.como(sindicoId);
        UUID id = repo.criar(condominioId, sindicoId, assunto, categoria, mensagem);
        return detalhe(id, Papel.SINDICO);
    }

    @Transactional
    public ChamadoDetalhe verComoSindico(UUID condominioId, UUID chamadoId) {
        exigirDoCondominio(condominioId, chamadoId);
        repo.marcarLido(chamadoId, Papel.SINDICO);
        return detalhe(chamadoId, Papel.SINDICO);
    }

    @Transactional
    public ChamadoDetalhe responderComoSindico(UUID condominioId, UUID chamadoId, UUID sindicoId, NovaMensagem pedido) {
        String mensagem = mensagemValida(pedido);
        exigirDoCondominio(condominioId, chamadoId);
        auditoria.como(sindicoId);
        repo.inserirMensagem(chamadoId, sindicoId, Papel.SINDICO, mensagem);
        repo.aposMensagemDoSindico(chamadoId);
        return detalhe(chamadoId, Papel.SINDICO);
    }

    // ---------- ODRCon ----------

    /** {@code status} aceita vários separados por vírgula. */
    public List<ChamadoLinha> listarParaOdrcon(String status, UUID condominioId) {
        Set<String> filtro = status == null || status.isBlank() ? Set.of()
                : Arrays.stream(status.split(",")).map(String::trim).filter(s -> !s.isEmpty())
                        .collect(Collectors.toSet());
        if (!STATUS.containsAll(filtro)) {
            throw ApiException.invalido("status", "Situação inválida: use aberto, em_atendimento ou resolvido.");
        }
        OffsetDateTime agora = Tempo.agora();
        List<Chamado> chamados = condominioId == null ? repo.todos() : repo.doCondominio(condominioId);
        return chamados.stream()
                .filter(c -> filtro.isEmpty() || filtro.contains(c.status()))
                .map(c -> c.linha(Papel.ODRCON, agora)).sorted(ORDEM).toList();
    }

    @Transactional
    public ChamadoDetalhe verComoOdrcon(UUID chamadoId) {
        exigirExistente(chamadoId);
        repo.marcarLido(chamadoId, Papel.ODRCON);
        return detalhe(chamadoId, Papel.ODRCON);
    }

    @Transactional
    public ChamadoDetalhe responderComoOdrcon(UUID chamadoId, UUID autorId, NovaMensagem pedido) {
        String mensagem = mensagemValida(pedido);
        exigirExistente(chamadoId);
        auditoria.como(autorId);
        repo.inserirMensagem(chamadoId, autorId, Papel.ODRCON, mensagem);
        repo.aposMensagemDaOdrcon(chamadoId);
        return detalhe(chamadoId, Papel.ODRCON);
    }

    @Transactional
    public ChamadoDetalhe mudarStatus(UUID chamadoId, UUID autorId, NovoStatus pedido) {
        String status = limpo(pedido == null ? null : pedido.status());
        if (status == null || !STATUS.contains(status)) {
            throw ApiException.invalido("status", "Escolha a situação: aberto, em_atendimento ou resolvido.");
        }
        exigirExistente(chamadoId);
        auditoria.como(autorId);
        repo.mudarStatus(chamadoId, status);
        return detalhe(chamadoId, Papel.ODRCON);
    }

    // ---------- comum ----------

    private ChamadoDetalhe detalhe(UUID chamadoId, Papel quem) {
        Chamado c = repo.chamado(chamadoId).orElseThrow(() -> ApiException.naoEncontrado("Chamado"));
        return ChamadoDetalhe.de(c.linha(quem, Tempo.agora()), repo.pessoa(c.abertoPor()), c.resolvidoEm(),
                repo.mensagens(chamadoId));
    }

    private void exigirDoCondominio(UUID condominioId, UUID chamadoId) {
        repo.chamado(chamadoId).filter(c -> c.condominio().id().equals(condominioId))
                .orElseThrow(() -> ApiException.naoEncontrado("Chamado"));
    }

    private void exigirExistente(UUID chamadoId) {
        repo.chamado(chamadoId).orElseThrow(() -> ApiException.naoEncontrado("Chamado"));
    }

    private static String mensagemValida(NovaMensagem pedido) {
        String mensagem = limpo(pedido == null ? null : pedido.mensagem());
        erroDeMensagem(mensagem).ifPresent(e -> {
            throw ApiException.invalido("mensagem", e);
        });
        return mensagem;
    }

    private static java.util.Optional<String> erroDeMensagem(String mensagem) {
        if (mensagem == null) {
            return java.util.Optional.of("Escreva a mensagem.");
        }
        if (mensagem.length() > 4000) {
            return java.util.Optional.of("A mensagem pode ter até 4.000 caracteres.");
        }
        return java.util.Optional.empty();
    }

    private static String limpo(String s) {
        if (s == null) {
            return null;
        }
        String t = s.strip();
        return t.isEmpty() ? null : t;
    }
}
