# Couple: instalação

App de casa e família para dois: agenda, lembretes, tarefas e lista de compras, sincronizada entre os dois telemóveis.
São cerca de 20 minutos, feitos uma única vez.

## 1. Criar as tabelas
Supabase → **SQL Editor** → **New query** → cola `supabase/schema.sql` → **Run**.

## 2. Criar as duas contas
1. **Authentication → Users → Add user → Create new user**: o teu email e uma password, com **Auto Confirm User** marcado.
2. Repete para a Inês (ela pode mudar a password mais tarde, pedindo-te).
3. **Authentication → Sign In / Providers → Email**: desliga **Allow new users to sign up** e guarda.

## 3. Ligar as duas contas à mesma casa
No SQL Editor (troca pelos emails reais):
```sql
select public.setup_couple('o-teu@email.pt', 'Marco', 'email-da-ines@email.pt', 'Inês');
```

## 4. Publicar a função do servidor (notificações e calendário)
1. **Edge Functions → Deploy a new function → Via Editor**.
2. Nome: `couple`. Apaga o código de exemplo e cola todo o `supabase/functions/couple/index.ts` → **Deploy**.
3. Na função, abre **Details** e desliga **Verify JWT with legacy secret** (ou "Enforce JWT verification") → **Save**.
   Tem de ficar desligado para o calendário do iPhone e o envio automático funcionarem.

## 5. Ligar o envio automático
No SQL Editor, cola `supabase/cron.sql` e carrega em **Run**.

## 6. Instalar
- **iPhone:** abre o link no Safari → Partilhar → **Adicionar ao ecrã principal**. Abre a app pelo ícone e entra.
- **Notificações:** Ajustes (roda dentada no ecrã Hoje) → **Ativar notificações** → Permitir. Cada um faz isto no seu telemóvel.
- **Calendário:** Ajustes → **Subscrever no Calendário**.

