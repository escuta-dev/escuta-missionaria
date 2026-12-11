## Estado atual — homologação em 02/12/2026

Ambiente Supabase `tadxnadthekahoftsdei`, região São Paulo (`sa-east-1`). Este ambiente contém contas e registros de teste; não deve ser descrito como banco vazio.

### Inventário observado

- 1 administrador ativo e 1 missionário ativo.
- 4 períodos trimestrais provisionados (Q4/2026 a Q3/2027).
- 2 relatórios existentes.
- O PDF real usado no teste de anexos foi removido pelo painel. Após a remoção, havia 0 linhas em `missionary_update_attachments` e 0 objetos no bucket privado.
- Não foi feita limpeza de contas nem de outros dados.

### Banco e migrations

- 23 versões de migration registradas no Supabase e representadas por arquivos timestamped em `supabase/migrations/`.
- Última versão registrada: `20261128222433` (`protect_missionary_report_review_fields`), após `20261128221819` (`enforce_current_quarter_reports`).
- RLS habilitado nas tabelas públicas auditadas.
- Funções privilegiadas mantidas no schema `private`.
- Bucket `missionary-report-attachments` privado, limite de 10 MB e allowlist JPEG/PNG/WEBP/PDF.
- Limite de cinco anexos por relatório aplicado no backend com proteção contra concorrência.
- Exclusão de metadados é bloqueada enquanto o objeto físico existir; exclusão do relatório/missionário é restrita enquanto houver metadados vinculados.
- Retenção dos anexos: 24 meses após aprovação; vencimento não executa descarte automático.
- Advisor de segurança: único alerta restante é `Leaked Password Protection Disabled`, limitação do plano atual. Não considerar proteção HaveIBeenPwned habilitada.

### Funcionalidades testadas

- Login e recuperação de senha no Preview.
- Redirecionamento por perfil.
- Edição do perfil do missionário.
- Provisionamento de períodos trimestrais.
- Rascunho, envio, análise, pedido de complementação, reenvio e aprovação de relatório.
- Visualização de relatórios pela administração e pelo missionário responsável.
- Upload e visualização de PDF real pelos dois perfis.
- Remoção do PDF pelo painel: Storage e metadados removidos, sem órfãos.
- Bloqueio de remoção direta dos metadados e de exclusão do relatório enquanto o objeto físico existe.
- Bloqueio de criação e edição de relatório futuro; criação em período vigente permitida em teste transacional com rollback. Inserção de metadados administrativos e alteração de retenção pelo missionário também bloqueadas.
- Envio atrasado continua permitido conforme regra aprovada.

### Pendências conhecidas

- Isolamento entre dois missionários distintos: teste manual já realizado anteriormente e confirmado pelo responsável como funcionando corretamente. Não repetir sem mudança relevante nas políticas; registrar nova evidência detalhada caso haja alteração de RLS.
- Aviso de Privacidade permanece preliminar.
- Retenção e descarte de relatórios textuais e dados cadastrais ainda precisam de política aprovada.
- SMTP próprio, backup/restauração e resposta a incidentes precisam de validação.
- `package-lock.json` v3 está versionado; CI executou com sucesso instalação limpa (`npm ci`), ESLint, TypeScript (`npx tsc --noEmit`) e build no workflow da PR. Node.js está alinhado em 22.x entre CI e Vercel.
- Domínio `escutamissionaria.com.br` e `www.escutamissionaria.com.br` já foram adicionados ao projeto Vercel; DNS no Registro.br ainda está em transição e os registros A/CNAME não foram publicados/verificados. URLs de Auth, SMTP e variáveis Production ainda não foram configuradas; produção continua bloqueada.
- A proteção de senha vazada via HaveIBeenPwned permanece desativada no plano atual.

## Preparação do ambiente de teste

Usar ambiente de homologação separado da produção. Para testes de isolamento, utilizar dois missionários de teste distintos, um administrador e um visitante anônimo. Não reutilizar dados pessoais reais sem necessidade e autorização.

## Matriz de autorização

