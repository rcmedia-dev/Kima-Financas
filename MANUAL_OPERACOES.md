# Manual de operações — Kima Finance

Guia prático das operações financeiras e contabilísticas disponíveis no sistema. O manual não cobre cadastros de empresa, clientes, fornecedores ou contas.

> **Sobre esta versão:** o Kima Finance está ligado ao **Appwrite** (autenticação, base de dados `kima_finance` e armazenamento de anexos). Confira sempre os lançamentos e os mapas com o contabilista da empresa antes de usar para declarações fiscais oficiais.

## Antes de confirmar uma operação

- Confirme o valor, a data, a entidade e a conta selecionada.
- Os valores são apresentados em kwanzas (Kz/AOA).
- O **documento de origem** é a referência do documento recebido ou emitido (por exemplo, uma fatura). É preenchido manualmente.
- A **referência interna** (por exemplo, `REC-2026-0009` ou `PAG-2026-0005`) é gerada pelo sistema. Não substitui o número da fatura nem deve ser inventada.
- Cliente, fornecedor e conta financeira devem estar disponíveis no sistema antes de iniciar os fluxos correspondentes.

## 1. Registar um valor a receber

Use este fluxo para registar uma fatura ou outro valor que um cliente deve pagar.

1. Na navegação principal, abra **Financeiro**.
2. Selecione **A receber** e clique em **Registar valor a receber**.
3. Preencha:
   - **Número do documento de origem:** número que consta na fatura ou documento original.
   - **Valor total:** valor total que o cliente deve.
   - **Descrição:** motivo do valor (por exemplo, serviço prestado).
   - **Cliente:** escolha a entidade correspondente.
   - **Data de emissão** e **Data de vencimento**.
   - **Conta contabilística de rendimento:** confirme a conta adequada. Se não souber qual usar, peça orientação ao contabilista.
4. Clique em **Registar documento**.
5. Confirme na lista se o documento aparece com o valor e as datas corretos. O sistema atribui uma referência interna `REC-AAAA-NNNN`.

Registar o documento cria o valor em aberto e o respetivo lançamento de origem. **Ainda não significa que o dinheiro foi recebido.**

## 2. Registar um recebimento parcial ou total

Use este fluxo para associar dinheiro recebido a um documento já registado em **A receber**.

1. Em **Financeiro → A receber**, localize o documento.
2. Clique em **Receber** na linha desse documento.
3. Preencha **Valor a receber** e **Data do movimento**.
4. Em **Conta de entrada**, escolha a conta onde o dinheiro entrou.
5. Confira o valor pendente apresentado e clique em **Confirmar recebimento**.

O documento pode ser liquidado em várias parcelas. Depois de cada recebimento, confira as colunas **Liquidado**, **Pendente** e **Estado**:

- **Parcialmente pago:** ainda existe saldo por receber.
- **Liquidado:** o saldo pendente chegou a zero.

Não registe este recebimento também como uma **Entrada** manual na conta. Isso duplicaria o movimento. A liquidação do documento já regista a entrada e reduz o saldo do cliente.

## 3. Registar um valor a pagar

Use este fluxo para registar uma fatura ou obrigação que a empresa deve pagar a um fornecedor.

1. Abra **Financeiro → A pagar**.
2. Clique em **Registar obrigação**.
3. Preencha o número do documento de origem, o valor total, a descrição, o fornecedor e as datas de emissão e vencimento.
4. Em **Conta contabilística de gasto**, escolha a conta que representa a natureza da despesa ou compra. Confirme a escolha com o contabilista se tiver dúvidas.
5. Clique em **Registar documento**.
6. Confirme a linha criada. O sistema gera uma referência interna `PAG-AAAA-NNNN`.

O documento fica registado como obrigação; **não significa que o fornecedor já foi pago**.

## 4. Registar um pagamento parcial ou total

1. Em **Financeiro → A pagar**, localize a obrigação.
2. Clique em **Pagar**.
3. Preencha **Valor a pagar** e **Data do movimento**.
4. Em **Conta de saída**, selecione a conta de onde o dinheiro saiu.
5. Confira o saldo pendente e clique em **Confirmar pagamento**.

Após o pagamento, confira **Liquidado**, **Pendente** e **Estado**. Um pagamento parcial mantém o documento em aberto pelo valor restante; quando o pendente chega a zero, fica liquidado.

Não registe o mesmo pagamento também como **Saída** manual na conta. O fluxo de pagamento já cria o movimento e reduz a dívida ao fornecedor.

## 5. Registar uma entrada ou saída diretamente numa conta

Use **Entrada** ou **Saída** para um movimento financeiro que não esteja a liquidar um documento de cliente ou fornecedor — por exemplo, uma comissão bancária ou outro movimento isolado.

1. Abra **Financeiro → Caixa e bancos**.
2. No cartão da conta correta, clique em **Entrada** ou **Saída**.
3. Preencha a descrição, o valor e a data. A referência de documento é opcional.
4. Em **Conta de contrapartida · PGC**, escolha a conta que explica a origem da entrada ou a natureza da saída.
5. Clique em **Guardar movimento** e confira o novo saldo e o histórico da conta.

