# Inscrição automática no portal administrativo

Admin → Eventos → selecione um evento → Inscrição automática.
O painel usa a sessão administrativa existente. Permite consultar estado,
participantes e jogadores processados; ativar com confirmação explícita de evento
gratuito, apenas virtual e sem aceite adicional; e desativar preservando inscrições.
O botão Atualizar consulta os contadores, sem polling.

A API continua responsável por autorização Admin, restrições, janela do evento,
processamento em lotes e prevenção de duplicações/reinscrição após saída.
O painel nunca inscreve pessoas diretamente, concede medalhas ou altera progresso.
Processados inclui participações preexistentes e saídas; não é total de novos inscritos.
Falhas de leitura/gravação bloqueiam novas alterações até atualizar o estado.
É possível desativar um evento habilitado mesmo se ele se tornar incompatível.

Dependência: mythstride-api PR #246 e migração validada primeiro.
GET /api/event-auto-enrollment/{id}; PUT com { enabled, confirmFreeVirtualEvent }.
O app Flutter mantém apenas o aviso ao jogador, no PR #368.

Validação: node --test tests/event-auto-enrollment.test.mjs tests/admin-event-support.test.mjs.
Testar também com conta Admin: estado inicial, evento futuro, restrições,
cancelamento da confirmação, ativação, desativação e recuperação após erro.
Nenhum evento real foi ativado nesta alteração.
