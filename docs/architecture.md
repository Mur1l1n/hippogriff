# Arquitetura

## Visão geral

```mermaid
flowchart LR
    Browser[Browser React] -->|Rotas web| React[React Router]
    React --> Components[Calculadora e Workspace]
    Components -->|HTTP JSON /api| Express[Express 5]
    Components -->|Consultas autenticadas| Workspace[Workspace de roteadores]
    Workspace -->|Comandos permitidos| Express
    Express --> Middleware[Validação + Sessão]
    Middleware --> Controllers[Controllers]
    Controllers --> Services[Services]
    Services --> Models[Models Prisma]
    Models --> SQLite[(SQLite)]

    subgraph Frontend
        React
        Components
    end

    subgraph Backend
        Express
        Middleware
        Controllers
        Services
        Models
    end
```

## Dependências principais

| Camada | Responsabilidade |
|---|---|
| React Router | Endereça telas como `/calculations` e `/subnetworks`. |
| `http.js` | Adiciona `/api`, envia cookies e trata respostas JSON e erros. |
| Workspace | Lista o roteador laboratorial e executa consultas SSH de leitura aprovadas. |
| Express | Expõe os endpoints REST em `/api`. |
| Middleware | Valida credenciais, corpos de sub-redes e sessão. |
| Controllers | Converte requisições em respostas HTTP. |
| Services | Implementa cadastro, login, logout e regras de sub-redes. |
| Models | Executa operações Prisma no SQLite. |

## Organização em camadas

```mermaid
flowchart TB
    A[Route] --> B[Middleware]
    B --> C[Controller]
    C --> D[Service]
    D --> E[Model]
    E --> F[(Prisma / SQLite)]
```

A API possui tratamento centralizado para JSON inválido, JSON acima de 256 KB, recursos inexistentes, conflitos e erros internos.

## Fluxo de persistência de uma sub-rede

```mermaid
sequenceDiagram
    actor U as Usuário
    participant F as React
    participant A as API Express
    participant S as Sessão
    participant P as Prisma
    participant D as SQLite

    U->>F: Calcula rede e VLANs
    F->>F: Mantém basePlan, requisitos e alocações no estado React
    U->>F: Informa nome e solicita salvar
    F->>A: POST /api/subnetworks + cookie de sessão
    A->>S: Valida token do cookie
    S->>P: Busca Session pelo hash e inclui User
    P->>D: Consulta e valida sessão
    D-->>P: Sessão válida
    P-->>S: Usuário autenticado
    S-->>A: request.user
    A->>A: Valida e normaliza o corpo
    A->>P: Cria Subnetwork vinculada ao userId
    P->>D: INSERT
    D-->>P: Registro criado
    P-->>A: Subnetwork
    A-->>F: 201 + objeto JSON
    F->>A: GET /api/subnetworks
    A-->>F: Lista atualizada
```

O estado do navegador não persiste automaticamente os cálculos. O que é salvo no banco é o objeto enviado ao criar ou atualizar uma sub-rede.
