# Rotas da aplicação

## Rotas do frontend

Todas as rotas desconhecidas são redirecionadas para `/`.

| Rota | Componente | Descrição |
|---|---|---|
| `/` | `HomePage` | Página inicial e apresentação do fluxo. |
| `/calculations` | `NetworkWorkspace` | Calcula a rede-base IPv4 e distribui sub-redes VLSM por VLAN. |
| `/workspace` | `WorkspacePage` | Lista o roteador de laboratório e permite executar consultas SSH somente leitura. |
| `/subnetworks` | `SubnetworkDetails` | Lista, edita e exclui planejamentos da conta autenticada. |

## API REST

A API fica sob o prefixo `/api`. As respostas são JSON, exceto a resposta `204` de logout e exclusão.

### Geral

| Método | Rota | Autenticação | Corpo | Resposta |
|---|---|---|---|---|
| `GET` | `/api/health` | Não | — | `200`: `{ "status": "ok" }` |

### Autenticação

| Método | Rota | Autenticação | Corpo esperado | Resposta |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Não | `{ "name", "email", "password" }` | `201` com `{ "user" }`; cria sessão. |
| `POST` | `/api/auth/login` | Não | `{ "email", "password" }` | `200` com `{ "user" }`; cria sessão. |
| `GET` | `/api/auth/me` | Cookie de sessão | — | `200` com `{ "user" }`. |
| `POST` | `/api/auth/logout` | Opcional | — | `204`; remove sessão e limpa o cookie. |

Regras de credenciais:

- Nome: 1 a 100 caracteres no cadastro.
- E-mail: formato válido, máximo de 254 caracteres; normalizado para minúsculas.
- Senha: 8 a 128 caracteres.
- Login incorreto: `401` com mensagem genérica.
- E-mail repetido: `409`.

### Sub-redes

Todas as rotas exigem uma sessão válida.

| Método | Rota | Corpo esperado | Resposta |
|---|---|---|---|
| `GET` | `/api/subnetworks` | — | `200` com todos os planejamentos do usuário, mais recentes primeiro. |
| `POST` | `/api/subnetworks` | Dados validados do planejamento | `201` com o planejamento criado. |
| `PATCH` | `/api/subnetworks/:id` | Dados validados do planejamento | `200` com o planejamento atualizado. |
| `DELETE` | `/api/subnetworks/:id` | — | `204`. |

A edição e exclusão verificam que `id` pertence ao usuário autenticado. Planejamento de outro usuário ou inexistente retorna `404`.

### Workspace de roteadores

Todas as rotas exigem uma sessão válida.

| Método | Rota | Corpo esperado | Resposta |
|---|---|---|---|
| `GET` | `/api/workspace/devices` | — | `200` com os dispositivos laboratorial disponíveis e seus endereços de conexão. |
| `POST` | `/api/workspace/devices/r1/commands` | `{ "username", "password", "commandId" }` | `200` com `{ "command", "output" }` para um comando aprovado. |

Os identificadores de comando permitidos são:

- `identity`: `/system identity print`
- `interfaces`: `/interface print`
- `addresses`: `/ip address print`
- `routes`: `/ip route print`

O backend não aceita comandos arbitrários. Também exige que `ROUTER_SSH_FINGERPRINT` esteja configurado e valida a chave do host antes da execução.

## Sessão por cookie

```mermaid
sequenceDiagram
    actor N as Navegador
    participant A as API
    participant D as SQLite

    N->>A: POST /api/auth/login
    A->>A: Gera token aleatório de 32 bytes
    A->>A: Calcula SHA-256 do token
    A->>D: Salva o hash da sessão, expiresAt e userId
    A-->>N: Cookie HttpOnly hippogriff_session
    N->>A: Requisição protegida + cookie
    A->>D: Busca Session pelo hash do token
    D-->>A: Sessão e usuário
    A-->>N: Resposta autorizada
```

O cookie usa `HttpOnly`, `Path=/api`, `SameSite` configurável e `Secure` em produção ou quando configurado. A duração padrão é de 7 dias. O banco não guarda o token bruto, apenas `tokenHash`.

## Mapa das rotas

```mermaid
flowchart TD
    Root[/] --> Calc[/calculations]
    Root --> Workspace[/workspace]
    Root --> Subs[/subnetworks]

    API[/api] --> Health[/health]
    API --> Auth[/auth]
    API --> Subnet[/subnetworks]
    API --> WorkspaceAPI[/workspace]

    Auth --> Register[POST /register]
    Auth --> Login[POST /login]
    Auth --> Me[GET /me]
    Auth --> Logout[POST /logout]

    Subnet --> List[GET /]
    Subnet --> Create[POST /]
    Subnet --> Update[PATCH /:id]
    Subnet --> Delete[DELETE /:id]
    WorkspaceAPI --> Devices[GET /devices]
    WorkspaceAPI --> Commands[POST /devices/r1/commands]

    Update --> Owned{Pertence ao usuário?}
    Delete --> Owned
    Owned -->|Não| E404[404]
    Owned -->|Sim| Save[(SQLite)]
