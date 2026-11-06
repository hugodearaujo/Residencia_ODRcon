package com.hugodearaujo.painel;

import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.hugodearaujo.painel.auth.UsuarioLogado;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;

/**
 * Dados de teste na réplica, todos com id começando por "eeeeeeee-" (os de demonstração usam
 * "dddddddd-" e o condomínio real de teste não é tocado). criar() apaga sobras e recria; limpar()
 * apaga tudo, inclusive o que os testes criaram pela API nos condomínios de teste.
 */
public final class Fixtures {

    public static final String SENHA = "Teste@12345";

    public static final UUID T1 = id("000000000001");
    public static final UUID T2 = id("000000000002");

    public static final UUID S1 = id("0000000000a1");
    public static final UUID S2 = id("0000000000a2");
    public static final UUID EQUIPE = id("0000000000a3");
    public static final UUID SEM_CONDOMINIO = id("0000000000a4");
    public static final String EMAIL_S1 = "teste.sindico1@painel.test";
    public static final String EMAIL_S2 = "teste.sindico2@painel.test";
    public static final String EMAIL_EQUIPE = "teste.equipe@painel.test";
    public static final String EMAIL_SEM_CONDOMINIO = "teste.semcondominio@painel.test";

    public static final UUID M1 = id("0000000000b1");
    public static final UUID M2 = id("0000000000b2");

    /** VIZINHO 101→102, acordo com termo (o síndico não é parte). */
    public static final UUID C1 = id("0000000000c1");
    /** VIZINHO 101→102, sem acordo depois da resposta; foi levado ao síndico (C3). */
    public static final UUID C2 = id("0000000000c2");
    /** Com o síndico, LEVADO (1 dia depois de C2), sem resposta: vez do síndico. */
    public static final UUID C3 = id("0000000000c3");
    /** Com o síndico, DIRECIONADO, o síndico respondeu: vez do morador. */
    public static final UUID C4 = id("0000000000c4");
    /** VIZINHO 102→101, aberto sem resposta: aceite PENDENTE. */
    public static final UUID C5 = id("0000000000c5");
    /** VIZINHO 102→101, encerrado pela SophIA (caso crítico). */
    public static final UUID C6 = id("0000000000c6");
    /** VIZINHO 101→102, acordo por proposta da SophIA. */
    public static final UUID C7 = id("0000000000c7");
    /** No outro condomínio. */
    public static final UUID C8 = id("0000000000c8");

    private Fixtures() {
    }

    public static UUID id(String fim) {
        return UUID.fromString("eeeeeeee-0000-4000-8000-" + fim);
    }

    public static RequestPostProcessor sindico(UUID id) {
        return authentication(UsernamePasswordAuthenticationToken.authenticated(
                new UsuarioLogado(id, "Síndico de teste", "teste@painel.test", "sindico"), null,
                List.of(new SimpleGrantedAuthority("ROLE_SINDICO"))));
    }

    public static RequestPostProcessor equipe() {
        return authentication(UsernamePasswordAuthenticationToken.authenticated(
                new UsuarioLogado(EQUIPE, "Equipe de teste", EMAIL_EQUIPE, "odrcon"), null,
                List.of(new SimpleGrantedAuthority("ROLE_ODRCON"))));
    }

