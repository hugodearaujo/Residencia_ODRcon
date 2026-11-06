package com.hugodearaujo.painel.auth;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginPedido(
            @NotBlank(message = "Informe o e-mail.") @Size(max = 255, message = "E-mail longo demais.") String email,
            @NotBlank(message = "Informe a senha.") String senha,
            @NotBlank(message = "Informe a área.")
            @Pattern(regexp = "sindico|odrcon", message = "Área inválida.") String area) {
    }

    public record SenhaPedido(
            @NotBlank(message = "Informe a senha atual.") String senhaAtual,
            @NotBlank(message = "Informe a nova senha.")
            @Size(min = 8, max = 72, message = "A nova senha precisa ter de 8 a 72 caracteres.") String novaSenha) {
    }

    private final LoginService login;
    private final Contas contas;
    private final HttpSessionSecurityContextRepository contextos;
    private final CookieCsrfTokenRepository csrf;
    private final SecurityContextHolderStrategy holder = SecurityContextHolder.getContextHolderStrategy();

    public AuthController(LoginService login, Contas contas, HttpSessionSecurityContextRepository contextos,
                          CookieCsrfTokenRepository csrf) {
        this.login = login;
        this.contas = contas;
        this.contextos = contextos;
        this.csrf = csrf;
    }

    /** Garante o cookie XSRF-TOKEN antes do login. */
    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(CsrfToken token) {
        token.getToken();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/login")
    public Sessao login(@Valid @RequestBody LoginPedido pedido, HttpServletRequest req, HttpServletResponse res) {
        UsuarioLogado eu = login.autenticar(pedido.email(), pedido.senha(), pedido.area(), req.getRemoteAddr());

        // sessão nova a cada login (contra fixação de sessão), só com este usuário e esta área
        HttpSession antiga = req.getSession(false);
        if (antiga != null) {
            antiga.invalidate();
        }
        req.getSession(true);
        var papel = new SimpleGrantedAuthority(eu.sindico() ? "ROLE_SINDICO" : "ROLE_ODRCON");
        var autenticacao = UsernamePasswordAuthenticationToken.authenticated(eu, null, List.of(papel));
        SecurityContext contexto = holder.createEmptyContext();
        contexto.setAuthentication(autenticacao);
        holder.setContext(contexto);
        contextos.saveContext(contexto, req, res);

        // token CSRF novo para a sessão nova (as telas leem o cookie XSRF-TOKEN a cada envio)
        csrf.saveToken(csrf.generateToken(req), req, res);

        var anterior = contas.registrarVisita(eu.id(), eu.area());
        return login.sessao(eu, anterior);
    }

    @GetMapping("/sessao")
    public Sessao sessao(@AuthenticationPrincipal UsuarioLogado eu) {
        return login.sessao(eu);
    }

    @PostMapping("/senha")
    public ResponseEntity<Void> senha(@AuthenticationPrincipal UsuarioLogado eu, @Valid @RequestBody SenhaPedido pedido,
                                      HttpServletRequest req) {
        login.trocarSenha(eu, pedido.senhaAtual(), pedido.novaSenha(), req.getRemoteAddr());
        return ResponseEntity.noContent().build();
    }
}
