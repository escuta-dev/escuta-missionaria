# Checklist de desenvolvimento e publicação — Escuta Missionária

> Documento mestre de acompanhamento. Atualizar os itens somente após validação observável.
> Regra de release: nenhuma alteração é integrada à `main` ou publicada em produção sem autorização explícita do responsável.

## Marco 0 — Base de desenvolvimento e Preview

- [x] Permanecer na branch `feat/admin-missionary-hub`.
- [x] PR #2 permanece aberto como Draft; sem merge.
- [x] CI do commit `81213047dd8a251e9bae9d4f431933ee8d577364` passou.
- [x] CI do commit mais recente `169ff42b26ccc94c32c2b4d65aef37e1f943256e` passou em 2026-12-07 (GitHub Actions run `47903525673`).
- [x] Preview Vercel do commit mais recente `169ff42b26ccc94c32c2b4d65aef37e1f943256e` está READY.
- [x] Rotas `/`, `/login`, `/missionario` e `/admin` responderam HTTP 200 no Preview.
- [x] Fluxo real de convite, e-mail, definição de senha e acesso ao painel foi confirmado pelo responsável.
- [x] Teste visual autenticado dos menus e navegação pelo responsável (confirmação do responsável em 2026-12-07).
- [x] CI do commit funcional `56808434e6a04ce1034bf26aa6bedaca75490897` passou no GitHub Actions (run `47909050271`, evento pull_request).
- [x] Preview Vercel do commit funcional `56808434e6a04ce1034bf26aa6bedaca75490897` está READY (deployment `dpl_5EangokGKJ5f6t7PVzrUNs7yvFvP`).
- [x] CI do checklist `e5aa36fbe18a3fb8662ac62de6696dc66ee33994` passou no evento push (run `47909207728`).
- [x] CI do commit funcional `56808434e6a04ce1034bf26aa6bedaca75490897` passou no evento pull_request (run `47909050271`).

## Marco 1 — Navegação e experiência

- [x] Administrador: logo/nome retorna a `/admin` (confirmado pelo responsável).
- [x] Administrador: link “Menu principal” retorna a `/admin` (confirmado pelo responsável).
- [x] Missionário: logo/nome retorna a `/missionario` (confirmado pelo responsável).
- [x] Missionário: link “Menu principal” retorna a `/missionario` (confirmado pelo responsável).
- [ ] Conferir navegação entre acompanhamento, apoios e relatórios.
- [ ] Conferir layout em desktop e celular.
- [ ] Confirmar ausência de páginas em branco ou erros visíveis.

## Marco 2 — Gestão administrativa de contas

- [x] Revisar modelo de dados e vínculos antes de implementar: status existente, RLS, Auth e dependências referenciadas.
- [x] Criar área de gestão de missionários em `/admin/missionarios` (rota HTTP 200 no Preview; Edge Function de gestão implantada no Supabase de homologação).
- [x] Implementar listagem de contas e estado de acesso via Edge Function (implantada versão 2; teste autenticado pendente).
- [x] Implementar suspensão/inativação reversível na Edge Function (implantada versão 2; teste com conta sintética pendente).
- [x] Revisar a ordem da suspensão: agora o perfil é marcado como suspenso (bloqueio RLS) antes do ban no Auth; se o ban falhar, tenta restaurar o perfil ativo. Alteração no commit `56808434e6a04ce1034bf26aa6bedaca75490897`; aguarda CI e teste isolado.
- [x] Implementar reativação na Edge Function (implantada versão 2; teste com conta sintética pendente).
- [ ] Implementar exclusão permanente somente com confirmação explícita.
- [x] Impedir que um administrador altere a própria conta pela gestão de missionários (proteção no código).
- [ ] Proteger o último administrador caso exista futuramente gestão de contas administrativas (fora do escopo desta tela).
- [ ] Definir tratamento de dados relacionados, arquivos e sessões.
- [x] Implementar registro de suspensão/reativação em `audit_logs` (código implantado; confirmação por teste autenticado pendente).
- [x] Manter operações privilegiadas exclusivamente no servidor/Edge Function (implementado e implantado; `verify_jwt=true`).
- [ ] Testar listagem, suspensão, reativação e auditoria com uma conta missionária sintética. A função foi implantada no Supabase de homologação com autorização em 2026-12-08; falta criar a conta sintética pelo fluxo Auth aprovado e executar ações autenticadas. Não usar contas reais nem criar usuário via SQL direto.

