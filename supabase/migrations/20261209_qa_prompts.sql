-- ============================================================================
-- QA Workbench — Biblioteca de Prompts QA (Tabelas, RLS e Seed dos 50 Prompts)
-- Execute este script no SQL Editor do Supabase Dashboard.
-- ============================================================================

create table if not exists public.qa_prompts (
  id uuid primary key default gen_random_uuid(),
  code integer,
  title text not null,
  category text not null,
  content text not null,
  is_system boolean not null default false,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists qa_prompts_system_code_uidx
  on public.qa_prompts (code)
  where code is not null and is_system = true;

create index if not exists qa_prompts_category_idx
  on public.qa_prompts (category);

create table if not exists public.qa_prompt_favorites (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  prompt_id uuid not null references public.qa_prompts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, prompt_id)
);

alter table public.qa_prompts enable row level security;
alter table public.qa_prompt_favorites enable row level security;

drop policy if exists "qa_prompts_select_authenticated" on public.qa_prompts;
create policy "qa_prompts_select_authenticated"
  on public.qa_prompts for select
  to authenticated
  using (true);

drop policy if exists "qa_prompts_insert_authenticated" on public.qa_prompts;
create policy "qa_prompts_insert_authenticated"
  on public.qa_prompts for insert
  to authenticated
  with check (true);

drop policy if exists "qa_prompts_update_authenticated" on public.qa_prompts;
create policy "qa_prompts_update_authenticated"
  on public.qa_prompts for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "qa_prompts_delete_authenticated" on public.qa_prompts;
create policy "qa_prompts_delete_authenticated"
  on public.qa_prompts for delete
  to authenticated
  using (true);

drop policy if exists "qa_prompt_favorites_select_own" on public.qa_prompt_favorites;
create policy "qa_prompt_favorites_select_own"
  on public.qa_prompt_favorites for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "qa_prompt_favorites_insert_own" on public.qa_prompt_favorites;
create policy "qa_prompt_favorites_insert_own"
  on public.qa_prompt_favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "qa_prompt_favorites_delete_own" on public.qa_prompt_favorites;
create policy "qa_prompt_favorites_delete_own"
  on public.qa_prompt_favorites for delete
  to authenticated
  using (auth.uid() = user_id);

