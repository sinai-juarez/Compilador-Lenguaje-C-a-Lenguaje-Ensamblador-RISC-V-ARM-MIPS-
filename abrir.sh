#!/usr/bin/env bash
# Abre la página en el navegador con un servidor local (abierta como archivo, el navegador bloquea el compilador).
# Uso: ./abrir.sh [puerto]    · Ctrl+C para detener el servidor.
# Si el puerto está ocupado (por ejemplo, por el servidor de otra versión), usa el siguiente libre.
cd "$(dirname "$0")/docs" || exit 1
PUERTO="${1:-8002}"
libre() { ! (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
while ! libre "$PUERTO"; do
  echo "El puerto $PUERTO está ocupado; pruebo con el $((PUERTO + 1))…"
  PUERTO=$((PUERTO + 1))
done
URL="http://localhost:${PUERTO}/"
echo "Sirviendo $(pwd)"
echo "Abre: ${URL}   (Ctrl+C para detener)"
if command -v open >/dev/null 2>&1 && [ "$(uname)" = "Darwin" ]; then
  ABRIR=open            # macOS
else
  ABRIR=xdg-open        # Linux
fi
( sleep 1; "$ABRIR" "$URL" >/dev/null 2>&1 ) &
exec python3 -m http.server "$PUERTO" --bind 127.0.0.1