## Marco 3 — Segurança e isolamento

- [ ] Testar acesso sem sessão.
- [ ] Testar missionário tentando acessar rotas administrativas.
- [ ] Testar missionário A tentando ler/alterar dados do missionário B.
- [ ] Revisar RLS e grants de tabelas e Storage.
- [ ] Confirmar que nenhuma chave privilegiada é enviada ao cliente.
- [x] Revisar que as políticas RLS deixam de reconhecer missionários com `account_status = 'suspended'` (bloqueio de acesso a dados no banco).
- [ ] Testar comportamento de contas suspensas e sessões existentes em integração real (função implantada; execução com conta sintética pendente).
- [ ] Confirmar CORS no Preview: allowlist exata agora inclui o alias estável da branch, além dos domínios oficiais; `APP_ORIGIN` continua opcional para origens adicionais. Sem curingas.
- [x] Corrigir paginação dos perfis com `.range()` e ordenação estável; a listagem Auth agora percorre até 100 páginas de 1.000 usuários e falha explicitamente se exceder 100.000, sem apresentar resultado truncado (commit `9dbe48732d2c53a8585783e227ab90e6380919f3`).
- [x] Revisar os dois registros de auditoria da gestão de contas: o trigger gera evento técnico genérico (`UPDATE`, ator nulo sob service role) e a Edge Function gera evento semântico atribuído ao administrador (`missionary_account_suspended/reactivated`). São registros complementares, não duplicação idêntica; manter ambos preserva trilha de banco e autoria da ação.
- [x] Corrigir a interface de apoios intermediados para criar primeiro como `pledged` e, se o recurso já tiver sido recebido, confirmar em uma segunda operação que aciona o histórico `pledged -> confirmed` (commit `a36f0fb0b6039161939b97761e8fe97f9aa07569`).
- [ ] Corrigir a política SQL de INSERT de `missionary_support_entries`: hoje o administrador pode inserir `declared_direct` em nome de missionário e pode inserir `intermediated` já como `confirmed`, sem evento de transição. Restringir INSERT administrativo a `source_kind = 'intermediated'` e `entry_status = 'pledged'`; manter INSERT direto apenas para o missionário titular. A política de INSERT de `missionary_support_review_events` também deve limitar eventos a declarações `declared_direct`. A tabela `missionary_support_status_events` deve aceitar gravação apenas pelo trigger confiável, não por INSERT direto de administradores, para impedir eventos de auditoria fabricados. Criar migration pelo fluxo Supabase CLI e validar em ambiente isolado antes de aplicar. A interface já foi corrigida para não usar o caminho de INSERT confirmado.
- [ ] Confirmar CORS por navegador autenticado no alias estável do Preview; a origem exata está na allowlist do código. `APP_ORIGIN` não é necessária para o alias documentado.
- [x] Endurecer suspensão/reativação contra solicitações concorrentes: após ban Auth na suspensão, reconfirma o estado do perfil e remove o ban se outra operação tiver reativado; na reativação, não reaplica ban se outra solicitação já concluiu a ativação (commit `96429d3bc1d52d705f29fdccb898b0d78ca45b2f`).
- [ ] Revisar configuração de schemas expostos pela Data API.
- [ ] Corrigir achados de performance do Supabase Advisors: 3 FKs sem índice nas tabelas de apoios/eventos; 4 políticas com reavaliação de `auth.uid()` por linha; revisar as 19 ocorrências de políticas permissivas sobrepostas e os 5 índices marcados como não utilizados antes de qualquer remoção. Não são alertas de saúde operacional; tratar em migration validada.
- [ ] Aplicar a migration corretiva das políticas de INSERT de apoios somente após teste isolado; não aplicar diretamente no projeto Supabase ativo.
- [ ] Revisar proteção de cadastro/Turnstile e limites de Auth.

