# Architecture

```mermaid
flowchart LR
  Browser[React client] -->|/api| API[Express server]
  API --> DB[(MongoDB)]
```

Server layers: domain, application, infrastructure, interface. Details are added per change.
