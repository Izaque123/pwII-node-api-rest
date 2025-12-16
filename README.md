# API REST - Gerenciamento de Agenda e Pacientes

API REST desenvolvida em Node.js com Express e SQLite para gerenciamento de agenda (eventos) e pacientes.

##  Funcionalidades

-  CRUD completo para **Agenda** (eventos/consultas)
-  CRUD completo para **Pacientes**
-  Banco de dados SQLite
-  Filtros e buscas
-  Validação de dados
-  CORS habilitado
-  Tratamento de erros
-  Estrutura organizada e escalável

##  Estrutura do Projeto

```
api-rest-node/
├── src/
│   ├── config/              # Configurações
│   │   └── database.js      # Configuração do SQLite
│   ├── controllers/         # Controladores (camada de apresentação)
│   │   ├── agenda.controller.js
│   │   ├── auth.controller.js
│   │   ├── chat.controller.js
│   │   ├── pacientes.controller.js
│   │   ├── professionals.controller.js
│   │   └── retornos.controller.js
│   ├── database/            # Migrações e scripts do banco
        ├── fix-profissionais-equipe.js
        ├── fix-retornos-equipe.js
        ├── migrate-retornos.js
        ├── migrate-teams.js
│   │   └── migrate.js       # Script de migração
│   ├── middleware/          # Middlewares customizados
        ├── auth.middleware.js
│   │   └── errorHandler.js  # Tratamento de erros
│   ├── routes/              # Definição de rotas
│   │   ├── agenda.routes.js
│   │   ├── auth.routes.js
│   │   ├── chat.routes.js
│   │   ├── pacientes.routes.js
│   │   ├── profissionais.routes.js
│   │   └── retornos.routes.js
│   ├── services/            # Lógica de negócio (camada de serviço)
│   │   ├── agenda.service.js
│   │   ├── auth.service.js
│   │   ├── chat.service.js
│   │   ├── equipes.service.js
│   │   ├── pacientes.service.js
│   │   ├── professionals.service.js
│   │   └── retornos.service.js
│   ├── utils/               # Utilitários
│   │   └── response.js      # Padronização de respostas
│   └── validators/          # Validações
│       ├── agenda.validator.js
│       ├── pacientes.validator.js
│       └── professinals.validator.js
├── server.js                # Arquivo principal
├── install-deps.js          # Arquivo para instalação de dependências
├── package.json
└── README.md
```

##  Instalação

1. Instale as dependências:
```bash
npm install
```

2. Execute as migrações para criar as tabelas:
```bash
npm run migrate
```

##  Execução

### Modo desenvolvimento (com watch):
```bash
npm run dev
```

### Modo produção:
```bash
npm start
```

A API estará disponível em `http://localhost:3000`

##  Endpoints

### Autenticação

#### Registrar novo usuário
```
POST /api/auth/register
```

**Body (JSON):**
```json
{
  "nome": "João Silva",
  "email": "joao@email.com",
  "senha": "senha123",
  "role": "user"
}
```

