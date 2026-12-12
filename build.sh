#!/usr/bin/env bash
# build.sh — сборка и запуск Redroom в Docker (Dockerfile + docker-compose.yml)
#
# Быстрый старт:
#   ./build.sh up            # собрать образы и запустить всё (app + PostgreSQL)
#   ./build.sh build         # только собрать образ приложения
#   ./build.sh logs          # логи приложения
#   ./build.sh down          # остановить контейнеры
#
# Переменные окружения:
#   APP_PORT    Порт на хосте (по умолчанию 5000); приложение внутри слушает 3000
#   IMAGE_NAME  Имя образа приложения (по умолчанию redroom-app)

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

APP_PORT="${APP_PORT:-5000}"
IMAGE_NAME="${IMAGE_NAME:-redroom-app}"
COMPOSE_FILE="docker-compose.yml"
DRY_RUN=0
NO_CACHE=0
COMPOSE_V1=0
OVERRIDE_FILE=""
COMPOSE_CMD=()

if [ -t 1 ]; then
    RED="\033[0;31m"
    GREEN="\033[0;32m"
    YELLOW="\033[1;33m"
    NC="\033[0m"
else
    RED=""
    GREEN=""
    YELLOW=""
    NC=""
fi

log_info() { echo -e "${GREEN}[INFO]${NC} $*"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_error() { echo -e "${RED}[ОШИБКА]${NC} $*" >&2; }

run_cmd() {
    if [ "$DRY_RUN" = "1" ]; then
        printf '+ %s\n' "$*"
    else
        "$@"
    fi
}

cleanup() {
    if [ -n "$OVERRIDE_FILE" ] && [ -f "$OVERRIDE_FILE" ]; then
        rm -f "$OVERRIDE_FILE"
    fi
}
trap cleanup EXIT

usage() {
    echo "Использование: ./build.sh <команда> [опции]"
    echo ""
    echo "Команды:"
    echo "  build        Собрать Docker-образ приложения"
    echo "  up           Собрать и запустить контейнеры (docker compose)"
    echo "  down         Остановить и удалить контейнеры (опция --volumes — и volume с данными)"
    echo "  restart      Перезапустить контейнеры"
    echo "  logs [svc]   Показать логи (по умолчанию — приложение)"
    echo "  ps           Статус контейнеров"
    echo "  shell        Зайти в контейнер приложения (sh)"
    echo "  env          Создать .env из .env.example, если его нет"
    echo "  help         Показать эту справку"
    echo ""
    echo "Опции:"
    echo "  --dry-run    Только печатать команды, ничего не выполнять"
    echo "  --no-cache   Не использовать кэш при сборке (для build и up)"
    echo "  -h, --help   Показать справку"
    echo ""
    echo "Переменные окружения:"
    echo "  APP_PORT     Порт на хосте (по умолчанию: 5000)"
    echo "  IMAGE_NAME   Имя образа (по умолчанию: redroom-app)"
    echo ""
    echo "Примеры:"
    echo "  ./build.sh up"
    echo "  APP_PORT=8080 ./build.sh up"
    echo "  ./build.sh build --no-cache"
    echo "  ./build.sh down --volumes"
}

check_docker() {
    if [ "$DRY_RUN" = "1" ]; then
        return 0
    fi
    if ! command -v docker >/dev/null 2>&1; then
        log_error "Docker не найден в PATH. Установите Docker: https://docs.docker.com/get-docker/"
        exit 1
    fi
    if ! docker info >/dev/null 2>&1; then
        log_error "Docker daemon недоступен. Запустите Docker (например: sudo systemctl start docker)."
        exit 1
    fi
}

detect_compose() {
    if docker compose version >/dev/null 2>&1; then
        COMPOSE_CMD=(docker compose)
        COMPOSE_V1=0
    elif command -v docker-compose >/dev/null 2>&1; then
        COMPOSE_CMD=(docker-compose)
        COMPOSE_V1=1
    elif [ "$DRY_RUN" = "1" ]; then
        COMPOSE_CMD=(docker compose)
        COMPOSE_V1=0
    else
        log_error "Docker Compose не найден (ни docker compose, ни docker-compose)."
        exit 1
    fi
}

compose() {
    run_cmd "${COMPOSE_CMD[@]}" "$@"
}

compose_with_override() {
    if [ -n "$OVERRIDE_FILE" ]; then
        run_cmd "${COMPOSE_CMD[@]}" -f "$COMPOSE_FILE" -f "$OVERRIDE_FILE" "$@"
    else
        run_cmd "${COMPOSE_CMD[@]}" -f "$COMPOSE_FILE" "$@"
    fi
}

check_project_files() {
    if [ ! -f "Dockerfile" ]; then
        log_error "Dockerfile не найден в текущей папке проекта"
        exit 1
    fi
    if [ ! -f "$COMPOSE_FILE" ]; then
        log_error "Файл $COMPOSE_FILE не найден"
        exit 1
    fi
}

# Dockerfile копирует pnpm-lock.yaml и устанавливает зависимости с --frozen-lockfile,
# поэтому lockfile обязателен. Если его нет и pnpm доступен — генерируем его.
ensure_lockfile() {
    if [ -f "pnpm-lock.yaml" ]; then
        return 0
    fi
    log_warn "pnpm-lock.yaml не найден — Dockerfile требует его для pnpm install --frozen-lockfile"
    if command -v pnpm >/dev/null 2>&1; then
        log_info "Генерирую pnpm-lock.yaml: pnpm install --lockfile-only"
        run_cmd pnpm install --lockfile-only
    elif [ "$DRY_RUN" = "1" ]; then
        printf '+ %s\n' "pnpm install --lockfile-only"
    else
        log_error "Установите pnpm и выполните pnpm install --lockfile-only, затем повторите запуск"
        exit 1
    fi
}

ensure_env() {
    if [ -f ".env" ]; then
        log_info "Файл .env найден"
    elif [ -f ".env.example" ]; then
        run_cmd cp ".env.example" ".env"
        log_warn "Создан .env из .env.example — заполните секреты (JWT_SECRET, ADMIN_SECRET_KEY и др.)"
    else
        log_warn ".env и .env.example не найдены — compose использует значения по умолчанию"
    fi
}

# Сервер слушает 3000 внутри контейнера (server/_core/index.ts), а в compose проброшен 5000:5000.
# Временный override заменяет проброс портов на APP_PORT:3000 (тег !override требует Compose >= 2.24).
make_override() {
    if [ "$COMPOSE_V1" = "1" ]; then
        log_warn "docker-compose v1: override портов не применяется; приложение слушает 3000 внутри контейнера"
        return 0
    fi
    OVERRIDE_FILE="$(mktemp)"
    printf '%s\n' 'services:' '  app:' '    ports: !override' '      - "${APP_PORT:-5000}:3000"' > "$OVERRIDE_FILE"
    log_warn "Проброс портов: ${APP_PORT}:3000 (сервер слушает 3000 внутри контейнера)"
}

cmd_build() {
    check_project_files
    ensure_lockfile
    log_info "Сборка образа ${IMAGE_NAME} ..."
    if [ "$NO_CACHE" = "1" ]; then
        run_cmd docker build --no-cache -t "$IMAGE_NAME" .
    else
        run_cmd docker build -t "$IMAGE_NAME" .
    fi
    log_info "Готово: образ $IMAGE_NAME собран"
}

cmd_up() {
    check_project_files
    ensure_lockfile
    ensure_env
    make_override
    log_info "Запуск контейнеров... приложение будет доступно на http://localhost:${APP_PORT}"
    if [ "$NO_CACHE" = "1" ]; then
        compose_with_override build --no-cache
        compose_with_override up -d
    else
        compose_with_override up -d --build
    fi
    log_info "Запущенные контейнеры:"
    compose ps
    log_info "Приложение: http://localhost:${APP_PORT}"
    log_info "Логи: ./build.sh logs | Остановка: ./build.sh down"
}

cmd_down() {
    check_project_files
    if [ "${1:-}" = "--volumes" ] || [ "${1:-}" = "-v" ]; then
        log_warn "Останавливаю контейнеры и удаляю volume с данными PostgreSQL"
        compose down --volumes
    else
        compose down
    fi
    log_info "Контейнеры остановлены"
}

cmd_logs() {
    local svc="${1:-app}"
    compose logs -f "$svc"
}

cmd_shell() {
    compose exec app sh
}

# --- Разбор аргументов ---
POSITIONAL=()
while [ "$#" -gt 0 ]; do
    case "$1" in
        --dry-run) DRY_RUN=1 ;;
        --no-cache) NO_CACHE=1 ;;
        -h|--help) usage; exit 0 ;;
        --)
            shift
            while [ "$#" -gt 0 ]; do
                POSITIONAL+=("$1")
                shift
            done
            break
            ;;
        -*)
            log_error "Неизвестная опция: $1"
            usage >&2
            exit 1
            ;;
        *) POSITIONAL+=("$1") ;;
    esac
    shift
done

COMMAND="help"
FIRST_ARG=""
if [ "${#POSITIONAL[@]}" -gt 0 ]; then
    COMMAND="${POSITIONAL[0]}"
fi
if [ "${#POSITIONAL[@]}" -gt 1 ]; then
    FIRST_ARG="${POSITIONAL[1]}"
fi

case "$COMMAND" in
    help)
        usage
        ;;
    build)
        check_docker
        cmd_build
        ;;
    up)
        check_docker
        detect_compose
        cmd_up
        ;;
    down)
        check_docker
        detect_compose
        cmd_down "$FIRST_ARG"
        ;;
    restart)
        check_docker
        detect_compose
        log_info "Перезапуск контейнеров..."
        compose restart
        ;;
    logs)
        check_docker
        detect_compose
        cmd_logs "$FIRST_ARG"
        ;;
    ps)
        check_docker
        detect_compose
        compose ps
        ;;
    shell)
        check_docker
        detect_compose
        cmd_shell
        ;;
    env)
        ensure_env
        ;;
    *)
        log_error "Неизвестная команда: $COMMAND"
        usage >&2
        exit 1
        ;;
esac
