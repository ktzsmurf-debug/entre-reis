# Entre Reis 15.0 — beta de publicação

Clube de xadrez em português, interface branca/azul, com contas, salas privadas, matchmaking, Elo por modalidade, amigos, mensagens, desafios, bots, revisão e personalização. Esta versão ainda não está publicada. Foi preparada para uma única instância Railway com volume persistente.

## Rodar no PC (opcional)

Instale Node.js 22 LTS. Abra um terminal nesta pasta e execute `npm start`. Abra http://localhost:3000. Não há dependências npm adicionais. Para executar os testes, use `npm test`. O bot local funciona sem instalar Stockfish. Para o motor real em ambiente local, instale o binário Stockfish e defina STOCKFISH_PATH com seu caminho. A imagem Docker instala o motor automaticamente.

## Publicar no Railway

1. Crie um repositório GitHub, preferencialmente privado, chamado `entre-reis`.
2. Envie o conteúdo desta pasta (não o ZIP fechado). Na raiz do repositório devem ficar `Dockerfile`, `railway.toml`, `package.json`, `server.js` e a pasta `public/`. Inclua os arquivos ocultos de configuração. Não envie `.env`, `data/` ou backups.
3. Conecte GitHub ao Railway e autorize acesso ao repositório. Crie um serviço a partir dele. O Railway pode cobrar por uso, armazenamento e backups; confirme seu plano e limites antes de criar recursos.
4. **Antes de criar contas reais:** monte um volume persistente em `/data`; defina `DATA_DIR=/data` e mantenha apenas uma réplica. O Dockerfile instala Stockfish e configura `STOCKFISH_PATH=/usr/games/stockfish`. O serviço escuta a porta `PORT` fornecida pelo Railway.
5. Gere um domínio público HTTPS nas configurações de rede. A configuração `railway.toml` define o healthcheck `/health`. A resposta informa se o processo está acessível e se os recursos estão configurados; não prova que o volume ou serviços externos funcionam. Verifique logs, execute partidas de teste e confira persistência após reiniciar.
6. Para contas reais, configure backups privados do volume. O comando `node backup.js DIRETORIO_PRIVADO` copia arquivos JSON se a aplicação estiver parada, para consistência. O armazenamento é simples, para uma instância, não um banco de dados distribuído. Não exponha os arquivos de dados. Partidas em curso são gravadas; os relógios não descontam tempo enquanto o servidor está desligado. Salas inativas por 24 horas são removidas; o histórico de partidas concluídas é mantido.

### Recuperação de senha e confirmação de e-mail

Crie uma conta no Resend e configure um remetente autorizado (normalmente um domínio verificado para enviar a terceiros). No Railway, configure `RESEND_API_KEY` e `MAIL_FROM`. Não coloque a chave no GitHub nem compartilhe senhas. O envio de código já está no código; sem essas variáveis, não há entrega real. Teste com dois endereços antes de depender da recuperação. O teste automatizado usa provedor simulado. O código de uso único expira em 30 minutos; 2FA, quando ativo, continua obrigatório na recuperação.

### Voz

O chat usa WebRTC, com microfone opcional, mute e áudio ponto a ponto, sem gravação pela aplicação. HTTPS e permissão do navegador são obrigatórios fora de localhost. O servidor sinaliza conexão e usa STUN por padrão. Para redes restritivas, configure um serviço TURN compatível com credenciais REST (por exemplo, coturn com `use-auth-secret`), usando `TURN_URLS` e `TURN_SECRET`. O servidor entrega credenciais temporárias apenas a participantes autenticados de uma sala. Configure TURN em serviço apropriado, não apenas no servidor HTTP. Pode haver custos de tráfego. Teste áudio em dois dispositivos e redes distintas; a sinalização foi testada, não a mídia real.

## O que mudou na 15.0

- Lobby com quatro atalhos: online, amigo, bot e treino. Perfil ampliado com banner, ratings separados, histórico, conquistas e gráfico reconstruído a partir das últimas partidas registradas. Fotos de perfil limitadas ao tamanho da área do avatar.
- Dez níveis de bot com motor local em Web Worker e busca com orçamento limitado. Quando conectado à conta e Stockfish disponível, usa Stockfish com Skill Level de 0 a 20 e tempo de busca crescente. Dificuldades não foram calibradas contra ratings humanos; nível 10 significa configuração mais forte desta versão, não força ilimitada. Partidas de treino não alteram Elo. O bot joga de pretas.
- Revisão usa Stockfish tanto no fim da partida quanto no histórico, quando disponível. Análise por tarefa e consulta de progresso evita depender de uma única requisição HTTP longa. Fallback para o motor básico local. Limites de 500 meios-lances, duas tarefas simultâneas e tempo de busca de 100 ms por avaliação. Classificação e precisão são estimativas próprias; não equivalem à metodologia Chess.com. Seções de abertura italiana, siciliana, London, gambito da dama e Ruy López para explorar posições; não são cursos completos.
- Persistência por arquivos JSON com escrita atômica individual e configuração de volume, backups manuais e healthcheck. Salas gravadas a cada ação e periodicamente durante consultas, com recuperação após reinício.
- Cabeçalhos de segurança (CSP, anti-iframe, política de permissões), limites adicionais de ações, tamanho de sinalização e regra básica de proteção contra farming: após oito partidas ranqueadas com o mesmo par em uma hora, partidas muito curtas (menos de 12 meios-lances) não alteram rating. Não é um sistema de detecção de motores/trapaça. Tokens de sessão ainda usam armazenamento do navegador e dados sensíveis exigem proteção do volume; não há auditoria independente nem transações entre todos os arquivos. Beta para poucos usuários, não serviço de grande escala.
- Chat de voz com opção TURN temporária, expiração de presença e renegociação após mudança de estado. Reconexão por polling e aviso de rede; sala pode ser recuperada pelo código com a mesma conta. Arraste sem ampliação e animações/sons anteriores mantidos.
- Recursos anteriores: 1.177 problemas predominantemente de mate sintético, quatro estilos de peças PNG, onze temas de tabuleiro, modo escuro/foco, setas, premoves por clique, captura animada, rei com sombra vermelha em xeque e # preto no mate, PGN, revanche, ranking, amigos, 2FA, alterações de conta, exclusão e recuperação por e-mail.

## Testes e limitações

`npm test` passou em ambiente local: regras, autenticação, persistência, Elo, ranking, perfis, amizades, problemas, recuperação de senha com e-mail simulado, TOTP, sinalização e autorização TURN, dez níveis de bot local com resposta legal, cabeçalhos e rotas. Sintaxe JS verificada. O binário Stockfish não está instalado no ambiente de desenvolvimento; o Dockerfile e a comunicação UCI estão preparados, mas precisam ser validados com o binário real. O navegador bloqueou a abertura do servidor local, então a interface nova, animações e áudio real ainda precisam de teste visual. Não houve publicação nem envio de e-mail real. Torneios automatizados, antitrapaça avançado, notificações push e novos conjuntos de peças continuam pendentes. Não abra para público amplo antes de revisar privacidade, moderação, abuso, custos, backups e segurança.
