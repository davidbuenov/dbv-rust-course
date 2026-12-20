#!/bin/sh
# Actualiza dbv-specs-ops/ con `git subtree pull` y quita lo que es solo del repositorio del framework.
# Lo usa .github/workflows/sync-dbv-specs-ops.yml; a mano: sh scripts/sync-dbv-specs-ops.sh [url] [rama]
# Necesita un árbol de trabajo limpio. No sube nada.
set -eu
URL="${1:-https://github.com/davidbuenov/dbv-specs-ops.git}"
REF="${2:-master}"
# Historial, memoria y tests del framework: aquí se confundirían con los del starter.
OWN="dbv-specs-ops/tasks dbv-specs-ops/tests dbv-specs-ops/memory.archive.md"

cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain)" ]; then
  echo "Hay cambios sin guardar: haz commit o stash antes de sincronizar." >&2
  exit 1
fi
git config merge.ours.driver true # lo necesitan las reglas merge=ours de .gitattributes
BEFORE=$(git rev-parse HEAD)

status=0
git subtree pull --prefix=dbv-specs-ops "$URL" "$REF" --squash -m "chore: sync dbv-specs-ops framework" || status=$?
MERGING=$(git rev-parse -q --verify MERGE_HEAD || true)
if [ "$status" -ne 0 ] && [ -z "$MERGING" ]; then
  exit "$status" # sin red u otro error: no hay merge que terminar
fi
# Sin cambios en el framework no se toca nada. Si los hay, git recrea estas rutas o choca al haberlas borrado.
if [ -n "$MERGING" ] || [ "$(git rev-parse HEAD)" != "$BEFORE" ]; then
  for path in $OWN; do
    git rm -rqf --ignore-unmatch "$path"
    # Si el starter ya tenía su propio fichero con ese nombre, vuelve tal como estaba.
    if git cat-file -e "$BEFORE:$path" 2>/dev/null; then
      git checkout -q "$BEFORE" -- "$path"
    fi
  done
fi
if [ -n "$(git ls-files --unmerged)" ]; then
  echo "Quedan conflictos por resolver a mano:" >&2
  git diff --name-only --diff-filter=U >&2
  exit 1
fi
if [ -n "$MERGING" ]; then
  git commit -q --no-edit
elif ! git diff --cached --quiet; then
  git commit -q -m "chore: quitar los ficheros propios del repositorio de dbv-specs-ops"
fi
