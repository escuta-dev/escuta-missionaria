# Ações do responsável — preparação para operação

Este documento separa decisões e acessos que dependem do responsável do projeto das tarefas técnicas executáveis pela equipe de desenvolvimento. Não inserir segredos neste arquivo, em issues ou em mensagens.

## A. Decisões que dependem do responsável

### A1. Identidade e privacidade
- [ ] Definir quem será o controlador/responsável pelo tratamento: pessoa física responsável pelo projeto ou pessoa jurídica/associação.
- [ ] Informar a identificação pública que deverá constar no Aviso de Privacidade.
- [ ] Definir um e-mail institucional para solicitações de titulares e assuntos de privacidade.
- [ ] Validar com profissional jurídico a base legal de cada finalidade, especialmente dados que revelem religião, pedidos de oração, testemunhos, informações familiares e financeiras.
- [ ] Aprovar prazos de retenção para contas, perfis, relatórios textuais, anexos, solicitações recusadas, auditoria e backups.
- [ ] Definir se haverá coleta de dados de crianças/adolescentes. Padrão recomendado até decisão: não coletar dados identificáveis de menores nem de pessoas atendidas.

### A2. Domínio e e-mail transacional
- [ ] Escolher o domínio oficial da plataforma (ex.: subdomínio dedicado) e confirmar acesso ao DNS.
- [ ] Escolher o endereço remetente (ex.: nao-responda@dominio) e o endereço de resposta/suporte.
- [ ] Escolher o provedor SMTP. Recomendação técnica inicial: provedor transacional dedicado, como Resend, Brevo ou Postmark; comparar limites, preço e região antes de contratar.
- [ ] Criar a conta do provedor e validar o domínio com SPF, DKIM e DMARC.
- [ ] Cadastrar credenciais SMTP apenas nos secrets do Supabase Auth; nunca no GitHub ou em variáveis NEXT_PUBLIC.

### A3. Teste com dois missionários
- [ ] Autorizar a criação de duas contas fictícias de homologação, sem dados reais, ou indicar dois endereços de e-mail de teste sob seu controle.
- [ ] Autorizar o envio de convites para esses endereços após o SMTP estar ativo.
- [ ] Definir nomes fictícios para os perfis A e B, sem usar dados de missionários reais.

### A4. Backup externo
- [ ] Escolher destino externo para cópias criptografadas (por exemplo, Cloudflare R2, S3 compatível ou armazenamento local institucional).
- [ ] Confirmar quem terá acesso às cópias e por quanto tempo serão mantidas.
- [ ] Autorizar a criação/configuração do destino se houver cobrança; nenhuma assinatura ou recurso pago será ativado sem confirmação do custo.

## B. O que a implementação fará após as decisões
- Configurar domínio, URLs de Auth, Turnstile e Vercel Preview/Production.
- Configurar SMTP e testar convite, confirmação e recuperação de senha.
- Automatizar exportação do banco e cópia dos objetos do Storage para destino criptografado, com política de retenção e teste de restauração.
- Criar duas contas sintéticas e executar a matriz RLS-01 a RLS-22, com foco em isolamento A/B.
- Confirmar schemas expostos pela Data API e revisar permissões efetivas.
- Fechar o Aviso de Privacidade e telas/registro de consentimento conforme decisões aprovadas.
- Configurar proteção da branch principal e exigir CI aprovado antes de merge.
- Concluir CI com npm ci após versionamento do package-lock.json.
- Fazer revisão final da PR e smoke tests em Preview.

### A5. Proteção do repositório
- [ ] Em GitHub > Settings > Branches, criar uma regra para `main`.
- [ ] Exigir pull request antes de merge.
- [ ] Exigir que o check `quality` (workflow Quality checks) passe antes do merge.
- [ ] Bloquear force-push e exclusão da branch.
- [ ] Como o projeto está em plano Free e a integração atual não tem permissão administrativa para configurar regras, essa etapa deve ser salva pelo proprietário do repositório.

## C. Limites de autorização
- Não publicar produção, abrir cadastro público, integrar a PR, excluir dados existentes, enviar convites, criar contas, contratar serviços ou ativar recursos pagos sem a autorização específica aplicável.
- Não usar dados reais para os testes de isolamento.
- Não declarar conformidade jurídica integral com base apenas na revisão técnica.
