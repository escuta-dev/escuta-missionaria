# Revisão de privacidade e LGPD — Escuta Missionária

> Documento interno de preparação. Não substitui parecer jurídico nem o Aviso de Privacidade. Os itens marcados como **DECISÃO PENDENTE** dependem de confirmação expressa do responsável pelo projeto. Não abrir cadastro público nem inserir missionários reais enquanto as pendências impeditivas estiverem abertas.

## 1. Escopo e princípios já definidos

- Projeto independente de escuta, acompanhamento e conexão de missionários brasileiros atuando no Brasil ou no exterior.
- Dados de perfil, relatórios trimestrais, pedidos de oração, informações familiares e informações de sustento são privados por padrão.
- Relatórios trimestrais são acessíveis ao missionário titular e à administração autorizada; apoiadores não recebem acesso.
- Perfil público exige consentimento específico, aprovação administrativa e publicação separada dos dados privados.
- A plataforma não recebe, mantém ou intermedeia doações. Apoios ocorrem diretamente entre apoiador e missionário/organização.
- Anexos de relatórios aprovados: retenção operacional definida em 24 meses após aprovação, sem descarte automático; após o prazo, descarte administrativo pode ser avaliado.
- Atraso no relatório não impede envio.

## 2. Inventário técnico de dados observado

| Grupo | Dados observados | Uso funcional | Acesso esperado |
|---|---|---|---|
| Conta e perfil | Nome, e-mail de autenticação, telefone, papel e estado da conta | Login, contato, autorização e administração | Titular e administração autorizada |
| Cadastro inicial | Nome, e-mail, telefone opcional, tempo de atuação e descrição breve | Avaliar solicitação e prevenir abuso | Administração autorizada |
| Perfil missionário | Biografia, início da atuação, país/estado/cidade, área e descrição ministerial | Acompanhamento e eventual perfil público separado | Titular e administração |
| Contexto familiar e apoio | Estado civil, existência de filhos, residência em base, veículo e faixa de apoio financeiro | Compreender contexto e necessidades | Privado; titular e administração |
| Relatórios trimestrais | Atividades, resultados, desafios, relação com comunidade, pessoas alcançadas, testemunho, situação de sustento, necessidades urgentes, próximos passos e pedidos de oração | Acompanhamento trimestral e análise administrativa | Titular e administração; não apoiadores |
| Anexos | Arquivos JPG, PNG, WEBP e PDF, nome original, MIME, tamanho e caminho de Storage | Comprovar/ilustrar relatório | Titular e administração; bucket privado |
| Consentimentos | Tipo, versão do texto, concessão/revogação e datas | Evidenciar escolha e controlar publicação | Titular e administração |
| Perfil público separado | Nome público, biografia, localização pública, descrição ministerial e forma de contato | Divulgação após consentimento e aprovação | Público apenas quando publicado e consentimento ativo |
| Pedidos privados | Tipo, descrição e estado | Solicitações reservadas ao projeto | Titular e administração |
| Auditoria e notificações | Ação, entidade, datas, destinatário, canal, estado e detalhe de erro | Segurança e operação | Administração; notificações do titular |

**Atenção:** pedidos de oração, convicções religiosas, testemunhos e informações de atuação religiosa podem revelar dados pessoais sensíveis relativos à religião. Informações familiares e financeiras também merecem acesso restrito e minimização. A classificação jurídica e a base legal adequada devem ser validadas pelo responsável com orientação especializada.

## 3. Fluxos e operadores técnicos identificados

- Banco, autenticação e Storage: Supabase, projeto hospedado na região São Paulo (`sa-east-1`).
- Hospedagem da aplicação: Vercel. O runtime das Functions do Preview está configurado em `gru1` (São Paulo), junto ao banco `sa-east-1`; o processo de build observado ocorreu em `iad1` (Washington, EUA). CDN, logs, suporte e suboperadores ainda precisam ser mapeados contratualmente.
- Proteção antiabuso: Cloudflare Turnstile.
- Repositório e automação de código: GitHub.
- O uso desses fornecedores pode envolver tratamento por operadores e/ou transferência internacional. Confirmar os contratos, suboperadores, regiões efetivas de processamento, mecanismos de transferência e retenção de logs antes da publicação.

## 4. Controles técnicos já verificados

- RLS habilitado nas tabelas do schema `public` auditadas.
- Bucket de anexos privado, com acesso por políticas e URLs assinadas de curta duração.
- Políticas de relatórios restringem leitura ao missionário responsável e à administração.
- Políticas de anexos restringem acesso ao titular e à administração.
- Funções privilegiadas observadas no schema `private` usam `SECURITY DEFINER` com `search_path` vazio; a função de leitura pública verifica publicação aprovada, conta ativa e consentimento vigente.
- Nenhuma view foi encontrada no schema `public` na auditoria.
- Não foi encontrada tabela pública sem RLS habilitado. O parâmetro FORCE ROW LEVEL SECURITY está desativado; isso não desativa RLS para os papéis comuns da aplicação, mas o comportamento de papéis proprietários e de serviço deve continuar restrito e documentado.
- A configuração efetiva de schemas expostos pela Data API deve ser confirmada no painel/API do projeto antes da produção; não presumir que o schema `private` está exposto apenas porque existem privilégios SQL de USAGE.
- A proteção de senha vazada do Supabase Auth está desativada no plano atual; não anunciar esse controle como ativo.

