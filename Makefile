start-daemon:
	GIT_VERSION=$(shell git describe --tags --always) \
	docker compose up --build -d

stop:
	docker compose down

restart: stop start-daemon
