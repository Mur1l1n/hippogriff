# Documentação técnica do HIPPOGRIFF

Esta documentação descreve a interface, as rotas HTTP e web, a persistência e os principais fluxos da aplicação.

- [Arquitetura da aplicação](architecture.md)
- [Rotas web e API](routes.md)
- [Modelo de dados e persistência](data-model.md)
- [Fluxo de autenticação](auth-flow.md)
- [Fluxo de planejamento e sub-redes](subnetwork-flow.md)

## Resumo

HIPPOGRIFF é dividido em:

- **Frontend React/Vite:** calculadora IPv4, planejamento VLSM por VLAN, autenticação e manutenção dos planos.
- **Backend Express:** validação, autenticação por cookie, regras de serviço e acesso ao banco.
- **SQLite/Prisma:** persistência de usuários, sessões e planejamentos.

Cálculos IPv4 e VLSM podem ser usados sem conta. O cadastro ou login é necessário somente para salvar, listar, editar ou excluir planejamentos.

## Fontes de implementação

- Frontend: `frontend/src/`
- API Express: `backend/src/`
- Banco e migrações: `backend/prisma/`
- Configuração Docker: `docker/docker-compose.yml`
