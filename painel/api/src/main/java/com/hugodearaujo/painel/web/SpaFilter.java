package com.hugodearaujo.painel.web;

import java.io.IOException;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Produção: as telas (build do React em classpath:/static) usam rotas do lado do navegador, então
 * todo GET fora de /api sem extensão de arquivo devolve o index.html. Em desenvolvimento, sem o
 * build, não faz nada (o Vite serve as telas).
 */
@Component
public class SpaFilter extends OncePerRequestFilter {

    private final boolean temTelas = new ClassPathResource("static/index.html").exists();

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        if (temTelas && ehRotaDasTelas(req)) {
            req.getRequestDispatcher("/index.html").forward(req, res);
            return;
        }
        chain.doFilter(req, res);
    }

    static boolean ehRotaDasTelas(HttpServletRequest req) {
        if (!"GET".equals(req.getMethod()) && !"HEAD".equals(req.getMethod())) {
            return false;
        }
        String caminho = req.getRequestURI().substring(req.getContextPath().length());
        if (caminho.equals("/api") || caminho.startsWith("/api/") || caminho.equals("/error")
                || caminho.startsWith("/error/") || caminho.equals("/index.html")) {
            return false;
        }
        String ultimo = caminho.substring(caminho.lastIndexOf('/') + 1);
        return !ultimo.contains(".");
    }
}
