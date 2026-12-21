// Cópia da Edge Function `bonk-ranking` (projeto beee-bonk-ranking). Veja o log de desenvolvimento.
// Confirma o jogador perguntando ao VibeJam (GET https://vibejam.dev/api/sdk/me com o token do SDK)
// e só então chama bonk_iniciar_partida / bonk_enviar_pontuacao com a service_role (nunca sai do servidor).
// verify_jwt=false de propósito: a autenticação é o token do VibeJam.
// Ações: { acao: 'iniciar' } -> { sessao }  |  { acao: 'enviar', sessao, salvos, bonks, tempo, territorio, dificuldade }.
// O código completo está no Supabase (get_edge_function) e deve ser mantido igual a este resumo.
