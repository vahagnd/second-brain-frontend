# ===================================================================
# Docker
# ===================================================================

start:
	docker compose up --build

stop:
	docker compose down

restart: stop start

start-daemon:
	docker compose up -d --build

# ===================================================================
# Development
# ===================================================================

project-init: npm install
