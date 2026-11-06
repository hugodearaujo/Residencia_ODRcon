package com.hugodearaujo.painel.auth;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.comum.CondominioResumo;
import com.hugodearaujo.painel.comum.Telefones;

/** Confere e-mail, senha e área; monta a Sessao; troca a senha. */
@Service
public class LoginService {

    public static final String AREA_SINDICO = "sindico";
    public static final String AREA_ODRCON = "odrcon";

    /** Hash de uma senha qualquer: quando o e-mail não existe, comparamos com ele para gastar o mesmo tempo. */
    private static final String HASH_DE_MENTIRA = new BCryptPasswordEncoder().encode(UUID.randomUUID().toString());

    private final Contas contas;
    private final LimiteDeTentativas limite;
    private final BCryptPasswordEncoder bcrypt;
    private final JdbcClient jdbc;
    private final Auditoria auditoria;

    public LoginService(Contas contas, LimiteDeTentativas limite, BCryptPasswordEncoder bcrypt, JdbcClient jdbc,
                        Auditoria auditoria) {
        this.contas = contas;
        this.limite = limite;
        this.bcrypt = bcrypt;
        this.jdbc = jdbc;
        this.auditoria = auditoria;
    }

    /** 401 (e-mail ou senha), 403 (sem acesso à área) ou 429 (tentativas demais). */
    public UsuarioLogado autenticar(String email, String senha, String area, String ip) {
        long espera = limite.bloqueadoPor(email, ip);
        if (espera > 0) {
            throw new MuitasTentativas(espera);
        }
        var credencial = contas.porEmail(email);
        boolean confere = senhaConfere(senha, credencial.map(Contas.Credencial::hash).orElse(null));
        if (credencial.isEmpty() || !confere || credencial.get().bloqueado()) {
            limite.falhou(email, ip);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos.");
        }
        var c = credencial.get();
        limite.sucesso(email, ip);
        if (!temAcesso(c.id(), area)) {
            throw new ApiException(HttpStatus.FORBIDDEN, AREA_SINDICO.equals(area)
                    ? "Esta conta não é de síndico de um condomínio atendido pela ODRCon."
                    : "Esta conta não é da equipe da ODRCon.");
        }
        return new UsuarioLogado(c.id(), c.nome(), c.email(), area);
    }

    public boolean temAcesso(UUID userId, String area) {
        if (AREA_SINDICO.equals(area)) {
            return contas.temPapel(userId, "sindico") && !contas.condominiosDoSindico(userId).isEmpty();
        }
        return AREA_ODRCON.equals(area) && contas.temPapel(userId, "gerente_plataforma");
    }

    public Sessao sessao(UsuarioLogado eu, java.time.OffsetDateTime anterior) {
        List<CondominioResumo> condominios = eu.sindico() ? contas.condominiosDoSindico(eu.id()) : List.of();
        var c = contas.porId(eu.id()).orElse(null);
        String nome = c != null ? c.nome() : eu.nome();
        String email = c != null ? c.email() : eu.email();
        String telefone = Telefones.exibir(contas.telefone(eu.id()).orElse(null));
        return new Sessao(new Sessao.Usuario(eu.id(), nome, email, telefone), eu.area(), condominios, anterior);
    }

    public Sessao sessao(UsuarioLogado eu) {
        return sessao(eu, contas.visitaAnterior(eu.id(), eu.area()));
    }

    /** Troca a senha do portal (a mesma do login do painel). 400 se a atual não confere. */
    @Transactional
    public void trocarSenha(UsuarioLogado eu, String atual, String nova, String ip) {
        long espera = limite.bloqueadoPor(eu.email(), ip);
        if (espera > 0) {
            throw new MuitasTentativas(espera);
        }
        var c = contas.porId(eu.id()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED,
                "Sua sessão terminou. Entre de novo."));
        if (!senhaConfere(atual, c.hash())) {
            limite.falhou(eu.email(), ip);
            throw ApiException.invalido("senhaAtual", "A senha atual não confere.");
        }
        if (nova.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw ApiException.invalido("novaSenha", "A nova senha pode ter no máximo 72 caracteres.");
        }
        auditoria.como(eu.id());
        jdbc.sql("""
                update auth.users
                   set encrypted_password = extensions.crypt(:nova, extensions.gen_salt('bf', 10)), updated_at = now()
                 where id = :id
                """)
                .param("nova", nova).param("id", eu.id()).update();
    }

    private boolean senhaConfere(String senha, String hash) {
        if (senha == null || senha.isEmpty() || senha.getBytes(StandardCharsets.UTF_8).length > 72) {
            bcrypt.matches("x", HASH_DE_MENTIRA);
            return false;
        }
        if (hash == null || !hash.startsWith("$2")) {
            bcrypt.matches(senha, HASH_DE_MENTIRA);
            return false;
        }
        try {
            return bcrypt.matches(senha, hash);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    /** 429 com Retry-After. */
    public static class MuitasTentativas extends ApiException {
        private final long segundos;

        public MuitasTentativas(long segundos) {
            super(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Aguarde " + minutos(segundos)
                    + " e tente de novo.", Map.of());
            this.segundos = segundos;
        }

        public long segundos() {
            return segundos;
        }

        private static String minutos(long segundos) {
            long m = Math.max(1, (segundos + 59) / 60);
            return m == 1 ? "1 minuto" : m + " minutos";
        }
    }
}
