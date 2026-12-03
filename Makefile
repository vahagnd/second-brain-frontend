start-daemon:
	GIT_VERSION=$(shell git describe --tags --always) \
	docker compose up --build -d

stop:
	docker compose down

restart: stop start-daemon

# Serves src/ straight from disk on http://localhost:4200, so an edit shows on the next reload.
# Stop the compose container first (make stop): both use port 4200. Needs the backend running.
dev:
	docker run --rm --name second-brain-frontend-dev \
		--network second_brain_network -p 4200:80 \
		-e GIT_VERSION=$(shell git describe --tags --always)-dev \
		-v "$(CURDIR)/src:/usr/share/nginx/html:ro" \
		-v "$(CURDIR)/nginx.conf:/etc/nginx/templates/default.conf.template:ro" \
		nginx:alpine

.PHONY: start-daemon stop restart dev
