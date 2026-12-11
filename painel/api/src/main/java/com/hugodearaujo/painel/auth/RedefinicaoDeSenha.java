package com.hugodearaujo.painel.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.email.Correio;

import jakarta.annotation.PreDestroy;

/**
 * "Esqueci a senha": pedir o link (por e-mail), conferir o link e criar a senha nova.
 * <ul>
 * <li>O pedido responde igual exista a conta ou não, e o e-mail sai depois da resposta: nem o
 * texto nem o tempo dizem quem tem login.</li>
 * <li>O link leva um token aleatório de 256 bits no fragmento (#), que não vai para o servidor
 * nem para os logs do Cloudflare ao abrir a página; o banco guarda só o SHA-256 dele.</li>
 * <li>Vale por {@link #VALIDADE} e uma vez só: criar a senha invalida todos os links da pessoa.</li>
 * </ul>
 */
@Service
public class RedefinicaoDeSenha {

    static final Duration VALIDADE = Duration.ofHours(1);
    static final Duration ESPACO_ENTRE_LINKS = Duration.ofMinutes(1);

    private static final Logger log = LoggerFactory.getLogger(RedefinicaoDeSenha.class);
    private static final SecureRandom ALEATORIO = new SecureRandom();
    private static final String LINK_INVALIDO = "Este link não vale mais. Peça um novo.";

    /** Quem abriu um link válido: o e-mail (para a pessoa saber de que conta é) e a área do painel. */
    public record LinkValido(String email, String area) {
    }

    private record Pedido(UUID id, UUID userId, String area) {
    }

    private final Contas contas;
    private final LoginService login;
    private final LimiteDeTentativas limiteLogin;
    private final JdbcClient jdbc;
    private final Auditoria auditoria;
    private final Correio correio;
    private final String urlPublica;
    private final ExecutorService envios = Executors.newVirtualThreadPerTaskExecutor();

    /** Por e-mail: um link por minuto (a tela espera o mesmo minuto para "Enviar de novo"). */
    private LimiteDeTentativas pedidosPorEmailMinuto;
    /** Por e-mail: no 4º pedido em 1 hora, não manda mais. Nos dois casos responde igual, sem dizer nada. */
    private LimiteDeTentativas pedidosPorEmail;
    /** Por IP: 10 pedidos em 1 hora, depois 429. */
    private LimiteDeTentativas pedidosPorIp;
    /** Por IP: 20 links inválidos em 15 minutos, depois 429. */
    private LimiteDeTentativas linksInvalidos;

    public RedefinicaoDeSenha(Contas contas, LoginService login, LimiteDeTentativas limiteLogin, JdbcClient jdbc,
                              Auditoria auditoria, Correio correio, @Value("${painel.url-publica}") String urlPublica) {
        this.contas = contas;
        this.login = login;
        this.limiteLogin = limiteLogin;
        this.jdbc = jdbc;
        this.auditoria = auditoria;
        this.correio = correio;
        this.urlPublica = urlPublica.replaceAll("/+$", "");
        usarRelogio(Clock.systemUTC());
    }

    /** Limites zerados, contando por este relógio (os testes passam um relógio que eles avançam). */
    void usarRelogio(Clock relogio) {
        pedidosPorEmailMinuto = new LimiteDeTentativas(relogio, 1, ESPACO_ENTRE_LINKS);
        pedidosPorEmail = new LimiteDeTentativas(relogio, 3, Duration.ofHours(1));
        pedidosPorIp = new LimiteDeTentativas(relogio, 10, Duration.ofHours(1));
        linksInvalidos = new LimiteDeTentativas(relogio, 20, Duration.ofMinutes(15));
    }

    @PreDestroy
    void encerrar() {
        envios.close();
    }

    /**
     * Manda o link se o e-mail é de uma conta ativa com acesso ao painel: à área pedida ou, se não
     * tem essa, à outra (quem é da equipe e pediu na tela do síndico recebe o link da equipe).
     */
    public void pedir(String email, String area, String ip) {
        long espera = pedidosPorIp.bloqueadoPor("", ip);
        if (espera > 0) {
            throw new LoginService.MuitasTentativas(espera);
        }
        pedidosPorIp.falhou("", ip);
        String chave = email.trim().toLowerCase();
        if (pedidosPorEmailMinuto.bloqueadoPor(chave, "") > 0 || pedidosPorEmail.bloqueadoPor(chave, "") > 0) {
            log.info("Esqueci a senha: limite de pedidos para {}", Correio.mascarar(chave));
            return;
        }
        pedidosPorEmailMinuto.falhou(chave, "");
        pedidosPorEmail.falhou(chave, "");

        // Daqui em diante, depois da resposta: o tempo dela não muda com a conta existir ou não.
        envios.execute(() -> {
            try {
                enviarLink(email, area, ip);
            } catch (RuntimeException e) {
                log.warn("Esqueci a senha: link não enviado para {}. {}", Correio.mascarar(chave), e.getMessage());
            }
        });
    }

