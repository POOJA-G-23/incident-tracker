# Incident tracker

[![CI](https://github.com/REPLACE_WITH_GITHUB_USERNAME/incident-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/REPLACE_WITH_GITHUB_USERNAME/incident-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A small MERN app for logging, triaging and resolving incidents. Work in progress.

## Quick start

```bash
nvm use
make setup
cp .env.example .env
make run
```

Requires Node 22 and a local MongoDB.

## Development workflow

Spec-driven (OpenSpec in `openspec/`) and test-driven. See `CLAUDE.md` and `docs/`.