## Marco 4 — Testes funcionais de ponta a ponta

- [x] Cadastro, aprovação, convite e primeiro acesso (um caso validado).
- [ ] Rejeição de cadastro.
- [ ] Login, logout e recuperação de senha.
- [ ] Perfil do missionário.
- [ ] Relatórios trimestrais: rascunho, envio, revisão e complementação.
- [ ] Upload, visualização e remoção de anexos.
- [ ] Acompanhamento administrativo.
- [ ] Apoios e relatórios administrativos.
- [ ] Teste de isolamento entre dois missionários sintéticos.
- [ ] Teste de conta suspensa/inativada.

## Marco 5 — Privacidade, operação e recuperação

- [ ] Responsável/controlador e identificação pública definidos.
- [ ] Canal de contato para privacidade/titulares definido.
- [ ] Aviso de Privacidade revisado e aprovado.
- [ ] Bases legais e tratamento de dados sensíveis avaliados com orientação adequada.
- [ ] Prazos de retenção definidos para contas, relatórios, anexos, logs e backups.
- [ ] Política sobre dados de crianças/adolescentes definida; padrão até decisão: não coletar dados identificáveis.
- [ ] Backup externo criptografado configurado.
- [ ] Restauração de backup testada e documentada.
- [ ] Limitações do plano Supabase e alertas de segurança documentados.
- [ ] SMTP, templates, SPF, DKIM e DMARC confirmados.

## Marco 6 — Gate técnico de release

- [ ] Revisar todos os commits e PRs; identificar exatamente o que será integrado.
- [x] CI do commit `d8dce08d154550036fc641cf9e6a67c1592dcd6d`: instalação de dependências, lint e build aprovados nos eventos push e pull_request (runs `47909946717` e `47909959370`).
- [x] Preview do commit funcional `a36f0fb0b6039161939b97761e8fe97f9aa07569` está READY (deployment `dpl_2xiUu8JbvXsFxybZ5x142uozKmJX`).
- [x] Commit `33747dbe723b8cdb71d7de2fd1448aa94940394b`: CI push e PR aprovados (runs `48043873826` e `48043886485`); Preview READY (`dpl_4pUzwKMKXAF8DTRvZTLE57pRouDp`).
- [x] Commit `0b73f145a2dcfd3fc4cbc18af5154de39cda9bb6`: CI push aprovado (run `48043910470`) e Preview READY (`dpl_8JV4HcyakzKp2TAQj99GwrMYsd9t`); CI pull_request ainda em andamento (run `48043920399`).
- [x] Smoke check HTTP do alias estável Preview em 2026-12-08: `/`, `/login`, `/admin`, `/admin/missionarios` e `/missionario` retornaram 200.
- [ ] Testes de comportamento autenticado continuam pendentes; HTTP 200 confirma apenas renderização/rota, não autorização nem integração com a Edge Function.
- [ ] Corrigir ou aceitar formalmente todos os avisos de segurança.
- [x] Consultar Supabase Advisors em 2026-12-07: saúde sem achados; segurança com um aviso `auth_leaked_password_protection` (proteção contra senhas vazadas desativada no plano Free, já documentada); performance com achados descritos no Marco 3.
- [ ] Configurar proteção da branch `main` e required checks (ação do proprietário no GitHub).
- [ ] Revisar variáveis de produção sem revelar valores.
- [ ] Confirmar domínio, URLs de Auth e redirecionamentos de produção.
- [ ] Revisar monitoramento, logs e plano de rollback.
- [ ] Responsável autoriza explicitamente merge e publicação.

## Marco 7 — Publicação autorizada

- [ ] Merge autorizado para `main`.
- [ ] Deploy de produção autorizado e executado.
- [ ] Smoke test no domínio oficial: cadastro, login, aprovação e fluxo principal.
- [ ] Verificar logs de erro após publicação.
- [ ] Confirmar funcionamento ao responsável.
- [ ] Registrar commit, data, URL e plano de rollback.