## Atualizações
- **Atualização 2** (Siri, resumo da manhã, listas modelo, Continente): corre `supabase/002_novidades.sql` no SQL Editor e volta a colar `supabase/functions/couple/index.ts` na função `couple` (Code → Deploy).
- **Atualização 5.24.0** (associar uma consulta já marcada a um médico ou enfermeiro, a partir da consulta, da ficha do médico ou do evento na agenda da casa; datas e local iguais nos dois lados): só a app; não há SQL.
- **Atualização 5.23.0** (o leite do copo, e qualquer outro que não venha do peito, pode ser registado como dado por sonda, além do biberão; contas do Dia, da Semana e do relatório separadas): só a app; não há SQL.
- **Atualização 5.22.0** (o intervalo entre mamadas aparece escrito, «a cada 3h», e muda-se no cartão da próxima mamada, na mamada a decorrer e no lembrete): só a app; não há SQL.
- **Atualização 5.21.0** (medicamentos de toma diária, como a vitamina D: últimos 7 dias, aviso de hora a hora até estar registada, linha em «A seguir» e confirmação se já tiver sido dada nesse dia): só a app; não há SQL.
- **Atualização 5.20.0** (gráfico «Leite no copo» na Semana: um ponto por mamada, média de cada dia, por metade do dia e comparação com a semana anterior): só a app; não há SQL.
- **Atualização 5.19.0** (o Dia passa a ter o desenho da Semana: total do dia em colunas e minutos por lado; a Semana ganha a média por mamada: minutos, ml no copo e intervalo): só a app; não há SQL.
- **Atualização 5.18.0** (números do dia num só cartão, com o leite do copo contado nos ml de biberão e comparação com a véspera; semana com médias, minutos por lado, biberão e fraldas; crescimento com gráfico ampliado, peso à nascença e tabela de medições): só a app; não há SQL.
- **Atualização 5.0** (separador Bebé: mamadas, fraldas, sono, febre, medicamentos e stock): corre `supabase/007_bebe.sql` no SQL Editor. A função do servidor não muda. Ativa em Ajustes → Bebé.
- **Atualização 5.1** (Saúde, Diário e Papéis do bebé): corre `supabase/008_bebe_fotos.sql` (cria o espaço privado para as fotos).
- **Atualização 5.2** (bebé antes do nascimento, datas revistas): só a app; não há SQL.
- **Atualização 5.4** (Bebé redesenhado: Agora · Dia · Semana · Mais, barra de registo, «Quando?», copo coletor e pausa na mamada, modo noite): só a app; não há SQL. Os registos antigos continuam iguais.
- **Atualização 5.5** (widgets do iPhone com o Scriptable): correr `supabase/009_bebe_widget.sql`. O script copia-se na app em Bebé → Mais → Widgets do iPhone e usa o link secreto da Siri de quem o copia.
- **Atualização 5.6** (corrigir uma mamada num só ecrã, lista do Dia com mamadas, xixis e cocós, o biberão do copo coletor deixa de contar como mamada): correr `supabase/010_bebe_copo.sql`.
- **Atualização 5.7** (Bebé com os ícones de linha da app em vez de emojis, Mais em listas como os Ajustes, pílulas e rótulos iguais aos do resto da app, listas de Papéis e Saúde corrigidas): só a app; não há SQL.
- **Atualização 5.11.2** (preços: o depósito das garrafas e latas deixa de ser lido como preço): voltar a publicar a função `couple` (`supabase/functions/couple/index.ts`); não há SQL.
- **Atualização 5.17.0** (lembretes: «voltar a avisar» de X em X tempo até estar feito, com pausa à noite, separado do lembrete recorrente): voltar a publicar a função `couple` (`supabase/functions/couple/index.ts`); não há SQL.
- **Atualização 5.16.0** (biberão com leite do frio: escolhe-se qual, ao registar ou ao editar; «Dar» na reserva regista o biberão e desconta-o; os ml do biberão escrevem-se à mão): só a app; não há SQL.
- **Atualização 5.15.1** (tocar depressa nos botões já não faz zoom; o zoom com dois dedos mantém-se): só a app; não há SQL.
- **Atualização 5.15.0** (o leite do copo coletor pode ser dividido: uma parte no biberão e o resto na reserva, ao terminar a mamada, na mamada já terminada e ao editar; os ml do copo escrevem-se à mão): só a app; não há SQL.
- **Atualização 5.14.0** (janela do stock redesenhada: anel com o que resta, até que dia dá, gasto de hoje e média, dia em que vai às compras; «Comprei» com o último pack; o ritmo das fraldas usa os últimos 3 dias): só a app; não há SQL.
- **Atualização 5.13.0** (fralda «Seca»: trocada sem nada ou estragada, desconta no stock sem contar como xixi nem cocó): só a app; não há SQL.
- **Atualização 5.12.0** (reserva de leite: vê-se cada leite guardado, com data e limite de 4 dias no frigorífico, e dá para acertar ou dizer que já não há; apagar uma mamada apaga também o leite do copo ligado a ela): só a app; não há SQL.
- **Atualização 5.11.0** (registos em cartões: anel com os minutos de cada mama, leite do copo em ml com o destino, xixi e cocó com símbolos lado a lado; total sempre igual à soma dos lados; topo tapado ao deslizar): só a app; não há SQL.
- **Atualização 5.10.0** (registo do banho: banho ou esponja, hora e notas; aparece no Dia e no gráfico): só a app; não há SQL.
- **Atualização 5.9.0** (nova arrumação do Bebé: separadores Agora · Registos · Saúde · Mais, «A seguir» no Agora, calendário de saúde único, Papéis por prazo, botão + com uma folha só, Sons no topo; widgets com símbolos em vez de emojis e «A seguir» no grande): correr `supabase/012_bebe_seguir.sql` e copiar o script dos widgets outra vez.
- **Atualização 5.8.0** (Saúde e Papéis: médicos com foto e telefone, consultas e exames marcados e registados com anexos, boletim digital como o BSIJ, vacinas fora do PNV e rastreios, papéis à mão, documentos e números): correr `supabase/011_bebe_pdf.sql` (o armazenamento do bebé passa a aceitar PDF até 10 MB).
- **Atualização 5.7.1** (leite do copo coletor: no biberão, na reserva — frigorífico ou congelador — ou não usado): só a app; não há SQL.

## Notas
- Sem internet a app continua a funcionar; as alterações são enviadas quando a ligação voltar.
- No plano gratuito, o Supabase pausa projetos com pouca atividade durante uma semana. Basta carregar em "Resume project".
- Os ficheiros finais (`index.html` e a função) são gerados a partir de `src/` com `node build.mjs`.
