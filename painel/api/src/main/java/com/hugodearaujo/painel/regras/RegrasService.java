package com.hugodearaujo.painel.regras;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;

/** Versões de regimento e estatuto de um condomínio. */
@Service
public class RegrasService {

    static final Set<String> TIPOS = Set.of("regimento", "estatuto");

    private static final String CAMPOS = """
            select id, tipo::text, titulo, versao, ativo, data_vigencia, coalesce(conteudo, '') as conteudo, updated_at
              from public.documentos
            """;

    private final JdbcClient jdbc;
    private final Auditoria auditoria;

    public RegrasService(JdbcClient jdbc, Auditoria auditoria) {
        this.jdbc = jdbc;
        this.auditoria = auditoria;
    }

    public List<RegrasController.Documento> ativas(UUID cid) {
        return jdbc.sql(CAMPOS + " where condominio_id = :c and ativo order by tipo::text desc, versao desc")
                .param("c", cid).query((rs, n) -> documento(rs)).list();
    }

    public List<RegrasController.Documento> versoes(UUID cid, String tipo) {
        return jdbc.sql(CAMPOS + " where condominio_id = :c and tipo::text = :t order by versao desc, created_at desc")
                .param("c", cid).param("t", tipo).query((rs, n) -> documento(rs)).list();
    }

    @Transactional
    public RegrasController.Documento publicar(UUID cid, UUID autor, RegrasController.NovaVersao v) {
        String tipo = tipo(v.tipo());
        auditoria.como(autor);
        jdbc.sql("select pg_advisory_xact_lock(hashtextextended(:k, 0))")
                .param("k", "painel:regras:" + cid + ":" + tipo).query((rs, n) -> 1).list();
        int versao = jdbc.sql("""
                select coalesce(max(versao), 0) + 1 from public.documentos
                 where condominio_id = :c and tipo::text = :t
                """).param("c", cid).param("t", tipo).query(Integer.class).single();
        jdbc.sql("""
                update public.documentos set ativo = false, updated_at = now()
                 where condominio_id = :c and tipo::text = :t and ativo
                """).param("c", cid).param("t", tipo).update();
        UUID id = jdbc.sql("""
                insert into public.documentos (condominio_id, tipo, titulo, conteudo, versao, ativo, data_vigencia)
                values (:c, cast(:t as public.documento_tipo), :titulo, :conteudo, :v, true, :d)
                returning id
                """).param("c", cid).param("t", tipo).param("titulo", v.titulo().trim())
                .param("conteudo", v.conteudo().strip()).param("v", versao).param("d", v.dataVigencia())
                .query(UUID.class).single();
        return jdbc.sql(CAMPOS + " where id = :id").param("id", id).query((rs, n) -> documento(rs)).single();
    }

    static String tipo(String tipo) {
        String t = tipo == null ? "" : tipo.trim().toLowerCase();
        if (!TIPOS.contains(t)) {
            throw ApiException.invalido("tipo", "Escolha o tipo: regimento ou estatuto.");
        }
        return t;
    }

    private static RegrasController.Documento documento(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new RegrasController.Documento(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3), rs.getInt(4),
                rs.getBoolean(5), rs.getObject(6, LocalDate.class), rs.getString(7),
                rs.getObject(8, OffsetDateTime.class));
    }
}