| Caso | Identidade | Operação | Resultado esperado |
|---|---|---|---|
| RLS-01 | Visitante anônimo | Ler perfil público publicado com consentimento | Permitido |
| RLS-02 | Visitante anônimo | Ler perfil em rascunho ou sem consentimento vigente | Bloqueado |
| RLS-03 | Visitante anônimo | Ler perfis privados, relatórios, pedidos ou consentimentos | Bloqueado |
| RLS-04 | Missionário A | Ler seus dados e relatórios | Permitido |
| RLS-05 | Missionário A | Ler dados privados do missionário B | Bloqueado |
| RLS-06 | Missionário A | Consultar organização a que está vinculado | Permitido |
| RLS-07 | Missionário A | Consultar organização sem vínculo | Bloqueado |
| RLS-08 | Missionário A | Alterar seu próprio papel para admin ou ativar a conta | Bloqueado |
| RLS-09 | Missionário A | Criar relatório em rascunho para seu próprio período vigente | Permitido |
| RLS-10 | Missionário A | Associar relatório a período do missionário B | Bloqueado |
| RLS-11 | Missionário A | Enviar relatório de período vigente ou atrasado | Permitido |
| RLS-12 | Missionário A | Criar/editar relatório antes do início do trimestre | Bloqueado |
| RLS-13 | Missionário A | Alterar relatório depois do envio | Bloqueado |
| RLS-14 | Missionário A | Alterar somente justificativa do período | Permitido conforme política |
| RLS-15 | Missionário A | Alterar datas ou status do período | Bloqueado |
| RLS-16 | Missionário A | Inserir consentimento de revogação | Permitido; evento anterior permanece |
| RLS-17 | Missionário A | Alterar ou apagar evento de consentimento | Bloqueado |
| RLS-18 | Administrador | Revisar e aprovar relatório | Permitido |
| RLS-19 | Administrador | Publicar perfil sem consentimento vigente | Bloqueado |
| RLS-20 | Administrador | Publicar perfil com consentimento e aprovação | Permitido |
| RLS-21 | Administrador | Consultar trilha de auditoria | Permitido |
| RLS-22 | Missionário | Consultar trilha de auditoria | Bloqueado |

## Critérios para liberar produção

- Histórico de migrations alinhado e diff revisado para o projeto Supabase correto.
- Todos os casos RLS-01 a RLS-22 aprovados, incluindo teste real A/B.
- Nenhum acesso cruzado entre missionários.
- Nenhum segredo privilegiado no frontend ou repositório.
- Fluxos de cadastro, convite, login e recuperação testados ponta a ponta.
- Storage privado testado com URLs assinadas, expiração e remoção.
- Backup, restauração, retenção e resposta a incidente definidos.
- Aviso de privacidade, consentimentos e bases legais revisados.
- Variáveis, Auth, SMTP, Turnstile, domínio e deploy de produção configurados.
- Aprovação explícita do responsável antes da primeira carga de dados reais.

## Fluxos funcionais

1. Cadastro: solicitação pública validada por Turnstile e rate limit; não cria acesso automaticamente.
2. Convite: somente após aprovação administrativa.
3. Relatório trimestral: rascunho, envio, revisão, complementação ou aprovação.
4. Consentimento: eventos registrados; publicação exige consentimento vigente e aprovação.
5. Anexos: armazenamento privado; envio de relatório não autoriza divulgação pública.
6. Auditoria: operações relevantes registradas sem copiar conteúdo privado desnecessário.

## Observação

A aplicação, banco, Edge Functions, CAPTCHA, e-mail, Storage, backups e telas são componentes distintos. A aprovação de um teste não substitui a validação dos demais.

## Revalidação do site institucional — 02/12/2026

### Verificações automatizadas do Preview

- Commit validado: `214cce455e150e7e08edbf5d52115b65e0adb49c` (`Fix homepage participation destinations`).
- Deploy Preview Vercel: `READY`; resposta HTTP 200 para a página inicial.
- Página inicial renderizada contém os destinos distintos:
  - `Sou missionário` → `#solicitar-acesso`.
  - `Sou igreja ou apoiador` → `#colaborar`.
  - `Quero conhecer melhor` → `#projeto`.
- A seção `#colaborar` existe e explica as formas atuais de apoio sem prometer um canal oficial de contato ainda não definido.
- Rotas verificadas com HTTP 200: `/privacidade`, `/login` e `/definir-acesso`.
- O fluxo de recuperação no código do login usa `/definir-acesso?mode=recovery`; `/recuperar-senha` não é uma rota implementada e não é o destino do fluxo.
- Status de integração Vercel para o commit: success.