**Resposta:**
```json
{
  "success": true,
  "message": "Usuário criado com sucesso",
  "data": {
    "user": {
      "id": 1,
      "nome": "João Silva",
      "email": "joao@email.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Login
```
POST /api/auth/login
```

**Body (JSON):**
```json
{
  "email": "joao@email.com",
  "senha": "senha123"
}
```

**Resposta:**
```json
{
  "success": true,
  "message": "Login realizado com sucesso",
  "data": {
    "user": {
      "id": 1,
      "nome": "João Silva",
      "email": "joao@email.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Obter usuário atual (protegido)
```
GET /api/auth/me
```

**Headers:**
```
Authorization: Bearer <token>
```

---

### Agenda (Eventos)

** Todas as rotas de agenda requerem autenticação (token JWT)**

#### Listar todos os eventos
```
GET /api/agenda
```

**Query Parameters (opcionais):**
- `data` - Filtrar por data (formato: YYYY-MM-DD)
- `dentista` - Filtrar por nome do dentista
- `type` - Filtrar por tipo (consulta, compromisso)
- `status` - Filtrar por status

**Exemplo:**
```bash
GET /api/agenda?data=2024-01-15&dentista=Karen Fortes
```

#### Buscar evento por ID
```
GET /api/agenda/:id
```

#### Criar novo evento
```
POST /api/agenda
```

**Body (JSON):**
```json
{
  "title": "Consulta - João Silva",
  "patient": "João Silva",
  "start": "09:00",
  "end": "10:00",
  "date": "2024-01-15",
  "type": "consulta",
  "dentista": "Karen Fortes",
  "status": "agendado",
  "observacoes": "Primeira consulta",
  "enviarConfirmacao": true,
  "retornoEm": "30",
  "motivoRetorno": "Limpeza"
}
```

#### Atualizar evento
```
PUT /api/agenda/:id
```

**Body (JSON):** Mesmos campos do POST (todos opcionais)

#### Deletar evento
```
DELETE /api/agenda/:id
```

---

### Pacientes

** Todas as rotas de pacientes requerem autenticação (token JWT)**

#### Listar todos os pacientes
```
GET /api/pacientes
```

**Query Parameters (opcionais):**
- `busca` - Buscar por nome, CPF ou telefone
- `status` - Filtrar por status (ativo, inativo)

**Exemplo:**
```bash
GET /api/pacientes?busca=João
```

#### Buscar paciente por ID
```
GET /api/pacientes/:id
```

#### Criar novo paciente
```
POST /api/pacientes
```

**Body (JSON):**
```json
{
  "nome": "João Silva",
  "celular": "(11) 98765-4321",
  "telefone": "(11) 98765-4321",
  "email": "joao@email.com",
  "cpf": "123.456.789-00",
  "rg": "12345678",
  "dataNascimento": "1990-01-15",
  "genero": "masculino",
  "lembretesAutomaticos": "whatsapp",
  "comoConheceu": "google",
  "profissao": "Engenheiro",
  "observacoes": "Paciente preferencial"
}
```

#### Atualizar paciente
```
PUT /api/pacientes/:id
```

**Body (JSON):** Mesmos campos do POST (todos opcionais)

#### Deletar paciente
```
DELETE /api/pacientes/:id
```

---

##  Estrutura de Resposta

### Sucesso
```json
{
  "success": true,
  "message": "Operação realizada com sucesso",
  "data": { ... },
  "count": 10  // Apenas em listagens
}
```

### Erro
```json
{
  "success": false,
  "error": "Descrição do erro",
  "message": "Detalhes adicionais"
}
```

### Erro de Validação
```json
{
  "success": false,
  "error": "Erro de validação",
  "errors": [
    "Nome é obrigatório",
    "Email inválido"
  ]
}
```

##  Banco de Dados

A API utiliza **SQLite** como banco de dados. O arquivo `database.sqlite` é criado automaticamente na raiz do projeto quando você executa as migrações.

### Executar migrações:
```bash
npm run migrate
```

### Estrutura das Tabelas:

**pacientes:**
- id, nome, celular, telefone, email, cpf, rg, dataNascimento, etc.

**agenda:**
- id, title, patient, start, end, date, type, status, dentista, etc.

##  Autenticação

A API utiliza **JWT (JSON Web Tokens)** para autenticação.

### Como usar:

1. **Registrar um novo usuário** via `POST /api/auth/register`
2. **Fazer login** via `POST /api/auth/login` para obter o token
3. **Incluir o token** no header `Authorization: Bearer <token>` em todas as requisições protegidas

### Exemplo de requisição autenticada:

```bash
curl -X GET http://localhost:3000/api/agenda \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

##  Notas

- Os dados são persistidos no banco SQLite
- O arquivo `database.sqlite` é criado automaticamente
- A API está configurada para aceitar requisições de qualquer origem (CORS)
- Estrutura organizada seguindo boas práticas de arquitetura de software
- **Todas as rotas de agenda e pacientes requerem autenticação**
- Tokens JWT expiram em 7 dias (configurável via `JWT_EXPIRES_IN`)

##  Testando a API

Você pode testar a API usando:
- **Postman**
- **Insomnia**
- **cURL**
- **Thunder Client** (VS Code)

### Exemplo com cURL:

```bash
# Listar eventos
curl http://localhost:3000/api/agenda

# Criar evento
curl -X POST http://localhost:3000/api/agenda \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Consulta",
    "patient": "João Silva",
    "start": "09:00",
    "end": "10:00",
    "date": "2024-01-15",
    "type": "consulta",
    "dentista": "Karen Fortes"
  }'

# Criar paciente
curl -X POST http://localhost:3000/api/pacientes \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "João Silva",
    "celular": "(11) 98765-4321",
    "cpf": "123.456.789-00"
  }'
```

##  Tecnologias Utilizadas

- **Node.js** - Runtime JavaScript
- **Express** - Framework web
- **SQLite** (better-sqlite3) - Banco de dados
- **CORS** - Middleware para CORS
