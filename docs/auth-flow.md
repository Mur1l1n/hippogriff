# Fluxos de autenticação e conta

## Cadastro

```mermaid
flowchart TD
    A[Enviar nome, e-mail e senha] --> B{Validação}
    B -->|Inválida| C[400 Bad Request]
    B -->|Válida| D[Normalizar nome e e-mail]
    D --> E[Gerar hash scrypt da senha]
    E --> F[Inserir User]
    F -->|E-mail único duplicado| G[409 Conflict]
    F -->|Sucesso| H[Gerar token aleatório]
    H --> I[Salvar hash SHA-256, userId e expiração]
    I --> J[Definir cookie HttpOnly]
    J --> K[201 + dados públicos do usuário]
```

## Login e acesso atual

```mermaid
flowchart TD
    A[POST /auth/login] --> B[Normalizar e-mail]
    B --> C[Buscar usuário]
    C --> D{Usuário existe e senha confere?}
    D -->|Não| E[401]
    D -->|Sim| F[Gerar token]
    F --> G[Salvar sessão]
    G --> H[Definir cookie]

    I[GET /auth/me] --> J[Ler token do cookie]
    J --> K[Buscar sessão pelo hash]
    K --> L{Existe e não expirou?}
    L -->|Não| M[401]
    L -->|Sim| N[Retornar usuário]
```

## Logout

```mermaid
flowchart LR
    A[POST /auth/logout] --> B[Ler token do cookie]
    B --> C[Excluir sessões com esse hash]
    C --> D[Limpar cookie]
    D --> E[204 No Content]