### Pendências de validação manual

- Conferir visualmente desktop e mobile, incluindo carregamento e adequação das imagens externas.
- Clicar nos três links de participação e validar rolagem/âncoras no navegador.
- Testar formulário com dados sintéticos apenas; não enviar dados missionários reais nesta fase.
- Testar login, recuperação e definição de senha no navegador com contas de teste autorizadas.
- O Aviso de Privacidade segue explicitamente preliminar. Cadastro público e produção continuam bloqueados até revisão legal/privacidade e definição do responsável e canal oficial.



## Revalidação de autorização — apoios e trilha de auditoria (08/12/2026)

Ambiente: homologação Supabase `tadxnadthekahoftsdei`. Migration aplicada: `20261208190301_restrict_missionary_support_audit_writes`.

### Regras reforçadas

- Administradores só podem inserir apoios intermediados com status inicial `pledged` e `recorded_by = auth.uid()`.
- Eventos de revisão só podem ser inseridos por administradores e vinculados a apoios `declared_direct`.
- Eventos de mudança de status não aceitam mais INSERT direto por usuários autenticados; são gravados pelo gatilho confiável.
- A função do gatilho usa `SECURITY DEFINER`, proprietária `postgres` e `search_path` vazio, com objetos qualificados por schema.

### Testes transacionais executados

| Caso | Identidade | Operação | Resultado |
|---|---|---|---|
| SUP-01 | Administrador | Inserir apoio direto como `declared_direct/reported` | Bloqueado por RLS |
| SUP-02 | Administrador | Inserir evento de revisão para referência inexistente/não direta | Bloqueado por RLS |
| SUP-03 | Administrador | Inserir evento de status diretamente | Bloqueado por RLS |
| SUP-04 | Administrador | Inserir apoio intermediado como `intermediated/pledged` | Permitido |
| SUP-05 | Administrador | Inserir revisão para declaração direta | Permitido |
| SUP-06 | Administrador | Confirmar apoio intermediado `pledged → confirmed` | Permitido; gatilho gravou evento com o administrador como autor |

Os testes positivos foram executados dentro de transações revertidas (`ROLLBACK`); nenhum registro sintético permaneceu no banco. Os três testes negativos retornaram violação de política RLS (`42501`).

### Validação ponta a ponta no Preview — concluída em 08/12/2026

- Interface: criação de apoio intermediado — aprovada pelo responsável pelo teste.
- Interface: confirmação do apoio e consulta ao histórico — aprovadas.
- Interface: revisão de declaração direta — aprovada.
- Testes SQL de autorização SUP-01 a SUP-06: aprovados conforme resultados acima.
- CI do commit `37896e11eb5ec4d286cf6fa5bc27289f6909ec92`: workflow `Validate Preview changes` concluído com sucesso; job `quality`, instalação, lint e build aprovados.
- Escopo: somente homologação/Preview. Não houve publicação em produção nem merge da PR.


## Auditoria adicional de RLS e privilégios — 08/12/2026

Ambiente: homologação Supabase `tadxnadthekahoftsdei`. Auditoria somente leitura e testes em transações revertidas; sem alteração de schema ou dados persistentes.

### Visitante anônimo

- RLS habilitado em todas as tabelas de aplicação encontradas no schema `public`.
- O papel `anon` possui privilégio de leitura somente em `public.public_profiles`.
- A única política de leitura pública é `public_profiles_public_read`, condicionada a `private.can_view_public_profile(missionary_id)`.
- Essa função exige perfil com status publicado, conta ativa e consentimento vigente para perfil público.
- `registration_attempts` possui política explícita de negação para anon e authenticated.
- Não há concessão de leitura anônima para `profiles`, `missionaries`, relatórios, consentimentos, solicitações privadas ou auditoria.
- Consulta anônima em homologação retornou zero perfis visíveis; não havia perfil publicado elegível no momento do teste. A regra de autorização foi inspecionada, mas o caminho positivo de perfil público deve ser validado quando houver um registro sintético publicado com consentimento.

### Autoproteção de privilégios

