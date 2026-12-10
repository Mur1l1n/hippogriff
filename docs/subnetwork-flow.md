# Fluxo de planejamento e sub-redes

```mermaid
flowchart TD
    A[Usuário abre /calculations] --> B[Informa IPv4]
    B --> C{Entrada CIDR/máscara ou hosts?}
    C -->|CIDR/máscara| D[Validar IPv4 e prefixo]
    C -->|Hosts| E[Encontrar CIDR mínimo]
    D --> F[Calcular rede, broadcast, máscaras e hosts]
    E --> F
    F --> G[Informar VLANs e quantidade de hosts]
    G --> H{Dados válidos e VLANs únicas?}
    H -->|Não| I[Exibir erro]
    H -->|Sim| J[Ordenar requisitos por quantidade de hosts]
    J --> K[Alocar em VLSM dentro da rede-base]
    K --> L{Rede-base comporta todas as alocações?}
    L -->|Não| I
    L -->|Sim| M[Exibir mapa e resultados]
    M --> N{Usuário autenticado?}
    N -->|Não| O[Abrir autenticação]
    N -->|Sim| P[POST /api/subnetworks]
    P --> Q[(SQLite)]
```

## Atualização e exclusão

```mermaid
sequenceDiagram
    actor U as Usuário
    participant F as Página Sub-redes
    participant A as API
    participant D as SQLite

    U->>F: Editar plano
    F->>F: Recalcula rede e VLSM
    F->>A: PATCH /api/subnetworks/:id
    A->>A: Valida usuário proprietário
    A->>D: UPDATE com ownerId
    D-->>A: Registro atualizado
    A-->>F: 200

    U->>F: Excluir plano
    F->>A: DELETE /api/subnetworks/:id
    A->>A: Valida usuário proprietário
    A->>D: DELETE com ownerId
    D-->>A: Resultado
    A-->>F: 204
    F->>A: GET /api/subnetworks
    A-->>F: Lista atualizada
