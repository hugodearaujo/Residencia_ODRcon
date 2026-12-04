package com.hugodearaujo.painel.sindicos;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.comum.CondominioResumo;
import com.hugodearaujo.painel.comum.Telefones;
import com.hugodearaujo.painel.metricas.Caso;
import com.hugodearaujo.painel.metricas.CasosRepo;

/**
 * Síndicos, pela equipe da ODRCon: lista, cadastro (com login no portal), edição, nova senha e
 * vínculo com condomínios. A senha temporária é devolvida uma única vez e não fica guardada.
 */
@Service
public class SindicosService {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final SindicosRepo repo;
    private final CasosRepo casos;
    private final Auditoria auditoria;

    public SindicosService(SindicosRepo repo, CasosRepo casos, Auditoria auditoria) {
        this.repo = repo;
        this.casos = casos;
        this.auditoria = auditoria;
    }

    public record NovoSindico(String nome, String email, String telefone, UUID condominioId) {
    }

    public record EdicaoSindico(String nome, String telefone) {
    }

    public record SindicoCriado(SindicoLinha sindico, String senhaTemporaria) {
    }

    public record SenhaNova(String senhaTemporaria) {
    }

    // ---------- leitura ----------

    public List<SindicoLinha> listar(UUID condominioId) {
        return linhas(repo.pessoas(condominioId));
    }

    private SindicoLinha linha(UUID userId) {
        return linhas(List.of(repo.pessoa(userId).orElseThrow(() -> ApiException.naoEncontrado("Síndico")))).getFirst();
    }

    /**
     * Pendentes: diálogos em que o síndico é o requerido, num condomínio do qual é síndico, e a vez é
     * dele (AGUARDANDO_REQUERIDO_*), contando desde a última movimentação.
     */
    private List<SindicoLinha> linhas(List<SindicosRepo.Pessoa> pessoas) {
        if (pessoas.isEmpty()) {
            return List.of();
        }
        Map<UUID, List<CondominioResumo>> condominios = new HashMap<>();
        Map<UUID, Set<UUID>> idsCondominios = new HashMap<>();
        for (SindicosRepo.Vinculo v : repo.vinculos()) {
            condominios.computeIfAbsent(v.userId(), k -> new ArrayList<>()).add(v.condominio());
            idsCondominios.computeIfAbsent(v.userId(), k -> new HashSet<>()).add(v.condominio().id());
        }
        Map<UUID, Long> pendentes = new HashMap<>();
        Map<UUID, OffsetDateTime> maisAntigo = new HashMap<>();
        for (Caso c : casos.todos()) {
            if (c.vezDoRequerido() && c.requeridoId() != null
                    && idsCondominios.getOrDefault(c.requeridoId(), Set.of()).contains(c.condominioId())) {
                pendentes.merge(c.requeridoId(), 1L, Long::sum);
                maisAntigo.merge(c.requeridoId(), c.vezDesde(), (a, b) -> a.isBefore(b) ? a : b);
            }
        }
        return pessoas.stream().map(p -> new SindicoLinha(p.userId(), p.nome(), p.email(), p.telefone(),
                condominios.getOrDefault(p.userId(), List.of()), p.ultimoAcesso(),
                pendentes.getOrDefault(p.userId(), 0L), maisAntigo.get(p.userId()), p.chamadosAbertos(),
                p.criadoEm())).toList();
    }

    // ---------- escrita ----------

