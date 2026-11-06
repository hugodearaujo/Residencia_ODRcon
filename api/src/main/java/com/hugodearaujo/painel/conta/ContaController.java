package com.hugodearaujo.painel.conta;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.comum.Telefones;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** A conta de quem está logado: nome e telefone ficam no perfil do portal (public.profiles). */
@RestController
@RequestMapping("/api/conta")
public class ContaController {

    public record Conta(UUID id, String nome, String email, String telefone) {
    }

    public record ContaPedido(
            @NotBlank(message = "Informe seu nome.") @Size(min = 2, max = 120, message = "O nome precisa ter de 2 a 120 caracteres.") String nome,
            @Size(max = 30, message = "Telefone longo demais.") String telefone) {
    }

    private final JdbcClient jdbc;
    private final Auditoria auditoria;
    private final HttpSessionSecurityContextRepository contextos;

    public ContaController(JdbcClient jdbc, Auditoria auditoria, HttpSessionSecurityContextRepository contextos) {
        this.jdbc = jdbc;
        this.auditoria = auditoria;
        this.contextos = contextos;
    }

    @GetMapping
    public Conta conta(@AuthenticationPrincipal UsuarioLogado eu) {
        return ler(eu.id());
    }

    @PutMapping
    @Transactional
    public Conta salvar(@AuthenticationPrincipal UsuarioLogado eu, @Valid @RequestBody ContaPedido pedido,
                        HttpServletRequest req, HttpServletResponse res) {
        String telefone = null;
        if (pedido.telefone() != null && !pedido.telefone().isBlank()) {
            String atual = jdbc.sql("select phone from public.profiles where user_id = :u").param("u", eu.id())
                    .query(String.class).optional().orElse(null);
            telefone = Telefones.mascaraOuAtual(pedido.telefone(), atual);
            if (telefone == null) {
                throw ApiException.invalido("telefone", Telefones.MENSAGEM_INVALIDO);
            }
        }
        String nome = pedido.nome().trim().replaceAll("\\s+", " ");
        auditoria.como(eu.id());
        int alterados = jdbc.sql("update public.profiles set full_name = :n, phone = :t, updated_at = now() where user_id = :u")
                .param("n", nome).param("t", telefone).param("u", eu.id()).update();
        if (alterados == 0) {
            jdbc.sql("insert into public.profiles (user_id, full_name, phone) values (:u, :n, :t)")
                    .param("u", eu.id()).param("n", nome).param("t", telefone).update();
        }
        atualizarNomeNaSessao(eu, nome, req, res);
        return ler(eu.id());
    }

    private Conta ler(UUID id) {
        return jdbc.sql("""
                select u.id, u.email,
                       coalesce(nullif(trim(p.full_name), ''), nullif(trim(u.raw_user_meta_data->>'full_name'), ''), u.email) as nome,
                       p.phone
                  from auth.users u left join public.profiles p on p.user_id = u.id
                 where u.id = :id
                """)
                .param("id", id)
                .query((rs, n) -> new Conta(rs.getObject("id", UUID.class), rs.getString("nome"), rs.getString("email"),
                        Telefones.exibir(rs.getString("phone"))))
                .optional()
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sua sessão terminou. Entre de novo."));
    }

    /** O principal da sessão guarda o nome; troca para o novo sem pedir login de novo. */
    private void atualizarNomeNaSessao(UsuarioLogado eu, String nome, HttpServletRequest req, HttpServletResponse res) {
        var holder = SecurityContextHolder.getContextHolderStrategy();
        Authentication atual = holder.getContext().getAuthentication();
        if (atual == null) {
            return;
        }
        var novo = UsernamePasswordAuthenticationToken.authenticated(
                new UsuarioLogado(eu.id(), nome, eu.email(), eu.area()), null, atual.getAuthorities());
        SecurityContext contexto = holder.createEmptyContext();
        contexto.setAuthentication(novo);
        holder.setContext(contexto);
        if (req.getSession(false) != null) {
            contextos.saveContext(contexto, req, res);
        }
    }
}
