#!/usr/bin/env bash
#
# MiTurno — entorno de desarrollo local.
#
#   ./scripts/dev.sh start     levanta DB + backend + frontend
#   ./scripts/dev.sh stop      detiene backend y frontend (la DB sigue arriba)
#   ./scripts/dev.sh restart   reinicia backend y frontend
#   ./scripts/dev.sh status    muestra el estado de los servicios
#
# Variables de entorno opcionales:
#   CONTAINER_RUNTIME  podman|docker      (autodetectado si se omite)
#   DB_CONTAINER       miturno-db
#   DB_IMAGE           postgres:16-alpine
#   DB_PORT            5432
#   DB_VOLUME          miturno_pgdata
#   BACKEND_PORT       3000
#   FRONTEND_PORT      5173
#   SKIP_DB_SETUP      1 para omitir DB, migraciones, seed y build
#
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/vue-project"
RUN_DIR="$ROOT_DIR/.dev-run"

DB_CONTAINER="${DB_CONTAINER:-miturno-db}"
DB_IMAGE="${DB_IMAGE:-postgres:16-alpine}"
DB_PORT="${DB_PORT:-5432}"
DB_VOLUME="${DB_VOLUME:-miturno_pgdata}"
BACKEND_PORT="${BACKEND_PORT:-3000}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
SKIP_DB_SETUP="${SKIP_DB_SETUP:-0}"

DB_USER="${POSTGRES_USER:-miturno}"
DB_PASSWORD="${POSTGRES_PASSWORD:-}"
if [[ -z "$DB_PASSWORD" ]]; then
  DB_PASSWORD="$(openssl rand -hex 16 2>/dev/null || head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n')"
fi
DB_NAME="${POSTGRES_DB:-miturno}"

log()  { printf '\033[1;34m[dev]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[warn]\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m[error]\033[0m %s\n' "$*" >&2; exit 1; }

detect_runtime() {
  if [[ -n "${CONTAINER_RUNTIME:-}" ]]; then
    printf '%s' "$CONTAINER_RUNTIME"
    return 0
  fi
  if command -v podman >/dev/null 2>&1; then printf 'podman'; return 0; fi
  if command -v docker >/dev/null 2>&1; then printf 'docker'; return 0; fi
  return 1
}

RT="$(detect_runtime)" || fail "No se encontró podman ni docker. Define CONTAINER_RUNTIME."

mkdir -p "$RUN_DIR"

db_exists()  { "$RT" inspect "$DB_CONTAINER" >/dev/null 2>&1; }
db_running() { "$RT" ps --format '{{.Names}}' 2>/dev/null | grep -qx "$DB_CONTAINER"; }

container_env() {
  "$RT" inspect "$DB_CONTAINER" --format '{{range .Config.Env}}{{println .}}{{end}}' 2>/dev/null \
    | grep -E "^$1=" | head -n1 | cut -d= -f2-
}

port_in_use() {
  ss -ltn 2>/dev/null | awk '{print $4}' | grep -qE "[:.]$1$"
}

pid_alive() {
  [[ -f "$1" ]] && kill -0 "$(cat "$1")" 2>/dev/null
}

ensure_node_modules() {
  local dir="$1"
  if [[ ! -d "$dir/node_modules" ]]; then
    log "Instalando dependencias en $(basename "$dir") (npm ci)..."
    ( cd "$dir" && npm ci )
  fi
}

ensure_db() {
  if db_exists; then
    if db_running; then
      log "Contenedor DB '$DB_CONTAINER' ya está en ejecución."
    else
      log "Arrancando contenedor DB '$DB_CONTAINER'..."
      "$RT" start "$DB_CONTAINER" >/dev/null
    fi
  else
    log "Creando contenedor DB '$DB_CONTAINER' ($DB_IMAGE)..."
    "$RT" run -d --name "$DB_CONTAINER" \
      -e POSTGRES_USER="$DB_USER" \
      -e POSTGRES_PASSWORD="$DB_PASSWORD" \
      -e POSTGRES_DB="$DB_NAME" \
      -p "$DB_PORT:5432" \
      -v "$DB_VOLUME:/var/lib/postgresql/data" \
      --restart unless-stopped \
      "$DB_IMAGE" >/dev/null
  fi

  log "Esperando a PostgreSQL en localhost:$DB_PORT..."
  local i
  for i in $(seq 1 30); do
    if "$RT" exec "$DB_CONTAINER" pg_isready -U "$DB_USER" -d "$DB_NAME" >/dev/null 2>&1; then
      log "PostgreSQL listo."
      return 0
    fi
    sleep 1
  done
  fail "PostgreSQL no respondió a tiempo."
}

ensure_backend_env() {
  local env_file="$BACKEND_DIR/.env"
  if [[ -f "$env_file" ]]; then
    log "backend/.env ya existe; no se modifica."
    return 0
  fi

  local c_user c_pass c_db jwt
  c_user="$(container_env POSTGRES_USER)"; c_user="${c_user:-$DB_USER}"
  c_pass="$(container_env POSTGRES_PASSWORD)"; c_pass="${c_pass:-$DB_PASSWORD}"
  c_db="$(container_env POSTGRES_DB)"; c_db="${c_db:-$DB_NAME}"
  jwt="$(openssl rand -hex 32 2>/dev/null || head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"

  log "Creando backend/.env reutilizando credenciales de '$DB_CONTAINER'..."
  cat > "$env_file" <<EOF
NODE_ENV=development
PORT=$BACKEND_PORT
POSTGRES_USER=$c_user
POSTGRES_PASSWORD=$c_pass
POSTGRES_DB=$c_db
DATABASE_URL=postgresql://$c_user:$c_pass@localhost:$DB_PORT/$c_db?schema=public
JWT_SECRET=$jwt
JWT_EXPIRES_IN=1h
CORS_ORIGIN=http://localhost:$FRONTEND_PORT
SEED_ADMIN_USERNAME=
SEED_ADMIN_PASSWORD=
EOF
  chmod 600 "$env_file"
}