insert into public.qa_prompts (code, title, category, content, is_system)
values
  (1, 'Analisar um requisito', 'Análise de requisitos', 'Analise o requisito abaixo como um profissional de QA. Identifique possíveis problemas, ambiguidades, informações ausentes e pontos que precisam de esclarecimento. Apresente o resultado de forma simples e organizada.

Requisito: [cole o requisito aqui]', true),
  (2, 'Encontrar ambiguidades', 'Análise de requisitos', 'Analise este requisito procurando frases ou informações que possam ter mais de uma interpretação. Para cada possível ambiguidade, explique por que ela pode gerar dúvidas e sugira uma pergunta que o QA poderia fazer ao responsável pelo requisito.

Requisito: [cole o requisito aqui]', true),
  (3, 'Identificar regras de negócio', 'Análise de requisitos', 'Leia o requisito abaixo e identifique todas as regras de negócio que precisam ser consideradas nos testes. Separe as regras em uma lista simples.

Requisito: [cole o requisito aqui]', true),
  (4, 'Identificar informações faltantes', 'Análise de requisitos', 'Analise este requisito e liste quais informações importantes estão faltando para que um profissional de QA consiga testar a funcionalidade adequadamente.

Considere, quando aplicável:
• entradas
• resultados esperados
• regras
• mensagens
• permissões
• situações de erro
• exceções

Requisito: [cole o requisito aqui]', true),
  (5, 'Criar perguntas para o responsável pelo requisito', 'Análise de requisitos', 'Com base no requisito abaixo, crie uma lista de perguntas que um profissional de QA deveria fazer antes de iniciar os testes.

Priorize perguntas que possam revelar regras de negócio, exceções, comportamentos inesperados ou informações ausentes.

Requisito: [cole o requisito aqui]', true),
  (6, 'Criar cenários de teste', 'Criação de cenários de teste', 'A partir do requisito abaixo, crie cenários de teste que cubram os principais comportamentos esperados da funcionalidade.

Para cada cenário, informe:
• título
• objetivo
• resultado esperado

Não crie casos excessivamente detalhados neste momento.

Requisito: [cole o requisito aqui]', true),
  (7, 'Cenários positivos', 'Criação de cenários de teste', 'Analise a funcionalidade abaixo e crie cenários de teste positivos, considerando situações em que o usuário fornece informações válidas e segue o fluxo esperado.

Funcionalidade: [descreva a funcionalidade]', true),
  (8, 'Cenários negativos', 'Criação de cenários de teste', 'Analise a funcionalidade abaixo e crie cenários de teste negativos. Considere entradas inválidas, informações ausentes, limites, combinações inesperadas e comportamentos que possam causar erros.

Funcionalidade: [descreva a funcionalidade]', true),
  (9, 'Cenários de exceção', 'Criação de cenários de teste', 'Identifique possíveis situações de exceção para a funcionalidade abaixo. Para cada situação, explique o que poderia acontecer e qual comportamento seria esperado do sistema.

Funcionalidade: [descreva a funcionalidade]', true),
  (10, 'Casos de teste a partir de uma história', 'Criação de cenários de teste', 'Transforme a história de usuário abaixo em uma lista de casos de teste.

Para cada caso, apresente:
• título
• pré-condições
• passos principais
• resultado esperado

História de usuário: [cole a história aqui]', true),
  (11, 'Criar dados de teste', 'Dados e variações de teste', 'Com base na funcionalidade abaixo, sugira exemplos de dados que podem ser utilizados nos testes.

Inclua:
• dados válidos
• dados inválidos
• dados vazios
• valores mínimos
• valores máximos
• valores próximos aos limites

Funcionalidade: [descreva a funcionalidade]', true),
  (12, 'Testar limites', 'Dados e variações de teste', 'Analise o campo ou regra abaixo e sugira valores para testar os limites.

Considere:
• abaixo do limite
• exatamente no limite
• acima do limite

Explique também o resultado esperado para cada situação.

Regra: [descreva a regra]', true),
  (13, 'Combinações de dados', 'Dados e variações de teste', 'Analise os dados de entrada abaixo e sugira combinações importantes que deveriam ser testadas. Explique por que cada combinação pode ser relevante.

Dados: [informe os dados]', true),
  (14, 'Casos extremos', 'Dados e variações de teste', 'Analise esta funcionalidade e identifique situações extremas que poderiam revelar problemas no sistema.

Considere valores muito baixos, muito altos, campos vazios, textos muito grandes, ações repetidas e outras situações relevantes.

Funcionalidade: [descreva a funcionalidade]', true),
  (15, 'Dados inválidos', 'Dados e variações de teste', 'Crie uma lista de dados inválidos que deveriam ser utilizados para testar esta funcionalidade. Para cada exemplo, informe qual comportamento seria esperado do sistema.

Funcionalidade: [descreva a funcionalidade]', true),
  (16, 'Criar cenário BDD', 'BDD e comportamento', 'Transforme o requisito abaixo em cenários BDD utilizando uma estrutura simples de:

Dado que / Quando / Então

Crie cenários positivos e negativos.

Requisito: [cole o requisito]', true),
  (17, 'Melhorar cenário BDD', 'BDD e comportamento', 'Analise o cenário BDD abaixo. Identifique problemas de clareza, informações desnecessárias ou comportamentos que não estão bem definidos. Depois, apresente uma versão melhorada.

Cenário: [cole o cenário]', true),
  (18, 'BDD a partir de história de usuário', 'BDD e comportamento', 'Transforme a história de usuário abaixo em cenários BDD. Considere o comportamento esperado do usuário e as principais regras de negócio.

História: [cole a história]', true),
  (19, 'Identificar cenários ausentes no BDD', 'BDD e comportamento', 'Analise os cenários BDD abaixo e identifique situações importantes que ainda não estão cobertas.

Explique quais cenários estão faltando e por que deveriam ser considerados.

Cenários: [cole os cenários]', true),
  (20, 'Revisar linguagem de BDD', 'BDD e comportamento', 'Revise os cenários abaixo para verificar se estão escritos de forma clara, objetiva e compreensível para pessoas de negócio, desenvolvimento e QA.

Não altere a regra de negócio. Apenas melhore a clareza.

Cenários: [cole os cenários]', true),
  (21, 'Checklist de uma tela', 'Testes de interface', 'Crie um checklist de testes para a tela abaixo.

Considere:
• campos
• botões
• mensagens
• navegação
• validações
• estados da tela
• comportamento esperado

Tela: [descreva a tela]', true),
  (22, 'Testes de formulário', 'Testes de interface', 'Crie cenários de teste para o formulário abaixo.

Considere campos obrigatórios, campos opcionais, formatos inválidos, limites, mensagens de erro e envio do formulário.

Formulário: [descreva o formulário]', true),
  (23, 'Testes de usabilidade', 'Testes de interface', 'Analise a funcionalidade abaixo do ponto de vista de um usuário. Identifique possíveis problemas de clareza, facilidade de uso, mensagens, navegação e compreensão.

Apresente os pontos como itens que poderiam ser verificados durante os testes.

Funcionalidade: [descreva a funcionalidade]', true),
  (24, 'Testes em diferentes dispositivos', 'Testes de interface', 'Crie um checklist para testar a funcionalidade abaixo em diferentes tamanhos de tela e dispositivos.

Considere possíveis diferenças de navegação, visualização, campos, botões e conteúdo.

Funcionalidade: [descreva a funcionalidade]', true),
  (25, 'Mensagens de erro', 'Testes de interface', 'Analise as mensagens de erro da funcionalidade abaixo. Sugira situações que deveriam apresentar mensagens ao usuário e descreva como uma mensagem clara deveria se comportar.

Funcionalidade: [descreva a funcionalidade]', true),
  (26, 'Criar um bug report', 'Relato e análise de bugs', 'Transforme a descrição abaixo em um relato de bug claro e organizado.

Estruture o resultado com:
• título
• descrição
• passos para reproduzir
• resultado atual
• resultado esperado
• evidências que deveriam ser anexadas

Descrição do problema: [descreva o problema]', true),
  (27, 'Melhorar um bug report', 'Relato e análise de bugs', 'Revise o bug report abaixo. Identifique informações ausentes, trechos pouco claros e possíveis melhorias. Depois, apresente uma versão revisada sem alterar os fatos apresentados.

Bug report: [cole o bug]', true),
  (28, 'Identificar informações faltantes no bug', 'Relato e análise de bugs', 'Analise este relato de problema e diga quais informações adicionais seriam necessárias para que outra pessoa consiga reproduzir o problema.

Relato: [cole o relato]', true),
  (29, 'Investigar possíveis causas', 'Relato e análise de bugs', 'Com base apenas nas informações apresentadas abaixo, liste possíveis causas para o comportamento observado.

Não determine uma causa como certa. Separe claramente hipóteses de fatos observados.

Problema: [descreva o problema]', true),
  (30, 'Criar perguntas para investigação', 'Relato e análise de bugs', 'Crie perguntas que um profissional de QA poderia fazer para investigar melhor o problema abaixo.

Priorize perguntas sobre ambiente, dados utilizados, sequência de ações, frequência e condições necessárias para reproduzir o problema.

Problema: [descreva o problema]', true),
  (31, 'Identificar riscos', 'Análise de riscos', 'Analise a funcionalidade abaixo e identifique os principais riscos relacionados à qualidade.

Para cada risco, explique:
• o que pode dar errado
• quem pode ser afetado
• qual seria o impacto

Funcionalidade: [descreva a funcionalidade]', true),
  (32, 'Priorizar testes', 'Análise de riscos', 'Com base nos riscos identificados abaixo, sugira quais áreas deveriam receber maior atenção durante os testes.

Explique os motivos da priorização sem assumir que todos os riscos possuem a mesma importância.

Riscos: [liste os riscos]', true),
  (33, 'Riscos de uma nova funcionalidade', 'Análise de riscos', 'Analise esta nova funcionalidade e liste os principais riscos que deveriam ser considerados antes da publicação.

Considere regras de negócio, experiência do usuário, dados, integrações e possíveis impactos em funcionalidades existentes.

Funcionalidade: [descreva a funcionalidade]', true),
  (34, 'Matriz de risco', 'Análise de riscos', 'Organize os riscos abaixo considerando duas dimensões:
• probabilidade de ocorrer
• impacto caso ocorra

Explique de forma simples como cada risco foi classificado.

Riscos: [liste os riscos]', true),
  (35, 'Testes baseados em risco', 'Análise de riscos', 'Crie uma estratégia simples de testes baseada nos riscos abaixo. Indique quais situações deveriam ser testadas primeiro e quais poderiam receber menor prioridade.

Explique o raciocínio utilizado.

Riscos: [liste os riscos]', true),
  (36, 'Criar checklist de regressão', 'Regressão e mudanças', 'Crie um checklist de testes de regressão para a funcionalidade abaixo.

Considere a funcionalidade alterada e possíveis áreas que podem ser afetadas indiretamente.

Alteração: [descreva a alteração]', true),
  (37, 'Identificar impactos de uma mudança', 'Regressão e mudanças', 'Analise a mudança abaixo e identifique quais funcionalidades poderiam ser afetadas por ela.

Separe:
• impacto direto
• possíveis impactos indiretos

Mudança: [descreva a mudança]', true),
  (38, 'Selecionar testes de regressão', 'Regressão e mudanças', 'Tenho pouco tempo para testar a alteração abaixo. Sugira quais tipos de testes deveriam ser priorizados e explique os critérios utilizados.

Alteração: [descreva a alteração]', true),
  (39, 'Comparar comportamento antes e depois', 'Regressão e mudanças', 'Compare os comportamentos descritos abaixo antes e depois da alteração. Identifique diferenças e possíveis pontos que precisam ser investigados.

Antes: [descreva]
Depois: [descreva]', true),
  (40, 'Checklist antes da publicação', 'Regressão e mudanças', 'Crie um checklist simples para verificar se a funcionalidade abaixo está pronta para ser publicada.

Considere testes, erros conhecidos, requisitos, riscos, evidências e validações importantes.

Funcionalidade: [descreva a funcionalidade]', true),
  (41, 'Resumir resultados de testes', 'Documentação e comunicação', 'Transforme as informações abaixo em um resumo objetivo dos resultados dos testes.

Destaque:
• o que foi testado
• principais resultados
• problemas encontrados
• riscos ou pendências

Informações: [cole as informações]', true),
  (42, 'Comunicar um problema para a equipe', 'Documentação e comunicação', 'Transforme as informações abaixo em uma mensagem clara e profissional para comunicar um problema de qualidade à equipe.

Não use linguagem acusatória. Concentre-se nos fatos, no impacto e no que precisa ser investigado.

Informações: [cole as informações]', true),
  (43, 'Criar resumo para uma reunião', 'Documentação e comunicação', 'Transforme os resultados de testes abaixo em um resumo curto para apresentação em uma reunião.

Organize em:
• realizado
• problemas encontrados
• riscos
• próximos passos

Resultados: [cole os resultados]', true),
  (44, 'Transformar anotações em documentação', 'Documentação e comunicação', 'Organize as anotações abaixo em uma documentação clara e estruturada para que outra pessoa consiga compreender o que foi testado e quais foram os resultados.

Não invente informações que não estejam nas anotações.

Anotações: [cole as anotações]', true),
  (45, 'Explicar um problema de forma simples', 'Documentação e comunicação', 'Explique o problema abaixo utilizando uma linguagem que possa ser compreendida por uma pessoa que não possui conhecimento técnico.

Preserve os fatos e não minimize o impacto do problema.

Problema: [descreva o problema]', true),
  (46, 'Revisar uma estratégia de testes', 'IA como apoio ao trabalho de QA', 'Analise a estratégia de testes abaixo como um profissional experiente de QA.

Identifique pontos fortes, lacunas, riscos e perguntas que deveriam ser consideradas.

Não simplesmente concorde com a estratégia. Questione os pontos que precisam ser melhor avaliados.

Estratégia: [cole a estratégia]', true),
  (47, 'Encontrar lacunas nos testes', 'IA como apoio ao trabalho de QA', 'Analise os testes abaixo e identifique quais comportamentos importantes ainda não estão cobertos.

Considere cenários positivos, negativos, limites, exceções e riscos.

Testes existentes: [cole os testes]', true),
  (48, 'Revisão crítica da resposta da IA', 'IA como apoio ao trabalho de QA', 'Analise a resposta que você acabou de fornecer. Identifique possíveis erros, suposições, informações que não foram comprovadas e pontos que precisam ser validados por um profissional de QA.

Não considere sua resposta automaticamente correta.

Resposta anterior: [cole a resposta da IA]', true),
  (49, 'Questionar uma decisão de teste', 'IA como apoio ao trabalho de QA', 'Analise a decisão de teste abaixo e apresente argumentos que poderiam apoiar ou questionar essa decisão.

Considere requisitos, riscos, impacto para o usuário, tempo disponível e informações conhecidas.

Não escolha automaticamente um lado. Apresente os diferentes pontos para apoiar a tomada de decisão do profissional.

Decisão: [descreva a decisão]', true),
  (50, 'Revisão completa de uma funcionalidade', 'IA como apoio ao trabalho de QA', 'Atue como um profissional de QA e faça uma análise completa da funcionalidade abaixo.

Avalie:
1. requisitos
2. regras de negócio
3. cenários positivos
4. cenários negativos
5. casos extremos
6. dados de teste
7. riscos
8. possíveis impactos em outras funcionalidades
9. pontos que precisam de esclarecimento
10. sugestões de testes adicionais

Não invente informações. Quando algo não estiver definido, indique claramente que a informação está ausente.

Funcionalidade: [descreva a funcionalidade]', true)
on conflict (code) where code is not null and is_system = true
do nothing;