    public static void criar(JdbcTemplate jdbc) {
        limpar(jdbc);
        jdbc.execute("""
                insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                       confirmation_token, recovery_token, email_change_token_new, email_change,
                       raw_app_meta_data, raw_user_meta_data, created_at, updated_at) values
                  ('00000000-0000-0000-0000-000000000000', 'eeeeeeee-0000-4000-8000-0000000000a1', 'authenticated',
                   'authenticated', 'teste.sindico1@painel.test', extensions.crypt('Teste@12345', extensions.gen_salt('bf', 4)),
                   now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Síndica Teste Um"}', now(), now()),
                  ('00000000-0000-0000-0000-000000000000', 'eeeeeeee-0000-4000-8000-0000000000a2', 'authenticated',
                   'authenticated', 'teste.sindico2@painel.test', extensions.crypt('Teste@12345', extensions.gen_salt('bf', 4)),
                   now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Síndico Teste Dois"}', now(), now()),
                  ('00000000-0000-0000-0000-000000000000', 'eeeeeeee-0000-4000-8000-0000000000a3', 'authenticated',
                   'authenticated', 'teste.equipe@painel.test', extensions.crypt('Teste@12345', extensions.gen_salt('bf', 4)),
                   now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Equipe Teste"}', now(), now()),
                  ('00000000-0000-0000-0000-000000000000', 'eeeeeeee-0000-4000-8000-0000000000a4', 'authenticated',
                   'authenticated', 'teste.semcondominio@painel.test', extensions.crypt('Teste@12345', extensions.gen_salt('bf', 4)),
                   now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{"full_name":"Sem Condomínio"}', now(), now());

                -- o gatilho on_auth_user_created do portal já criou perfil e papel condomino dos usuários com login
                insert into public.profiles (user_id, full_name, phone) values
                  ('eeeeeeee-0000-4000-8000-0000000000a1', 'Síndica Teste Um', '(79) 90000-0001'),
                  ('eeeeeeee-0000-4000-8000-0000000000a2', 'Síndico Teste Dois', null),
                  ('eeeeeeee-0000-4000-8000-0000000000a3', 'Equipe Teste', null),
                  ('eeeeeeee-0000-4000-8000-0000000000a4', 'Sem Condomínio', null),
                  ('eeeeeeee-0000-4000-8000-0000000000b1', 'Morador Um', '(79) 90000-0011'),
                  ('eeeeeeee-0000-4000-8000-0000000000b2', 'Moradora Dois', null)
                on conflict (user_id) do update set full_name = excluded.full_name, phone = excluded.phone;

                insert into public.user_roles (user_id, role) values
                  ('eeeeeeee-0000-4000-8000-0000000000a1', 'sindico'),
                  ('eeeeeeee-0000-4000-8000-0000000000a2', 'sindico'),
                  ('eeeeeeee-0000-4000-8000-0000000000a3', 'gerente_plataforma'),
                  ('eeeeeeee-0000-4000-8000-0000000000a4', 'sindico'),
                  ('eeeeeeee-0000-4000-8000-0000000000b1', 'condomino'),
                  ('eeeeeeee-0000-4000-8000-0000000000b2', 'condomino')
                on conflict (user_id, role) do nothing;

                insert into public.condominios (id, nome, endereco, responsavel, telefone, cidade, estado, sindico_id) values
                  ('eeeeeeee-0000-4000-8000-000000000001', 'TESTE-PAINEL Condomínio Um', 'Rua de Teste, 1', 'Síndica Teste Um',
                   '(79) 3000-0001', 'Aracaju', 'SE', 'eeeeeeee-0000-4000-8000-0000000000a1'),
                  ('eeeeeeee-0000-4000-8000-000000000002', 'TESTE-PAINEL Condomínio Dois', 'Rua de Teste, 2', 'Síndico Teste Dois',
                   '(79) 3000-0002', 'Aracaju', 'SE', 'eeeeeeee-0000-4000-8000-0000000000a2');

                insert into public.unidades (condominio_id, nome_numero, tipo, ativo) values
                  ('eeeeeeee-0000-4000-8000-000000000001', '101', 'Apartamento', true),
                  ('eeeeeeee-0000-4000-8000-000000000001', '102', 'Apartamento', true),
                  ('eeeeeeee-0000-4000-8000-000000000001', '201', 'Apartamento', true),
                  ('eeeeeeee-0000-4000-8000-000000000001', '202', 'Apartamento', true),
                  ('eeeeeeee-0000-4000-8000-000000000001', '302', 'Apartamento', false),
                  ('eeeeeeee-0000-4000-8000-000000000001', 'Casa 1', 'Casa', true),
                  ('eeeeeeee-0000-4000-8000-000000000001', 'Portaria', 'Outro', true),
                  ('eeeeeeee-0000-4000-8000-000000000002', '101', 'Apartamento', true);

                insert into public.condomino_residencias (user_id, condominio_id, unidade) values
                  ('eeeeeeee-0000-4000-8000-0000000000b1', 'eeeeeeee-0000-4000-8000-000000000001', '101'),
                  ('eeeeeeee-0000-4000-8000-0000000000b2', 'eeeeeeee-0000-4000-8000-000000000001', '102');

                insert into public.requerimentos (id, tipo, titulo, descricao, requerente_id, requerido_id, unidade_requerida,
                       condominio_id, status, created_at, encerrado_at, requerente_concordou_em, requerido_concordou_em,
                       resumo_conversa, documento_final) values
                  ('eeeeeeee-0000-4000-8000-0000000000c1', 'mediacao', 'Diálogo iniciado pela SophIA', 'SEGREDO-DESCRICAO-C1',
                   'eeeeeeee-0000-4000-8000-0000000000b1', 'eeeeeeee-0000-4000-8000-0000000000b2', '102',
                   'eeeeeeee-0000-4000-8000-000000000001', 'encerrado', now() - interval '10 days', now() - interval '9 days',
                   now() - interval '9 days', null, null, 'TERMO-DE-ACORDO-C1'),
                  ('eeeeeeee-0000-4000-8000-0000000000c2', 'mediacao', 'Diálogo iniciado pela SophIA', 'SEGREDO-DESCRICAO-C2',
                   'eeeeeeee-0000-4000-8000-0000000000b1', 'eeeeeeee-0000-4000-8000-0000000000b2', '102',
                   'eeeeeeee-0000-4000-8000-000000000001', 'encerrado', now() - interval '6 days', now() - interval '5 days',
                   null, null, null, null),
                  ('eeeeeeee-0000-4000-8000-0000000000c3', 'mediacao', 'Diálogo com Síndico iniciado pela SophIA',
                   'DESCRICAO-PARA-O-SINDICO-C3', 'eeeeeeee-0000-4000-8000-0000000000b1',
                   'eeeeeeee-0000-4000-8000-0000000000a1', null, 'eeeeeeee-0000-4000-8000-000000000001', 'aberto',
                   now() - interval '4 days', null, null, null, null, null),
                  ('eeeeeeee-0000-4000-8000-0000000000c4', 'mediacao', 'Diálogo com Síndico iniciado pela SophIA',
                   'DESCRICAO-DIRETA-C4', 'eeeeeeee-0000-4000-8000-0000000000b2', 'eeeeeeee-0000-4000-8000-0000000000a1',
                   null, 'eeeeeeee-0000-4000-8000-000000000001', 'aberto', now() - interval '8 days', null, null, null, null, null),
                  ('eeeeeeee-0000-4000-8000-0000000000c5', 'mediacao', 'Diálogo iniciado pela SophIA', 'SEGREDO-DESCRICAO-C5',
                   'eeeeeeee-0000-4000-8000-0000000000b2', 'eeeeeeee-0000-4000-8000-0000000000b1', '101',
                   'eeeeeeee-0000-4000-8000-000000000001', 'aberto', now() - interval '1 day', null, null, null, null, null),
                  ('eeeeeeee-0000-4000-8000-0000000000c6', 'mediacao', 'Diálogo iniciado pela SophIA', 'SEGREDO-DESCRICAO-C6',
                   'eeeeeeee-0000-4000-8000-0000000000b2', 'eeeeeeee-0000-4000-8000-0000000000b1', '101',
                   'eeeeeeee-0000-4000-8000-000000000001', 'encerrado', now() - interval '3 days', now() - interval '2 days',
                   null, null, null, null),
                  ('eeeeeeee-0000-4000-8000-0000000000c7', 'mediacao', 'Diálogo iniciado pela SophIA', 'SEGREDO-DESCRICAO-C7',
                   'eeeeeeee-0000-4000-8000-0000000000b1', 'eeeeeeee-0000-4000-8000-0000000000b2', '102',
                   'eeeeeeee-0000-4000-8000-000000000001', 'encerrado', now() - interval '20 days', now() - interval '19 days',
                   null, now() - interval '19 days', 'PROPOSTA-SECRETA-C7', 'TERMO-C7'),
                  ('eeeeeeee-0000-4000-8000-0000000000c8', 'mediacao', 'Diálogo iniciado pela SophIA', 'SEGREDO-DESCRICAO-C8',
                   'eeeeeeee-0000-4000-8000-0000000000b1', null, '101',
                   'eeeeeeee-0000-4000-8000-000000000002', 'aberto', now() - interval '1 day', null, null, null, null, null);

                insert into public.conversas (requerimento_id, user_id, mensagem, tipo, ia_ativa, created_at) values
                  ('eeeeeeee-0000-4000-8000-0000000000c1', 'eeeeeeee-0000-4000-8000-0000000000b2', 'SEGREDO-MENSAGEM-C1',
                   'usuario', false, now() - interval '9 days 2 hours'),
                  ('eeeeeeee-0000-4000-8000-0000000000c2', 'eeeeeeee-0000-4000-8000-0000000000b2', 'SEGREDO-MENSAGEM-C2',
                   'usuario', false, now() - interval '5 days 2 hours'),
                  ('eeeeeeee-0000-4000-8000-0000000000c4', 'eeeeeeee-0000-4000-8000-0000000000a1', 'RESPOSTA-DO-SINDICO-C4',
                   'usuario', false, now() - interval '7 days'),
                  ('eeeeeeee-0000-4000-8000-0000000000c7', 'eeeeeeee-0000-4000-8000-0000000000b2', 'SEGREDO-MENSAGEM-C7',
                   'usuario', false, now() - interval '19 days 5 hours');

                insert into public.security_events (event_type, event_description, user_id) values
                  ('SOPHIA_CASO_CRITICO', 'Resposta de Apto 101 no caso eeeeeeee-0000-4000-8000-0000000000c6 bloqueada [violencia]: SEGREDO-MOTIVO',
                   'eeeeeeee-0000-4000-8000-0000000000b1');
                """);
    }

