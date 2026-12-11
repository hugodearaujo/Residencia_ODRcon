package com.hugodearaujo.painel.auth;

import java.io.IOException;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderNotFoundException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;

import com.hugodearaujo.painel.comum.ErroHandler;

import jakarta.servlet.http.HttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

/**
 * Sessão (JSESSIONID) + CSRF por cookie legível (XSRF-TOKEN / header X-XSRF-TOKEN). O login é
 * um endpoint JSON (AuthController), sem formLogin nem httpBasic. Erros de /api saem no formato
 * { erro } do contrato.
 */
@Configuration
public class SegurancaConfig {

    /**
     * Arquivos estáticos das telas (os de /assets têm hash no nome; o favicon): sem cookie de CSRF,
     * sem sessão e sem os cabeçalhos de "não guarde". Resposta com Set-Cookie não entra no cache do
     * Cloudflare, e com o XSRF-TOKEN em tudo o pacote vinha sempre do Mac pelo túnel.
     */
    @Bean
    @Order(Ordered.HIGHEST_PRECEDENCE)
    SecurityFilterChain arquivosEstaticos(HttpSecurity http) throws Exception {
        http
                .securityMatcher("/assets/**", "/favicon.svg")
                .authorizeHttpRequests(a -> a.anyRequest().permitAll())
                .csrf(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(h -> h.cacheControl(HeadersConfigurer.CacheControlConfig::disable));
        return http.build();
    }

    @Bean
    SecurityFilterChain seguranca(HttpSecurity http, CookieCsrfTokenRepository csrf,
                                  HttpSessionSecurityContextRepository contexto, JsonMapper json) throws Exception {
        http
                .csrf(c -> c.spa().csrfTokenRepository(csrf))
                .securityContext(c -> c.securityContextRepository(contexto))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .logout(l -> l.logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT))
                        .deleteCookies("JSESSIONID"))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/auth/login", "/api/auth/csrf", "/api/auth/esqueci-senha",
                                "/api/auth/redefinir-senha", "/api/auth/redefinir-senha/conferir", "/api/publico/**").permitAll()
                        .requestMatchers("/api/sindico/**").hasRole("SINDICO")
                        .requestMatchers("/api/odrcon/**").hasRole("ODRCON")
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> erro(res, json, HttpStatus.UNAUTHORIZED,
                                "Sua sessão terminou. Entre de novo."))
                        .accessDeniedHandler((req, res, ex) -> erro(res, json, HttpStatus.FORBIDDEN,
                                ex instanceof CsrfException
                                        ? "Sua sessão de segurança expirou. Recarregue a página e tente de novo."
                                        : "Você não tem acesso a isso.")));
        return http.build();
    }

    /** Cookie XSRF-TOKEN legível pelo JavaScript das telas (o padrão SPA do Spring Security). */
    @Bean
    CookieCsrfTokenRepository csrfTokenRepository() {
        CookieCsrfTokenRepository repo = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repo.setCookieCustomizer(c -> c.sameSite("Lax"));
        repo.setCookiePath("/");
        return repo;
    }

    @Bean
    HttpSessionSecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    /**
     * Não há login pelo Spring Security (nem formLogin nem httpBasic): quem autentica é o
     * AuthController. Este gerenciador recusa tudo e, por existir, desliga o
     * UserDetailsServiceAutoConfiguration, que senão geraria e imprimiria no log uma senha que não serve.
     */
    @Bean
    AuthenticationManager authenticationManager() {
        return autenticacao -> {
            throw new ProviderNotFoundException("O login do painel é só por POST /api/auth/login.");
        };
    }

    /** As senhas são as do portal (GoTrue grava bcrypt $2a$10$). */
    @Bean
    BCryptPasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    static void erro(HttpServletResponse res, JsonMapper json, HttpStatus status, String mensagem) throws IOException {
        if (res.isCommitted()) {
            return;
        }
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        res.getWriter().write(json.writeValueAsString(new ErroHandler.Erro(mensagem, null)));
    }
}