- Tentativa autenticada de alterar o próprio `profiles.role` para `admin` foi executada em transação com rollback.
- Após a tentativa, o perfil de teste permaneceu com papel `missionary` e status `active`.
- O gatilho `private.protect_profile_privileges()` bloqueia alteração de papel e status por não administradores.
- O teste não alterou dados persistentes.

### Imutabilidade da auditoria

- `audit_logs`: papel authenticated não possui INSERT, UPDATE ou DELETE; leitura é restrita por RLS a administradores.
- `missionary_support_review_events`: UPDATE e DELETE não concedidos; INSERT controlado por RLS para revisão administrativa de declarações diretas.
- `missionary_support_status_events`: UPDATE e DELETE não concedidos; INSERT direto bloqueado pela ausência de política RLS de INSERT, conforme teste SUP-03.
- **Hardening pendente:** a ACL da tabela `missionary_support_status_events` ainda concede INSERT ao papel `authenticated`. A RLS bloqueia a operação atualmente, mas recomenda-se revogar o privilégio SQL de INSERT de `authenticated` como defesa em profundidade. A gravação do evento pelo gatilho SECURITY DEFINER permanece necessária e não deve ser removida.

### Funções privilegiadas e views

- Funções SECURITY DEFINER inspecionadas estão no schema `private`, com `search_path` vazio e referências qualificadas por schema; exceção funcional: `public.log_missionary_support_status_change()`, usada somente como gatilho e sem EXECUTE concedido a anon/authenticated.
- `private.can_view_public_profile` é executável por anon para avaliação da política pública; sua lógica verifica publicação, conta ativa e consentimento vigente.
- Não foram encontradas views no schema `public` nesta inspeção.

### Advisor de segurança

- Único alerta retornado pelo advisor: `Leaked Password Protection Disabled` (HaveIBeenPwned), limitação já conhecida do plano atual.
- Não foram identificados outros alertas de segurança pelo advisor nesta rodada.

### Resultado e pendências

- RLS/isolamento: inspeção estrutural aprovada; isolamento entre missionários já havia sido testado manualmente pelo responsável e foi mantido como validado.
- Acesso anônimo a dados privados: grants e políticas inspecionados; sem concessão anônima às tabelas privadas listadas.
- Autopromoção para admin: tentativa bloqueada pelo gatilho.
- Imutabilidade da auditoria: logs sem privilégios de escrita para authenticated; eventos de suporte protegidos por políticas.
- Hardening pendente: revogar INSERT de authenticated em `missionary_support_status_events` por migration e revalidar o gatilho.
- Caminho positivo de perfil público: aprovado em transação com perfil sintético publicado e consentimento vigente; papel `anon` visualizou exatamente o registro sintético (`1` linha).
- Revogação de consentimento: aprovada em transação separada; após inserir o evento sintético de revogação, o papel `anon` deixou de visualizar o perfil publicado (`0` linhas).
- Os registros e eventos sintéticos dos dois testes foram revertidos com `ROLLBACK`; nenhum dado de teste permaneceu no banco.
- Nenhuma alteração foi aplicada ao banco nesta auditoria.


## Hardening de INSERT em eventos de status — 09/12/2026

- Migration aplicada em homologação: `20261209134817_revoke_authenticated_support_status_event_insert`.
- SQL: `REVOKE INSERT ON public.missionary_support_status_events FROM authenticated`.
- Verificação pós-migration: `has_table_privilege('authenticated', ..., 'INSERT') = false`; SELECT permanece concedido para a consulta do histórico.
- A função `public.log_missionary_support_status_change()` continua `SECURITY DEFINER`, propriedade de `postgres`, ACL EXECUTE somente para owner, com `search_path = ''` e objetos qualificados. A função continua responsável por inserir o evento após a transição válida de pledged para confirmed.
- A migration foi aplicada em homologação somente. Nenhuma produção, merge de PR ou custo foi acionado.
- O teste negativo de INSERT direto havia sido validado anteriormente por RLS (SUP-03); agora a camada de privilégio SQL também nega a operação.
- Revalidação funcional do gatilho após o REVOKE: aprovada em bloco transacional de teste; administrador sintético inseriu apoio intermediado pledged e mudou para confirmed; o gatilho SECURITY DEFINER inseriu exatamente um evento. A subtransação foi revertida, sem persistência de dados sintéticos.
