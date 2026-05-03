start:
	GIT_VERSION=$(shell git describe --tags --always) \
	docker compose up --build

stop:
	docker compose down

restart: stop start

start-daemon:
	GIT_VERSION=$(shell git describe --tags --always) \
	docker compose up -d --build
