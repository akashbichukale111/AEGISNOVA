.PHONY: dev test build docker-up docker-down api-dev

dev:
	npm run dev

api-dev:
	uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000

test:
	npm test

build:
	npm run build

docker-up:
	docker compose -f docker/docker-compose.yml up --build -d

docker-down:
	docker compose -f docker/docker-compose.yml down
