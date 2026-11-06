#!/bin/sh
# Sobe a versão atual do painel no container odrcon-painel (porta 8091 do Mac,
# rota https://odrcon-painel.hugodearaujo.com). Recria só este container.
set -e
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "Falta o .env (copie de .env.example)"; exit 1; }
sujo=""; git diff --quiet HEAD -- api web || sujo="+"
VITE_VERSAO="$(git rev-parse --short HEAD)${sujo} · $(date '+%d/%m %H:%M')"
export VITE_VERSAO
echo "Subindo a versão ${VITE_VERSAO}"
docker compose up -d --build
