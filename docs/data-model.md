# Dados persistidos

## Banco utilizado

A aplicação usa SQLite com Prisma. No desenvolvimento, o banco fica em `backend/prisma/dev.db`; no Docker, em `/data/hippogriff.db` dentro do volume `hippogriff-data`.

## Diagrama entidade-relacionamento

```mermaid
erDiagram
    USER ||--o{ SESSION : possui
    USER ||--o{ SUBNETWORK : cria

    USER {
        string id PK
        string name
        string email UK
        string passwordHash
        datetime createdAt
    }

    SESSION {
        string id PK
        string tokenHash UK
        string userId FK
        datetime expiresAt
        datetime createdAt
    }

    SUBNETWORK {
        string id PK
        string userId FK
        string name
        string ipv4
        int cidr
        int requiredHosts
        json result
        json requirements
        json allocations
        datetime createdAt
        datetime updatedAt
    }
```

Exclusão em cascata: remover um `User` também remove suas `Session` e `Subnetwork`.

## Entidades

### User

| Campo | Tipo | Persistido | Uso |
|---|---|---|---|
| `id` | texto | Sim | Identificador cuid. |
| `name` | texto | Sim | Nome público da conta. |
| `email` | texto | Sim | Identificador único, normalizado para minúsculas no backend. |
| `passwordHash` | texto | Sim | Hash scrypt da senha; nunca salva a senha original. |
| `createdAt` | data/hora | Sim | Data de criação da conta. |

Formato do hash: `scrypt$N$r$p$salt$derivedKey`.

### Session

| Campo | Tipo | Persistido | Uso |
|---|---|---|---|
| `id` | texto | Sim | Identificador da sessão. |
| `tokenHash` | texto | Sim | SHA-256 do token enviado no cookie; único. |
| `userId` | texto | Sim | Conta à qual a sessão pertence. |
| `expiresAt` | data/hora | Sim | Expiração, normalmente 7 dias após criação. |
| `createdAt` | data/hora | Sim | Data de criação da sessão. |

Uma sessão expirada é removida automaticamente ao ser consultada por `/api/auth/me` ou por uma rota protegida.

### Subnetwork

| Campo | Tipo | Persistido | Uso |
|---|---|---|---|
| `id` | texto | Sim | Identificador cuid do planejamento. |
| `userId` | texto | Sim | Proprietário do planejamento. |
| `name` | texto | Sim | Nome escolhido pelo usuário, máximo 120 caracteres. |
| `ipv4` | texto | Sim | IPv4 base usado pelo planejamento. |
| `cidr` | inteiro | Sim | Prefixo CIDR de 0 a 32. |
| `requiredHosts` | inteiro | Sim | Quantidade de hosts informada para a rede-base. |
| `result` | objeto JSON | Sim | Resultado completo do cálculo da rede-base. |
| `requirements` | lista JSON | Sim | Requisitos das redes/VLANs solicitadas pelo usuário. |
| `allocations` | lista JSON | Sim | Sub-redes calculadas por VLSM. |
| `createdAt` | data/hora | Sim | Criação do planejamento. |
| `updatedAt` | data/hora | Sim | Atualização automática pelo Prisma. |

## Estrutura dos campos JSON

### `result`

O frontend calcula um objeto semelhante a:

```json
{
  "ipv4": "192.168.0.10",
  "network": "192.168.0.0",
  "subnetting": "/24",
  "mask": "255.255.255.0",
  "wildcard": "0.0.0.255",
  "broadcast": "192.168.0.255",
  "hosts": 254,
  "requiredHosts": 100,
  "firstHost": "192.168.0.1",
  "lastHost": "192.168.0.254",
  "totalAddresses": 256
}
```

### `requirements`

Cada item representa um requisito informado pelo usuário:

```json
{
  "name": "Financeiro",
  "vlan": 10,
  "hosts": 50
}
```

### `allocations`

Cada item representa uma sub-rede alocada pelo algoritmo VLSM:

```json
{
  "name": "Financeiro",
  "vlan": 10,
  "hosts": 50,
  "cidr": 26,
  "network": "192.168.0.0",
  "broadcast": "192.168.0.63",
  "firstHost": "192.168.0.1",
  "lastHost": "192.168.0.62",
  "totalAddresses": 64
}
```

Os campos internos de distribuição `id`, `originalIndex` e `offset` são removidos antes de salvar.

## O que não é persistido

- O estado temporário `basePlan`, `requirements`, `allocations`, nome do plano em edição e mensagens da interface fica apenas no React.
- Arquivos exportados pelo frontend em JSON ou Mermaid não são enviados automaticamente ao banco.
- Métricas reais de equipamentos, uptime, incidentes e inventário não possuem tabelas nesta versão.

## Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> NaoAutenticado
    NaoAutenticado --> Calculando: calcula rede
    Calculando --> NaoAutenticado: não salva
    NaoAutenticado --> Autenticado: cadastro/login
    Autenticado --> Calculando: cria plano
    Calculando --> Salvo: POST subnetwork
    Salvo --> Editado: PATCH subnetwork
    Editado --> Salvo
    Salvo --> Removido: DELETE subnetwork
    Removido --> [*]
    Autenticado --> NaoAutenticado: logout ou sessão expirada
