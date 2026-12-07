# Configuração do ambiente

Projeto Supabase de homologação: `tadxnadthekahoftsdei`, região São Paulo (`sa-east-1`).

Este documento descreve o ambiente de homologação existente e os passos ainda necessários para produção. Nunca copie secrets, tokens, senhas ou chaves privilegiadas para o GitHub ou navegador.

## 1. Segredos das Edge Functions

No Supabase Dashboard, em **Edge Functions > Secrets**, estão configurados os segredos usados pelo fluxo de cadastro e convites:

- `TURNSTILE_SECRET_KEY`
- `RATE_LIMIT_SALT`
- `APP_ORIGIN`
- `INVITE_REDIRECT_URL`

A nova função `manage-missionary-account` também depende de `APP_ORIGIN`. Antes de implantá-la, confirme que esse segredo contém a origem estável do Preview e os domínios oficiais, separados por vírgula, sem caminhos, barras finais ou curingas:
- `https://escuta-missionaria-git-feat-admin-a1ec57-brunoricardofotos-1782.vercel.app`
- `https://escutamissionaria.com.br`
- `https://www.escutamissionaria.com.br`

Não copie valores de secrets para o repositório nem para o chat. A Edge Function de gestão de contas ainda não foi implantada; esta configuração é uma dependência para o futuro teste autenticado.

Os valores são específicos do Preview de homologação. Não os reutilize em produção sem atualizar para as origens definitivas.

## 2. Cloudflare Turnstile

O widget está integrado ao formulário público. A Site Key é configurada na variável pública da Vercel Preview; a Secret Key permanece nos segredos das Edge Functions do Supabase.

### Hostnames autorizados para homologação

No Cloudflare Dashboard, abrir **Turnstile > widget usado pela Preview > Hostname Management** e conferir/adicionar os hostnames exatos (sem `https://` e sem caminho):

- `escuta-missionaria-git-feat-admin-a1ec57-brunoricardofotos-1782.vercel.app` — alias estável da branch Preview.
- `escutamissionaria.com.br` — domínio principal planejado.
- `www.escutamissionaria.com.br` — domínio com www.

Não adicionar `vercel.app` como domínio genérico. O hostname de uma URL de deployment aleatória pode mudar a cada build; usar o alias de branch para testar Preview.

### Diagnóstico

A página agora exibe o estado de carregamento e o código de erro do widget. Interpretação inicial:

- `110200`: hostname atual não está autorizado no widget.
- `110100` / `110110`: Site Key inválida ou não encontrada.
- `200500`: iframe do Turnstile não carregou; verificar rede, bloqueadores e acesso a `challenges.cloudflare.com`.

Após alterar o Hostname Management, recarregar a Preview em janela anônima, completar o desafio e verificar que o formulário habilita o envio. A Edge Function ainda deve rejeitar token ausente, inválido ou expirado.

Antes da produção:
1. Adicionar os domínios definitivos ao widget.
2. Configurar Site Key e Secret Key específicas para o domínio de produção.
3. Atualizar a variável pública da Vercel Production e o segredo da Edge Function.
4. Confirmar validação do token pela Edge Function.

## 3. Vercel

Projeto: `escuta-missionaria`.

As Functions do Preview estão configuradas para a região São Paulo (`gru1`) pelo arquivo `vercel.json`, para aproximar o processamento do Supabase (`sa-east-1`). O log do build ainda pode mostrar a máquina de build em `iad1`; isso não altera a região configurada para execução das Functions.

A região brasileira reduz o caminho entre aplicação e banco, mas não é prova de ausência de transferência internacional: CDN, logs, suporte e suboperadores da Vercel/Cloudflare precisam de análise contratual e de privacidade.

O ambiente Preview está conectado ao repositório e possui as variáveis públicas necessárias para a homologação:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `NEXT_PUBLIC_REGISTRATION_FUNCTION_URL`

Não adicionar `service_role`, `sb_secret_...` ou qualquer segredo em variáveis `NEXT_PUBLIC_*`.

Produção permanece intencionalmente não configurada. Antes da liberação, criar/revisar as variáveis específicas de Production e validar o deploy em ambiente controlado.

## 4. Supabase Auth