## Dependências do responsável

- [x] Fazer o teste visual autenticado do menu admin e do menu missionário no Preview.
- [ ] Informar decisões pendentes de privacidade, controlador, canal de contato e retenção.
- [ ] Escolher/autorizar destino e custo de backup externo, se houver.
- [ ] Salvar regra de proteção da branch `main` no GitHub, pois requer permissão administrativa do proprietário.
- [ ] Autorizar explicitamente o merge e a publicação quando todos os gates estiverem concluídos.

## Registro de validação

- Data: 2026-12-07
- Commit de Preview verificado: `169ff42b26ccc94c32c2b4d65aef37e1f943256e`
- CI GitHub Actions: aprovado (run `47903525673`, 2026-12-07)
- Vercel Preview: READY (deployment `dpl_FB3euCLPhaYyY3914priAfpR9cJK`)
- Revisão adicional: reativação ajustada para remover o ban de Auth mantendo o perfil suspenso até a atualização condicional; em caso de falha, tenta restaurar o ban (commit `203fb45a580585f2d4764217f4d3751b70a95849`).
- Revisão de segurança da gestão de contas em 2026-12-07: corrigida a ordem de suspensão (RLS antes do ban Auth); paginação de perfis/Auth implementada; auditoria revisada e mantida em dois níveis complementares. CORS/APP_ORIGIN ainda depende de configuração/validação no ambiente Supabase.
- Commit funcional da revisão: `56808434e6a04ce1034bf26aa6bedaca75490897`; CI PR aprovado (run `47909050271`) e Preview READY (deployment `dpl_5EangokGKJ5f6t7PVzrUNs7yvFvP`).
- Commit de checklist anterior: `e5aa36fbe18a3fb8662ac62de6696dc66ee33994`; CI push aprovado (run `47909207728`).
- Commit de paginação: `9dbe48732d2c53a8585783e227ab90e6380919f3`; CI/Preview do commit funcional serão validados no próximo ciclo.
- Commit de concorrência/CORS: `96429d3bc1d52d705f29fdccb898b0d78ca45b2f`; Preview READY; CI validado no commit seguinte.
- Commit de checklist/concorrência: `d8dce08d154550036fc641cf9e6a67c1592dcd6d`; CI push e pull_request aprovados (runs `47909946717` e `47909959370`); job `quality` aprovou instalação, lint e build; Preview READY (deployment `dpl_ADyHqVea5zGi7rZp2kHnHdZnX4mg`).
- Commit `a36f0fb0b6039161939b97761e8fe97f9aa07569`: correção da confirmação inicial de apoio intermediado na interface; CI push/PR aprovados (runs `47910862711` e `47910877539`) e Preview READY (deployment `dpl_2xiUu8JbvXsFxybZ5x142uozKmJX`).
- Commit `4adffb9c3d6a9e148ea4e4ad32833582b915e73a`: documentação das origens exatas exigidas em `APP_ORIGIN` para a futura implantação da função de gestão.
- Commit `a4be0f8d96081a80a9f1123eaca17b27ecf25cdc`: CI push/PR aprovados (runs `47911049121` e `47911058749`).
- Commit mais recente de documentação `f49dc0c16029b551ecd5168426859737fc505a51`: CI push em fila (run `47911172257`) e Preview em BUILDING no momento desta atualização; não marcar como validado até concluir.
- 2026-12-08: `manage-missionary-account` implantada no Supabase de homologação, versão 2, `verify_jwt=true`, SHA-256 `2df4c2d0982deceda777003473fac87bc22ad82ee070864ecc18acafd3864c15`. A allowlist inclui o alias exato da branch Preview e os domínios oficiais. Não houve alteração de schema nem de dados existentes. `get_edge_function` confirmou versão ativa 2.
- Teste autenticado de listagem/suspensão/reativação/auditoria permanece pendente: não há ferramenta disponível nesta sessão para criar usuário Auth de teste nem para obter uma sessão JWT de administrador de forma segura. Não inserir em `auth.users` por SQL e não utilizar token de sessão real no chat.
- Produção: não publicada