prepare_backend() {
  ensure_node_modules "$BACKEND_DIR"
  log "Generando cliente Prisma..."
  ( cd "$BACKEND_DIR" && npx prisma generate )
  log "Aplicando migraciones..."
  ( cd "$BACKEND_DIR" && npx prisma migrate deploy )
  log "Ejecutando seed..."
  ( cd "$BACKEND_DIR" && npx prisma db seed ) || warn "El seed falló; se continúa."
  # Nest con incremental=true + deleteOutDir=true puede dejar dist vacío si el
  # tsbuildinfo está desactualizado ("Cannot find module dist/main").
  log "Limpiando artefactos de build..."
  rm -rf "$BACKEND_DIR/dist" "$BACKEND_DIR/tsconfig.build.tsbuildinfo"
  log "Compilando backend (puede tardar unos minutos)..."
  ( cd "$BACKEND_DIR" && npm run build )
}

start_backend() {
  local pid_file="$RUN_DIR/backend.pid" log_file="$RUN_DIR/backend.log"
  if pid_alive "$pid_file"; then
    log "Backend ya está corriendo (PID $(cat "$pid_file"))."
    return 0
  fi
  [[ -f "$BACKEND_DIR/dist/main.js" ]] || fail "Falta dist/main.js; ejecuta 'start' sin SKIP_DB_SETUP."
  if port_in_use "$BACKEND_PORT"; then
    warn "El puerto $BACKEND_PORT ya está ocupado; el backend podría fallar al arrancar."
  fi
  log "Arrancando backend en :$BACKEND_PORT..."
  setsid bash -c "cd '$BACKEND_DIR' && exec node dist/main.js" \
    >"$log_file" 2>&1 < /dev/null &
  echo $! > "$pid_file"
}

start_frontend() {
  local pid_file="$RUN_DIR/frontend.pid" log_file="$RUN_DIR/frontend.log"
  if pid_alive "$pid_file"; then
    log "Frontend ya está corriendo (PID $(cat "$pid_file"))."
    return 0
  fi
  ensure_node_modules "$FRONTEND_DIR"
  if port_in_use "$FRONTEND_PORT"; then
    warn "El puerto $FRONTEND_PORT ya está ocupado; el frontend podría fallar al arrancar."
  fi
  log "Arrancando frontend en :$FRONTEND_PORT..."
  setsid bash -c "cd '$FRONTEND_DIR' && exec npm run dev -- --port $FRONTEND_PORT --strictPort" \
    >"$log_file" 2>&1 < /dev/null &
  echo $! > "$pid_file"
}

stop_pidfile() {
  local pid_file="$1" name="$2"
  if [[ ! -f "$pid_file" ]]; then
    log "$name no tiene PID registrado."
    return 0
  fi
  local pid
  pid="$(cat "$pid_file")"
  if kill -0 "$pid" 2>/dev/null; then
    log "Deteniendo $name (PID $pid)..."
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
    local i
    for i in $(seq 1 20); do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.5
    done
    if kill -0 "$pid" 2>/dev/null; then
      warn "$name no terminó; forzando."
      kill -KILL -- "-$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null || true
    fi
  else
    log "$name no estaba corriendo."
  fi
  rm -f "$pid_file"
}

show_status() {
  local code
  echo "Runtime: $RT"
  if db_running; then
    echo "DB:       $DB_CONTAINER arriba (localhost:$DB_PORT)"
  else
    echo "DB:       detenida"
  fi
  if pid_alive "$RUN_DIR/backend.pid"; then
    code="$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$BACKEND_PORT/api/docs" 2>/dev/null || true)"
    echo "Backend:  arriba (PID $(cat "$RUN_DIR/backend.pid"), HTTP ${code:-?}) http://localhost:$BACKEND_PORT/api/v1"
  else
    echo "Backend:  detenido"
  fi
  if pid_alive "$RUN_DIR/frontend.pid"; then
    code="$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$FRONTEND_PORT/" 2>/dev/null || true)"
    echo "Frontend: arriba (PID $(cat "$RUN_DIR/frontend.pid"), HTTP ${code:-?}) http://localhost:$FRONTEND_PORT"
  else
    echo "Frontend: detenido"
  fi
}

cmd_start() {
  if [[ "$SKIP_DB_SETUP" == "1" ]]; then
    log "SKIP_DB_SETUP=1: se omite DB, migraciones, seed y build."
  else
    ensure_db
    ensure_backend_env
    prepare_backend
  fi
  start_backend
  start_frontend
  sleep 2
  show_status
  log "Logs en $RUN_DIR/"
}

cmd_stop() {
  stop_pidfile "$RUN_DIR/backend.pid" "backend"
  stop_pidfile "$RUN_DIR/frontend.pid" "frontend"
  log "Servicios detenidos (la DB '$DB_CONTAINER' sigue arriba)."
}

cmd_restart() {
  stop_pidfile "$RUN_DIR/backend.pid" "backend"
  stop_pidfile "$RUN_DIR/frontend.pid" "frontend"
  start_backend
  start_frontend
  sleep 2
  show_status
}

case "${1:-}" in
  start)   cmd_start ;;
  stop)    cmd_stop ;;
  restart) cmd_restart ;;
  status)  show_status ;;
  *)
    echo "Uso: $0 {start|stop|restart|status}"
    exit 1
    ;;
esac