O fluxo de acesso é baseado em aprovação administrativa e convite. O primeiro administrador e um missionário de teste já existem no ambiente de homologação.

O SMTP padrão do Supabase é apenas para desenvolvimento: restringe destinatários a endereços autorizados da organização, possui limite baixo (atualmente 2 mensagens/hora, sujeito a alteração) e não oferece SLA de entrega. Para testar uma caixa de e-mail externa ou abrir cadastro, configurar SMTP próprio (por exemplo, Resend, Brevo, Postmark ou SES), com SPF, DKIM e DMARC.

Antes da produção:
1. Confirmar que o cadastro direto pelo Supabase Auth está desativado.
2. Revisar Site URL e Redirect URLs para incluir apenas os destinos efetivamente usados.
3. Configurar SMTP próprio e testar entrega de convite, confirmação e recuperação de senha, inclusive link expirado e redirecionamento para `/definir-acesso?mode=recovery`.
4. Exigir senha forte e habilitar MFA para contas administrativas, se suportado pelo fluxo escolhido.
5. Testar convite e recuperação de senha no domínio final.

## 5. Dados e contas de homologação

O ambiente atual contém contas de teste e dados de validação. A base não deve ser tratada como vazia. Inventário verificado em 28/11/2026: um administrador ativo, um missionário ativo, quatro períodos trimestrais e dois relatórios. O teste real de anexo foi removido pelo fluxo normal; a tabela de metadados e o bucket de anexos ficaram sem objetos após a validação.

Não transportar dados de teste para produção sem classificação e aprovação. Não excluir contas ou registros de homologação sem um plano específico.

## 6. Banco, migrations e Storage

- O histórico do Supabase foi reconciliado com os arquivos timestamped em `supabase/migrations/`.
- As 23 versões de migration registradas no Supabase estão representadas por arquivos timestamped em `supabase/migrations/`; a versão mais recente registrada é `20261128222433`.
- Bucket `missionary-report-attachments` é privado, com limite de 10 MB e MIME allowlist para JPEG, PNG, WEBP e PDF.
- Limite de cinco anexos é aplicado também no banco.
- Anexos aprovados têm retenção de 24 meses após aprovação. Não existe exclusão automática.
- O fluxo de remoção de anexo foi testado com arquivo PDF real e não deixou objeto nem metadado.

Não executar `supabase db push` até revisar o diff e confirmar que o ambiente alvo é o correto. Nunca usar produção como ambiente de teste.

## 7. Pendências antes da produção

- Revisar e aprovar o Aviso de Privacidade, bases legais, canal do titular, prazos e procedimentos LGPD.
- Definir retenção e descarte dos relatórios textuais, perfis e demais dados pessoais.
- Concluir teste de isolamento entre dois missionários distintos com duas contas autorizadas de teste.
- Definir backup externo e testar restauração. O plano Free não disponibiliza backups gerenciados para download; não considerar a existência de snapshots internos como uma cópia externa recuperável. Incluir banco, Storage e arquivos de configuração.
- Configurar SMTP próprio e confirmar entrega de convites, confirmação e recuperação de senha. O SMTP padrão do Supabase não deve ser usado em produção.
- Configurar variáveis, Turnstile, URLs e domínio de produção.
- CI de lint, typecheck e build já está configurado. O bootstrap do `package-lock.json` está em execução; após gerar e validar o lockfile, migrar a instalação do CI para `npm ci`.
- Revisar localização/região de processamento da Vercel e fluxo de transferência internacional de dados.
- Fazer validação ponta a ponta em Preview com perfis admin e missionário.
- Obter aprovação final do responsável antes de abrir cadastro ou inserir dados reais.

A proteção HaveIBeenPwned do Supabase Auth permanece desativada por limitação do plano atual. Não declarar essa proteção como ativa.

## 8. Sequência de liberação

1. Concluir as pendências técnicas e de privacidade.
2. Validar Preview e CI.
3. Revisar as migrations pendentes e o alvo Supabase antes de qualquer aplicação.
4. Aprovar e integrar o PR.
5. Configurar domínio, Auth, SMTP, Turnstile e variáveis de produção.
6. Realizar deploy controlado e smoke tests.
7. Somente após aprovação explícita, abrir o cadastro e iniciar a operação real.
