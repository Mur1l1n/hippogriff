# HIPPOGRIFF

> Interface web para dimensionar uma rede IPv4, distribuir sub-redes VLSM por VLAN e exportar o planejamento em formatos reutilizáveis.

## Ideia, Objetivo Principal e Público-Alvo

- **Ideia e objetivo:** centralizar o planejamento de uma rede IPv4 em um fluxo: definir a rede-base, segmentar por necessidade e associar VLANs, com exportação para documentação e ferramentas posteriores.
- **Público-alvo:** estudantes, pessoas desenvolvedoras e profissionais de redes que precisam consultar ou organizar endereçamento IPv4 e subdivisão de redes.
- **Problema:** ferramentas de rede baseadas em terminal/CLI exigem familiaridade com comandos, sintaxe e leitura de saídas textuais. Isso pode tornar a consulta de máscaras, faixas de hosts e distribuição de sub-redes menos visual e mais difícil de revisar.
- **Solução e valor:** o HIPPOGRIFF apresenta os cálculos e as alocações em uma página sequencial, incluindo mapa de ocupação, faixas de hosts, VLANs e arquivos exportáveis para facilitar revisão e implementação.

## Benchmarking

| Ferramenta | Pontos fortes | Limitações | Diferencial do HIPPOGRIFF |
| ---------- | ------------- | ---------- | ------------------------- |
| [Subnet-Calculator.net](https://www.subnet-calculator.net/) | Calcula sub-redes IPv4 e apresenta máscara, wildcard, sub-rede e faixa de hosts | Foco em uma consulta técnica isolada | Combina cálculo IPv4, distribuição VLSM por VLAN, visualização e exportação em um fluxo |

O site foi usado como referência por oferecer uma calculadora de sub-redes diretamente na web. O HIPPOGRIFF amplia o fluxo para planejamento e segmentação de redes.

## Equipe

- **Rychardson** - 20251380026 | [GitHub](https://github.com/Rychard2107)
- **Murilo Jansen** - 20242380005 | [GitHub](https://github.com/Mur1l1n)


## Documentação e Recursos

- **Aplicação:** [Abrir a interface](frontend/index.html)
- **Código-fonte:** este repositório
- **Protótipos e design:** ainda não publicados neste repositório
- **Workflow/Kanban:** ainda não publicado neste repositório
- **Documentação técnica:** [docs/README.md](docs/README.md)

## Páginas e Telas da Aplicação

A aplicação tem páginas acessíveis pela navegação superior.

- **Início:** explica a finalidade da ferramenta e apresenta o fluxo de planejamento.
- **Cálculos:** guia a definição da rede-base e a distribuição de sub-redes VLSM associadas a VLANs.
- **Workspace:** consulta o estado de um roteador de laboratório por SSH e permite executar somente comandos de leitura aprovados.
- **Mapa e resultados:** apresenta blocos alocados, espaço livre, CIDR, faixa de hosts, broadcast e capacidade por segmento.
- **Sub-redes:** lista e permite manter os planejamentos salvos na conta.
- **Navegação responsiva:** o layout se adapta a desktop, tablet e dispositivos móveis.

As páginas possuem URLs próprias: `/` (Início), `/calculations` (Cálculos), `/workspace` (Workspace) e `/subnetworks` (Sub-redes). O frontend usa React Router; a API Express é independente e responde em JSON sob `/api`.

## Funcionalidades Presentes Atualmente

- [x] Página inicial explicativa com acesso aos cálculos.
- [x] Cálculo IPv4 sob demanda, com entrada de CIDR/máscara ou apenas quantidade de hosts.
- [x] Alocação VLSM na rede-base, com validação de capacidade e VLAN IDs únicos.
- [x] Mapa visual de ocupação, faixas de hosts e broadcast por segmento.
- [x] Exportação do plano em JSON e do diagrama Mermaid (`.mmd`).
- [x] Navegação responsiva entre Início e Cálculos.

> O diagrama ilustrativo da página inicial é um exemplo visual. O mapa, a alocação VLSM/VLAN e os arquivos exportados na página Cálculos são calculados a partir das entradas do usuário.

## Funcionalidades Planejadas

- [ ] Filtro e busca dinâmica por IP, host e status dos serviços de rede (HTTP, DNS, SSH e DHCP).
- [x] API REST em Express com persistência SQLite gerenciada pelo Prisma para contas e sub-redes.
- [x] Cadastro, login e logout com senha armazenada em hash e sessão via cookie `HttpOnly`.
- [ ] Servidor de API RESTful em Express.js para coleta e gerenciamento dos nós de rede (Projeto 1.2).
- [ ] Persistência de métricas, histórico de uptime e incidentes em banco de dados com Prisma ORM.
- [ ] Notificação automática de falhas de serviço e exportação de relatórios de tráfego e disponibilidade.
- [x] Cálculos interativos de IPv4 e persistência de suas configurações para contas autenticadas.
- [x] Distribuição dinâmica de sub-redes VLSM por requisito de hosts e VLAN.
- [ ] Exportação de configurações específicas por fabricante e modelo de equipamento.

## Estratégia para Obtenção de Dados Reais

Nas próximas etapas, a ferramenta poderá integrar inventário e configurações de equipamentos reais:

- **Fontes de dados e coleta:** execução de comandos de rede via CLI/Bash no sistema operacional, parsing de arquivos de log do Linux, chamadas de sistema e uso de bibliotecas de monitoramento ou APIs/SNMP.
- **Armazenamento e API:** criação de rotas HTTP em Express.js para expor os dados coletados, com persistência em banco de dados relacional usando Prisma ORM.
- **Evolução da interface:** geração de configurações por fabricante/modelo e integração de inventário/IPAM, mantendo o mapa de sub-redes como ponto de revisão.

## Formatos e Integrações de Rede

- **JSON (`.json`):** formato canônico atual para guardar a rede-base, os segmentos e as VLANs; fácil de validar, versionar e consumir por scripts ou APIs.
- **Mermaid (`.mmd`):** diagrama textual exportado pela página Cálculos; pode ser renderizado e editado no Mermaid Live Editor e em outras ferramentas compatíveis.
- **draw.io (`.drawio`):** boa evolução quando for necessário posicionar ícones, portas, switches e enlaces manualmente; o formato é XML do diagrams.net.
- **Configuração de equipamento:** gerar CLI apenas após selecionar fabricante, família e versão (por exemplo Cisco IOS, Aruba AOS-CX ou Juniper Junos). Não há um arquivo de comandos universal para todos os switches.
- **Inventário/IPAM:** integração futura com NetBox pode transformar o plano validado em prefixos e VLANs rastreáveis.

## Como Executar

Requer Node.js 20.19 ou superior e npm. Instale as dependências, configure o banco e execute o frontend e a API em terminais separados:

```bash
npm install
cp backend/.env.example backend/.env
npm run db:migrate
npm run api
npm run dev
```

O npm instala as dependências dos dois workspaces. O Vite abre a aplicação em `http://localhost:5173` e encaminha `/api` para o Express na porta `3001`. O Prisma cria o banco SQLite em `backend/prisma/dev.db`. O arquivo `frontend/.env.example` documenta a configuração opcional de `VITE_API_URL` para quando frontend e API estiverem em origens diferentes.

### Executar com Docker Compose

Com Docker e o plugin Docker Compose instalados, suba a aplicação sem instalar Node.js ou npm na máquina:

```bash
cd docker
docker compose -f docker-compose.yml -f docker-compose.roteadores.yml --profile roteadores up --build
```

A interface fica disponível em `http://localhost:5173`, a API em `http://localhost:3001/api` e o SSH do roteador de laboratório em `127.0.0.1:2201`. O container da API aplica as migrações do Prisma antes de iniciar. O banco SQLite fica no volume persistente `hippogriff-data`; `docker compose down` para os serviços sem apagar os dados. Para apagar os dados também, remova o volume explicitamente com `docker compose down --volumes`.

O Workspace lista somente o serviço `r1` desse Compose, pede usuário e senha SSH e oferece consultas RouterOS pré-definidas de leitura. A chave SSH do roteador é verificada pela impressão digital configurada em `ROUTER_SSH_FINGERPRINT`. Se o roteador tiver sido recriado e a impressão digital mudar, obtenha a atual com `ssh-keyscan -p 2201 127.0.0.1 | ssh-keygen -lf -` e passe-a ao Compose, por exemplo `ROUTER_SSH_FINGERPRINT='SHA256:...' docker compose -f docker-compose.yml -f docker-compose.roteadores.yml --profile roteadores up --build`.

### Executar os roteadores

Os roteadores estão separados da aplicação e só são iniciados ao ativar explicitamente o perfil `roteadores`:

```bash
npm run roteadores
```

Acesso ao roteador `r1`: SSH em `127.0.0.1:2201` e Telnet em `127.0.0.1:2301`. Para desligar os roteadores:

```bash
npm run roteadores:down
```

### Estrutura do projeto

- `backend/`: workspace da API Express e do Prisma. Em `backend/src/`, as rotas encaminham para controllers, services concentram regras de negócio, models encapsulam o acesso ao Prisma e middlewares cuidam de autenticação, validação e erros.
- `backend/prisma/`: schema e migrações versionadas do banco de dados.
- `frontend/`: workspace React + Vite, com suas dependências, configuração e arquivos públicos.
- `frontend/src/features/`: páginas, componentes e hooks organizados por funcionalidade; `frontend/src/features/account/services/accountService.js` agrupa as operações de conta e planejamentos salvos.
- `frontend/src/services/http.js`: wrapper comum de comunicação HTTP e tratamento de erros.
- Os workspaces têm `package.json` e exemplos de ambiente próprios; a raiz mantém os comandos npm e o lockfile compartilhados.

O frontend e a API rodam em processos separados durante o desenvolvimento. O Vite encaminha `/api` para o backend; em produção, configure `VITE_API_URL` no frontend com a URL base da API.

### Contas e sub-redes

- O cálculo IPv4 funciona sem login. Entre ou crie uma conta somente quando quiser salvar uma configuração.
- O Express determina o usuário pela sessão do cookie; operações de leitura, edição e exclusão só alcançam sub-redes pertencentes a essa conta.
- As senhas são derivadas com `scrypt`; o navegador não recebe nem armazena a senha. A tabela de sessões guarda apenas o hash do token de sessão.
- Para publicar frontend e API em origens diferentes, configure `VITE_API_URL` com a URL da API terminando em `/api`, defina `FRONTEND_ORIGIN` no backend e use HTTPS com `COOKIE_SAME_SITE=none` e `COOKIE_SECURE=true`. Para desenvolvimento local, o proxy do Vite evita essa configuração.

Para verificar o projeto, execute `npm test` e `npm run build` na raiz. Os testes e dependências permanecem separados por workspace.