    /**
     * E-mail novo: cria o login (auth.users + auth.identities), o perfil, o papel sindico e o vínculo,
     * e devolve a senha temporária. E-mail que já tem login: só acrescenta o papel e o vínculo.
     */
    @Transactional
    public SindicoCriado criar(NovoSindico pedido, UUID por) {
        String nome = limpo(pedido == null ? null : pedido.nome());
        String email = limpo(pedido == null ? null : pedido.email());
        email = email == null ? null : email.toLowerCase(java.util.Locale.ROOT);
        String telefoneInformado = limpo(pedido == null ? null : pedido.telefone());
        String telefone = telefoneInformado == null ? null : Telefones.mascara(telefoneInformado);
        UUID condominioId = pedido == null ? null : pedido.condominioId();

        Map<String, String> erros = new LinkedHashMap<>();
        erroDeNome(nome, erros);
        if (email == null || email.length() > 255 || !EMAIL.matcher(email).matches()) {
            erros.put("email", "Informe um e-mail válido.");
        }
        if (telefoneInformado != null && telefone == null) {
            erros.put("telefone", Telefones.MENSAGEM_INVALIDO);
        }
        if (condominioId == null) {
            erros.put("condominioId", "Escolha o condomínio.");
        }
        if (!erros.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Confira os campos destacados.", erros);
        }
        if (!repo.condominioExiste(condominioId)) {
            throw ApiException.naoEncontrado("Condomínio");
        }

        auditoria.como(por);
        String senha = null;
        UUID userId = repo.usuarioPorEmail(email).orElse(null);
        if (userId != null) {
            if (repo.sindicoDe(userId, condominioId)) {
                throw new ApiException(HttpStatus.CONFLICT, "Essa pessoa já é síndica deste condomínio.",
                        Map.of("email", "Já é síndico deste condomínio."));
            }
            repo.gravarPerfil(userId, nome, telefone, false);
        } else {
            userId = UUID.randomUUID();
            senha = SenhaTemporaria.gerar();
            try {
                repo.criarLogin(userId, email, senha, nome);
            } catch (DataIntegrityViolationException e) {
                throw new ApiException(HttpStatus.CONFLICT, "Já existe um login com esse e-mail.",
                        Map.of("email", "Já existe um login com esse e-mail."));
            }
            repo.gravarPerfil(userId, nome, telefone, true);
            repo.tirarCondominoSeNaoMora(userId);
        }
        repo.darPapelSindico(userId);
        repo.vincular(condominioId, userId, por);
        return new SindicoCriado(linha(userId), senha);
    }

    @Transactional
    public SindicoLinha editar(UUID userId, EdicaoSindico pedido, UUID por) {
        String nome = limpo(pedido == null ? null : pedido.nome());
        String telefoneInformado = limpo(pedido == null ? null : pedido.telefone());
        // Telefone que não mudou fica como está, mesmo fora do padrão (os de demonstração usam DDD 00).
        String telefone = telefoneInformado == null ? null
                : Telefones.mascaraOuAtual(telefoneInformado, repo.telefoneGravado(userId));
        Map<String, String> erros = new LinkedHashMap<>();
        erroDeNome(nome, erros);
        if (telefoneInformado != null && telefone == null) {
            erros.put("telefone", Telefones.MENSAGEM_INVALIDO);
        }
        if (!erros.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Confira os campos destacados.", erros);
        }
        exigirSindico(userId);
        auditoria.como(por);
        repo.gravarPerfil(userId, nome, telefone, true);
        return linha(userId);
    }

    @Transactional
    public SenhaNova novaSenha(UUID userId, UUID por) {
        exigirSindico(userId);
        if (!repo.temLogin(userId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Esse síndico não tem login no portal.");
        }
        auditoria.como(por);
        String senha = SenhaTemporaria.gerar();
        repo.trocarSenha(userId, senha);
        return new SenhaNova(senha);
    }

    /** Vincula ao condomínio e torna o síndico principal (condominios.sindico_id). */
    @Transactional
    public void vincular(UUID condominioId, UUID userId, UUID por) {
        if (!repo.condominioExiste(condominioId)) {
            throw ApiException.naoEncontrado("Condomínio");
        }
        if (!repo.temLogin(userId)) {
            throw ApiException.naoEncontrado("Usuário");
        }
        auditoria.como(por);
        repo.garantirPerfil(userId);
        repo.darPapelSindico(userId);
        repo.vincular(condominioId, userId, por);
    }

    /** Tira o vínculo. O papel sindico fica: sem condomínio, ele não entra na área do síndico. */
    @Transactional
    public void desvincular(UUID condominioId, UUID userId, UUID por) {
        if (!repo.sindicoDe(userId, condominioId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Esse síndico não está vinculado a este condomínio.");
        }
        auditoria.como(por);
        repo.desvincular(condominioId, userId);
    }

    private void exigirSindico(UUID userId) {
        if (!repo.ehSindico(userId)) {
            throw ApiException.naoEncontrado("Síndico");
        }
    }

    private static void erroDeNome(String nome, Map<String, String> erros) {
        if (nome == null || nome.length() < 2 || nome.length() > 120) {
            erros.put("nome", "Informe o nome (de 2 a 120 caracteres).");
        }
    }

    private static String limpo(String s) {
        if (s == null) {
            return null;
        }
        String t = s.strip();
        return t.isEmpty() ? null : t;
    }
}