## 5. Decisões pendentes — bloqueiam abertura pública

| Tema | Decisão necessária | Estado |
|---|---|---|
| Controlador/responsável | Nome legal ou identificação adequada da pessoa/entidade que define finalidades e meios do tratamento | **DECISÃO PENDENTE** |
| Canal de privacidade | E-mail/canal oficial para titulares exercerem direitos e falar sobre dados | **DECISÃO PENDENTE** |
| Base legal por finalidade | Definir e documentar base legal para cadastro, perfil privado, relatórios, pedidos de oração, anexos, auditoria e eventual perfil público | **DECISÃO PENDENTE — revisão jurídica** |
| Dados sensíveis | Avaliar enquadramento e hipótese legal aplicável a dados que revelem religião e outros dados sensíveis | **DECISÃO PENDENTE — revisão jurídica** |
| Retenção de dados de conta/perfil | Prazos e critérios para contas inativas, perfis, solicitações recusadas e encerramento de participação | **DECISÃO PENDENTE** |
| Retenção de relatórios | Prazo para conteúdo textual de relatórios, inclusive pedidos de oração e dados financeiros | **DECISÃO PENDENTE** |
| Retenção de logs | Prazos de auditoria, logs de aplicação, autenticação, antiabuso e backups | **DECISÃO PENDENTE** |
| Direitos dos titulares | Fluxo para confirmação, acesso, correção, portabilidade quando aplicável, anonimização/bloqueio/eliminação e revogação | **DECISÃO PENDENTE** |
| Revogação de consentimento | Processo operacional para interromper publicação e remover/atualizar dados publicados | **DECISÃO PENDENTE** |
| Transferência internacional | Confirmar operadores, países, mecanismos e informação clara aos titulares | **DECISÃO PENDENTE** |
| Incidentes | Responsável, canal interno, classificação, resposta e avaliação de comunicação aos titulares/ANPD | **DECISÃO PENDENTE** |
| Crianças/adolescentes | Confirmar se serão coletados dados de menores; por padrão, não coletar dados identificáveis de pessoas atendidas ou familiares menores sem fluxo específico | **DECISÃO PENDENTE** |

## 6. Regras operacionais recomendadas

1. Não solicitar nomes, imagens identificáveis, endereços, rotas ou dados de pessoas atendidas em relatórios.
2. Não incluir dados de terceiros em testemunhos ou pedidos de oração sem necessidade e autorização apropriada.
3. Não transformar relatórios privados em conteúdo de divulgação.
4. Consentimento para perfil público deve ser separado por finalidade/canal e revogável; registrar versão, data e escopo.
5. Limitar acesso administrativo por necessidade, manter MFA para contas administrativas e revisar acessos periodicamente.
6. Não enviar relatórios, anexos ou pedidos de oração por e-mail sem desenho explícito de segurança e consentimento quando necessário.
7. Definir processo de exportação/entrega e eliminação dos dados ao encerrar participação, respeitando obrigações de conservação aplicáveis.
8. Documentar backups, criptografia, restauração, retenção e descarte.
9. Fazer teste de isolamento com dois usuários missionários antes de cadastrar pessoas reais.
10. Manter o cadastro público fechado até a conclusão e aprovação formal desta revisão.

## 7. Checklist para fechar a revisão

- [ ] Responsável/controlador e contato oficial confirmados.
- [ ] Finalidades e bases legais revisadas.
- [ ] Dados sensíveis avaliados com orientação especializada.
- [ ] Prazos de retenção para cada categoria definidos.
- [ ] Fluxo de direitos dos titulares testado.
- [ ] Fluxo de revogação e retirada de perfil público testado.
- [ ] Operadores, suboperadores e transferências internacionais documentados.
- [ ] Processo de resposta a incidentes definido.
- [ ] Configuração de schemas expostos pela Data API confirmada.
- [ ] Backups e restauração testados.
- [ ] Isolamento A/B aprovado.
- [ ] Aviso de Privacidade final aprovado e publicado.
- [ ] Aprovação formal para abertura pública registrada.

## 8. Estado desta revisão

Snapshot técnico consultado em 28/11/2026: zero perfis públicos publicados, zero consentimentos ativos, zero metadados de anexos e zero objetos no bucket de anexos de relatórios. Esse retrato pode mudar conforme a homologação evoluir e deve ser revalidado antes da produção.

Este documento é um inventário técnico e uma lista de decisões. Não declara conformidade integral com a LGPD. A produção permanece bloqueada até a validação das decisões pendentes e dos controles operacionais.