O sistema atualiza o saldo e cria um lançamento contabilístico equilibrado. A conta de contrapartida predefinida é apenas uma sugestão: confirme-a antes de guardar. Se o movimento for de cliente ou fornecedor, use os fluxos das secções 2 ou 4; se for entre contas da própria empresa, use **Transferir**.

Para consultar movimentos anteriores, clique em **Movimentos** no cartão da conta.

## 6. Transferir dinheiro entre contas da empresa

Use uma transferência quando o dinheiro apenas muda de uma conta própria para outra.

1. Em **Financeiro**, clique em **Transferir**.
2. Escolha a **Conta de origem** e a **Conta de destino**.
3. Indique o valor, a data e uma descrição que permita reconhecer a transferência.
4. Confirme que origem e destino são diferentes e clique em **Confirmar transferência**.
5. Confira os saldos das duas contas e o histórico.

Uma transferência gera movimentos emparelhados e um lançamento entre contas. **Não é receita nem despesa** e não deve ser registada também como entrada ou saída manual.

## 7. Criar e contabilizar um lançamento manual

Use esta operação apenas para movimentos que não foram criados pelos fluxos financeiros automáticos e cuja contabilização foi confirmada. Se não souber que contas ou lados usar, peça ajuda ao contabilista antes de contabilizar.

1. Abra **Contabilidade** e clique em **Novo lançamento**.
2. Preencha a data, o diário e a descrição. O número do lançamento é gerado pelo sistema.
3. Se aplicável, indique o documento de origem e a referência.
4. Em cada linha, clique em **Selecionar conta** e escolha a conta contabilística.
5. Preencha o valor no campo de **Débito** ou de **Crédito** da linha, conforme a orientação contabilística. Repita para as outras linhas.
6. Confira **Total de débitos**, **Total de créditos** e **Diferença**. Para contabilizar, a diferença deve ser zero e o lançamento deve estar equilibrado.
7. Escolha uma opção:
   - **Guardar rascunho:** guarda para continuar depois. O rascunho não altera os saldos contabilizados.
   - **Validar e contabilizar:** regista definitivamente o lançamento. Confira os dados antes de confirmar.

Para continuar um rascunho, localize-o no histórico e clique em **Continuar**. Depois de contabilizado, o lançamento passa a constar no histórico e nos relatórios contabilísticos.

### Corrigir um lançamento já contabilizado

Um lançamento contabilizado não deve ser apagado ou compensado com uma alteração informal. Na linha do lançamento, use **Estornar** apenas se a correção for necessária e estiver confirmada:

1. Clique em **Estornar**.
2. Leia a confirmação: o sistema cria um novo lançamento com débitos e créditos invertidos e mantém o original no histórico.
3. Só então confirme o estorno.

O estorno não apaga o lançamento original. Se não tiver certeza, cancele e peça orientação ao contabilista.

## 8. Consultar relatórios

1. Abra **Relatórios**.
2. Escolha o **Exercício** e o **Período**. Se não encontrar um movimento, verifique se os filtros incluem a data relevante.
3. Use as categorias **Financeiros**, **Contabilísticos** ou **Gestão**, ou pesquise pelo nome do relatório.
4. Abra o relatório pretendido. Use **Voltar aos relatórios** para escolher outro.
5. Quando disponível, use **Exportar Excel (CSV)** ou **Imprimir / PDF**.

Relatórios úteis:

- **Demonstração de resultados** e **Mapa de receitas e despesas:** receitas e despesas contabilizadas.
- **Fluxo de caixa:** entradas e saídas financeiras; transferências internas são excluídas.
- **Balancete**, **Balanço**, **Diário geral** e **Razão geral:** consultas contabilísticas.
- **Contas a receber** e **Contas a pagar:** documentos em aberto, vencimentos e saldos pendentes.
- **Antiguidade de saldos:** distribuição dos valores em aberto por atraso.
- **Extrato de caixa e bancos:** movimentos das contas financeiras, incluindo transferências.

## 9. Como interpretar os valores principais

- **Saldo em caixa e bancos** é o dinheiro registado nas contas financeiras; não é o lucro da empresa.
- **A receber** e **A pagar** são saldos de documentos ainda não liquidados.
- **Fluxo líquido** resume movimentos financeiros do período e exclui transferências entre contas próprias.
- **Resultado operacional** vem das receitas e despesas contabilizadas; não é igual ao saldo bancário.
- Nos relatórios contabilísticos, lançamentos em rascunho não entram nos saldos contabilizados.

## 10. Se algo parecer errado

- Antes de guardar, confirme conta, data, valor e entidade.
- Se um documento ainda estiver pendente, confira o saldo e a lista de movimentos antes de registar uma nova liquidação.
- Não duplique uma liquidação com **Entrada** ou **Saída** manual.
- Não classifique uma transferência entre contas como receita ou despesa.
- Se o lançamento já estiver contabilizado, não tente apagá-lo: avalie o estorno com o contabilista.
- Os dados e anexos da empresa são sincronizados com o Appwrite; em caso de falha de ligação, verifique o estado no rodapé da aplicação.
