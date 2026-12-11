# Escuta Missionária

Plataforma independente de escuta, acompanhamento, conexão e apoio a missionários brasileiros que atuam no Brasil ou no exterior.

## Princípios do projeto

- Cuidado e acompanhamento, não fiscalização.
- Dados pessoais, financeiros e pedidos de oração privados por padrão.
- Publicação de perfil e conteúdo somente com consentimento explícito e aprovação administrativa.
- Apoio financeiro realizado diretamente entre apoiador e missionário/organização; a plataforma não custodia recursos.
- Acesso individual por missionário, com aprovação administrativa.

## Arquitetura

- Next.js + TypeScript
- Supabase (PostgreSQL, Auth, Row Level Security e Storage privado)
- Vercel
- GitHub
- Cloudflare Turnstile para proteção do formulário público

## Estado técnico em 02/12/2026

- Ambiente Supabase de homologação em São Paulo (`sa-east-1`).
- Histórico de migrations reconciliado com 23 versões aplicadas no banco.
- RLS habilitado nas tabelas do schema público auditadas.
- Cadastro por solicitação e aprovação administrativa, com Edge Functions protegidas.
- Áreas de administração e missionário, edição de perfil e relatórios trimestrais implementados.
- Relatórios privados, com revisão administrativa, complementação e aprovação.
- Anexos privados em Storage, limite de cinco arquivos por relatório, 10 MB por arquivo e retenção de 24 meses após aprovação, sem descarte automático.
- Regra de banco e interface impede iniciar/editar relatórios antes do início do trimestre; envio atrasado continua permitido. Metadados de revisão e retenção são protegidos contra alteração pelo missionário.
- Preview Vercel ativo para homologação; os domínios `escutamissionaria.com.br` e `www.escutamissionaria.com.br` foram adicionados ao projeto, mas a configuração DNS no Registro.br ainda está pendente. Produção ainda não liberada.
- `package-lock.json` v3 versionado; CI passou em instalação limpa (`npm ci`), ESLint, TypeScript e build. Node.js alinhado em 22.x entre CI e Vercel.
- Aviso de Privacidade ainda preliminar. Não cadastrar missionários reais nem abrir participação pública até revisão jurídica/operacional e conclusão dos critérios de liberação.

## Documentação

- [Configuração do ambiente e primeiro administrador](docs/SETUP.md)
- [Histórico de migrations](supabase/migrations/)
- [Plano de testes e resultados](supabase/TEST_PLAN.md)
- [Inventário de privacidade e decisões LGPD pendentes](docs/PRIVACY_REVIEW.md)

## Segurança

Nunca versionar chaves secretas, tokens, senhas, dados pessoais de missionários ou informações sensíveis. A chave `service_role` e qualquer chave `sb_secret_...` devem permanecer exclusivamente no backend confiável.
