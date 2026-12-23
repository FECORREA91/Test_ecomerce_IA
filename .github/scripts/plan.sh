#!/usr/bin/env bash
# Calcula la matriz de ejecucion segun el evento y los inputs de workflow_dispatch.
# Entradas por entorno (nunca interpoladas en el YAML): EVENT, REF, IN_BROWSERS, IN_GREP,
# IN_SHARDS, IN_BASE_URL, IN_INCLUDE_API, IN_PUBLISH. Salidas: $GITHUB_OUTPUT.
set -euo pipefail

out="${GITHUB_OUTPUT:-/dev/stdout}"
event="${EVENT:?}"
ref="${REF:-}"

browsers='chromium firefox webkit'
shards=2
grep=''
run_api=true
publish=false
pass_empty=''
strict=false

case "$event" in
  pull_request)
    # Feedback rapido: smoke en chromium, sin sharding.
    browsers='chromium'
    shards=1
    grep='@smoke'
    ;;
  workflow_dispatch)
    case "${IN_BROWSERS:-all}" in
      all) ;;
      chromium | firefox | webkit) browsers="$IN_BROWSERS" ;;
      *) echo "browsers invalido: ${IN_BROWSERS}" >&2; exit 1 ;;
    esac
    case "${IN_SHARDS:-2}" in
      1 | 2 | 4) shards="${IN_SHARDS:-2}" ;;
      *) echo "shards invalido: ${IN_SHARDS}" >&2; exit 1 ;;
    esac
    grep="${IN_GREP:-}"
    run_api="${IN_INCLUDE_API:-true}"
    [ "${IN_PUBLISH:-false}" = "true" ] && publish=true
    # Un filtro manual puede dejar shards o proyectos sin tests: no es un fallo.
    pass_empty=true
    if [ -n "${IN_BASE_URL:-}" ] && ! [[ "$IN_BASE_URL" =~ ^https?://[^[:space:]]+$ ]]; then
      echo "base_url debe ser una URL http(s) sin espacios" >&2
      exit 1
    fi
    ;;
  push | schedule) strict=true ;; # suite completa: 3 navegadores x 2 shards; ninguna celda ni el job api pueden quedar vacios
  *) echo "evento no soportado: $event" >&2; exit 1 ;;
esac

if [ "$event" = "push" ] && [ "$ref" = "refs/heads/main" ]; then
  publish=true
fi

# Una linea por salida: un salto de linea en grep inyectaria otras salidas.
if [[ "$grep" == *[[:cntrl:]]* ]]; then
  echo "grep no puede contener caracteres de control" >&2
  exit 1
fi

items=''
for p in $browsers; do
  for s in $(seq 1 "$shards"); do
    items="${items:+$items,}{\"project\":\"$p\",\"shard\":\"$s/$shards\",\"id\":\"$p-$s\"}"
  done
done

{
  echo "matrix={\"include\":[$items]}"
  echo "grep=$grep"
  echo "run_api=$run_api"
  echo "publish=$publish"
  echo "pass_empty=$pass_empty"
  echo "strict=$strict"
  echo "api_pass_empty=$([ "$strict" = true ] && echo '' || echo true)"
} >> "$out"