    private void enviarLink(String email, String area, String ip) {
        var conta = contas.porEmail(email).filter(c -> !c.bloqueado()).orElse(null);
        if (conta == null) {
            return;
        }
        String outra = LoginService.AREA_SINDICO.equals(area) ? LoginService.AREA_ODRCON : LoginService.AREA_SINDICO;
        String destino = login.temAcesso(conta.id(), area) ? area : login.temAcesso(conta.id(), outra) ? outra : null;
        if (destino == null) {
            return;
        }

        String token = novoToken();
        jdbc.sql("""
                insert into painel.redefinicoes_senha (user_id, area, token_hash, expira_em, ip)
                values (:u, :a, :h, now() + :s * interval '1 second', :ip)
                """)
                .param("u", conta.id()).param("a", destino).param("h", hash(token))
                .param("s", VALIDADE.toSeconds()).param("ip", ip).update();

        String link = urlPublica + "/" + destino + "/redefinir-senha#" + token;
        correio.enviar(EmailRedefinicao.montar(conta.nome(), conta.email(), destino, link, VALIDADE.toMinutes()));
    }

    /** O link ainda vale? 410 se não (expirou, já foi usado ou nunca existiu). */
    public LinkValido conferir(String token, String ip) {
        var pedido = buscar(token, ip, false);
        var conta = contas.porId(pedido.userId()).filter(c -> !c.bloqueado())
                .orElseThrow(() -> new ApiException(HttpStatus.GONE, LINK_INVALIDO));
        return new LinkValido(conta.email(), pedido.area());
    }

    /**
     * Grava a senha nova e invalida todos os links da pessoa. Devolve quem entra em seguida, ou null
     * se a conta perdeu o acesso à área nesse meio-tempo (a senha muda do mesmo jeito).
     */
    @Transactional
    public UsuarioLogado redefinir(String token, String nova, String ip) {
        if (nova.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw ApiException.invalido("novaSenha", "A nova senha pode ter no máximo 72 caracteres.");
        }
        var pedido = buscar(token, ip, true);
        var conta = contas.porId(pedido.userId()).filter(c -> !c.bloqueado())
                .orElseThrow(() -> new ApiException(HttpStatus.GONE, LINK_INVALIDO));

        auditoria.como(conta.id());
        jdbc.sql("""
                update auth.users
                   set encrypted_password = extensions.crypt(:nova, extensions.gen_salt('bf', 10)), updated_at = now()
                 where id = :id
                """)
                .param("nova", nova).param("id", conta.id()).update();
        jdbc.sql("update painel.redefinicoes_senha set usado_em = now() where user_id = :u and usado_em is null")
                .param("u", conta.id()).update();
        // Quem acabou de provar que é dono do e-mail não continua bloqueado pelas senhas erradas de antes.
        limiteLogin.sucesso(conta.email(), ip);

        return login.temAcesso(conta.id(), pedido.area())
                ? new UsuarioLogado(conta.id(), conta.nome(), conta.email(), pedido.area())
                : null;
    }

    private Pedido buscar(String token, String ip, boolean travar) {
        long espera = linksInvalidos.bloqueadoPor("", ip);
        if (espera > 0) {
            throw new LoginService.MuitasTentativas(espera);
        }
        var pedido = jdbc.sql("""
                select id, user_id, area from painel.redefinicoes_senha
                 where token_hash = :h and usado_em is null and expira_em > now()
                """ + (travar ? " for update" : ""))
                .param("h", hash(token))
                .query((rs, n) -> new Pedido(rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class),
                        rs.getString("area")))
                .optional();
        if (pedido.isEmpty()) {
            linksInvalidos.falhou("", ip);
            throw new ApiException(HttpStatus.GONE, LINK_INVALIDO);
        }
        return pedido.get();
    }

    private static String novoToken() {
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String hash(String token) {
        try {
            var sha = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(sha.digest(token.trim().getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
