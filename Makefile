.PHONY: setup test test-watch coverage lint typecheck format audit check build run docker

setup:
	npm ci

test:
	npm test

test-watch:
	npm run test:watch

coverage:
	npm run coverage

lint:
	npm run lint

typecheck:
	npm run typecheck

format:
	npm run format

audit:
	npm run audit

check:
	npm run check

build:
	npm run build

run:
	npx concurrently -n server,client "npm run dev -w server" "npm run dev -w client"

docker:
	docker compose up --build
