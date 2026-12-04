#!/bin/sh
# Sobe no container odrcon-painel (porta 8091; rota https://odrcon-painel.hugodearaujo.com)
# a versão COMMITADA (git HEAD), nunca o que estiver pela metade na pasta.
# Recria só este container: bot, cloudflared e Home Assistant não são tocados.
set -e
cd "$(dirname "$0")/.."
# Só a main vai para o ar: um clone ou branch de trabalho (git worktree) usaria o mesmo nome de
# imagem e de container e trocaria a versão que está no ar.
if [ "$(git rev-parse --abbrev-ref HEAD)" != main ]; then
  echo "Recusado: só a branch main sobe para o ar (esta é $(git rev-parse --abbrev-ref HEAD))."
  exit 1
fi
[ -f .env ] || { echo "Falta o .env (copie de .env.example)"; exit 1; }
VITE_VERSAO="$(git rev-parse --short HEAD) · $(date '+%d/%m %H:%M')"
echo "Construindo a versão ${VITE_VERSAO}"
git archive --format=tar HEAD | docker build -t odrcon-painel:latest --build-arg VITE_VERSAO="$VITE_VERSAO" -
docker compose up -d
