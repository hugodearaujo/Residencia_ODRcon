-- Remove todos os dados de demonstração do painel (ids com prefixo dddddddd-), inclusive os logins de teste
-- e as linhas que os gatilhos de auditoria gravaram em audit_log. Não toca no condomínio de teste real.
--   docker exec -i supabase_db_odrcom-local psql -U postgres -d postgres -v ON_ERROR_STOP=1 < db/90_demo_remover.sql
-- GERADO por tools/gerar_demo.py.

begin;

-- Linhas filhas primeiro; os gatilhos de auditoria gravam em audit_log a cada DELETE,
-- por isso audit_log é limpo por último.
delete from painel.chamado_mensagens where id::text like 'dddddddd-%' or chamado_id::text like 'dddddddd-%';
delete from painel.chamados where id::text like 'dddddddd-%' or condominio_id::text like 'dddddddd-%';
delete from painel.visitas where user_id::text like 'dddddddd-%';
delete from public.security_events where id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%';
delete from public.conversas where id::text like 'dddddddd-%' or requerimento_id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%';
delete from public.requerimentos where id::text like 'dddddddd-%' or condominio_id::text like 'dddddddd-%';
delete from public.documentos where id::text like 'dddddddd-%' or condominio_id::text like 'dddddddd-%';
delete from public.condomino_residencias where id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%' or condominio_id::text like 'dddddddd-%';
delete from public.unidades where id::text like 'dddddddd-%' or condominio_id::text like 'dddddddd-%';
delete from public.condominio_sindicos where condominio_id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%';
delete from public.condomino_condominios where condominio_id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%';
delete from public.user_roles where id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%';
delete from public.profiles where id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%';
delete from auth.identities where id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%';
delete from auth.users where id::text like 'dddddddd-%';   -- sessões e tokens saem em cascata
delete from auth.audit_log_entries where payload->>'actor_id' like 'dddddddd-%';
delete from public.condominios where id::text like 'dddddddd-%';   -- martins_condominio_config sai em cascata
delete from public.audit_log
 where record_id::text like 'dddddddd-%' or condominio_id::text like 'dddddddd-%' or user_id::text like 'dddddddd-%'
    or (table_name = 'profiles' and (new_data->>'user_id' like 'dddddddd-%' or old_data->>'user_id' like 'dddddddd-%'));

commit;
