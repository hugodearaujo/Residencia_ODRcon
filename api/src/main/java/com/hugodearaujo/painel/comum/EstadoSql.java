package com.hugodearaujo.painel.comum;

/**
 * A situação de um diálogo, calculada no banco com as mesmas regras do bot
 * (MediacaoService.estado no whatsapp-webhook). Use com o requerimento aliasado como "r".
 * Ver docs/contrato-api.md.
 */
public final class EstadoSql {

    /** Expressão SQL que devolve o nome do enum Estado para o requerimento "r". */
    public static final String ESTADO = """
            (case
               when r.status = 'encerrado' and (r.documento_final is not null
                    or r.requerente_concordou_em is not null or r.resumo_conversa is not null)
                 then 'ENCERRADO_COM_ACORDO'
               when r.status = 'encerrado' then 'ENCERRADO_SEM_ACORDO'
               when not exists (select 1 from public.conversas c
                                 where c.requerimento_id = r.id and c.tipo = 'usuario'
                                   and c.user_id <> r.requerente_id)
                 then 'AGUARDANDO_REQUERIDO_ACEITAR'
               when r.resumo_conversa is not null then 'AGUARDANDO_REQUERIDO_PROPOSTA'
               else 'AGUARDANDO_REQUERENTE_AVALIAR'
             end)""";

    /** Primeira resposta do requerido (= quando aceitou o termo e respondeu), ou null. */
    public static final String PRIMEIRA_RESPOSTA = """
            (select min(c.created_at) from public.conversas c
              where c.requerimento_id = r.id and c.tipo = 'usuario' and c.user_id <> r.requerente_id)""";

    /** Só diálogos de mediação entram no painel. */
    public static final String SO_MEDIACAO = "r.tipo = 'mediacao'";

    private EstadoSql() {
    }
}
