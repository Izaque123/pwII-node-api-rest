# Instalação e Configuração

## Passo a Passo

### 1. Instalar dependências

Execute no diretório `api-rest-node`:

```bash
npm install
```

Isso instalará:
- express
- cors
- better-sqlite3
- jsonwebtoken
- bcryptjs

### 2. Executar migrações

Cria as tabelas no banco SQLite:

```bash
npm run migrate
```

### 3. Iniciar o servidor

```bash
npm start
```

ou para desenvolvimento com watch:

```bash
npm run dev
```

## Solução de Problemas

### Erro: "Cannot find package 'bcryptjs'"

Se você encontrar este erro, execute:

```bash
npm install bcryptjs jsonwebtoken --save
```

### Verificar instalação

Para verificar se as dependências foram instaladas:

```bash
npm list
```