    public static void limpar(JdbcTemplate jdbc) {
        // o que existe agora (inclusive o que os testes criaram pela API, com ids aleatórios)
        List<String> condominios = jdbc.queryForList("""
                select id::text from public.condominios where id::text like 'eeeeeeee-%' or nome like 'TESTE-PAINEL%'
                """, String.class);
        List<String> moradoresDaApi = condominios.isEmpty() ? List.of() : jdbc.queryForList("""
                select distinct user_id::text from public.condomino_residencias
                 where condominio_id::text = any (?::text[]) and user_id::text not like 'eeeeeeee-%'
                """, String.class, (Object) condominios.toArray(String[]::new));
        List<String> perfis = jdbc.queryForList("""
                select id::text from public.profiles where user_id::text like 'eeeeeeee-%' or user_id::text = any (?::text[])
                """, String.class, (Object) moradoresDaApi.toArray(String[]::new));

        jdbc.update("delete from public.security_events where event_description like '%eeeeeeee-%' or user_id::text like 'eeeeeeee-%'");
        jdbc.update("delete from public.requerimentos where condominio_id::text = any (?::text[])",
                (Object) condominios.toArray(String[]::new));
        jdbc.update("delete from public.condominios where id::text = any (?::text[])", (Object) condominios.toArray(String[]::new));
        jdbc.update("delete from public.user_roles where user_id::text like 'eeeeeeee-%' or user_id::text = any (?::text[])",
                (Object) moradoresDaApi.toArray(String[]::new));
        jdbc.update("delete from public.profiles where user_id::text like 'eeeeeeee-%' or user_id::text = any (?::text[])",
                (Object) moradoresDaApi.toArray(String[]::new));
        jdbc.update("delete from auth.users where id::text like 'eeeeeeee-%'");
        jdbc.update("delete from painel.visitas where user_id::text like 'eeeeeeee-%'");
        // por último: os gatilhos de auditoria da ODRCon registram até as exclusões acima
        jdbc.update("""
                delete from public.audit_log
                 where record_id::text like 'eeeeeeee-%' or condominio_id::text like 'eeeeeeee-%' or user_id::text like 'eeeeeeee-%'
                    or record_id::text = any (?::text[]) or condominio_id::text = any (?::text[])
                    or record_id::text = any (?::text[]) or user_id::text = any (?::text[])
                """, (Object) condominios.toArray(String[]::new), (Object) condominios.toArray(String[]::new),
                (Object) perfis.toArray(String[]::new), (Object) moradoresDaApi.toArray(String[]::new));
    }
}
