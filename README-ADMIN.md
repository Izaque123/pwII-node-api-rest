# Script de Cadastro de Administradores

Este documento descreve como usar os scripts para cadastrar administradores no sistema.

## Opção 1: Script Interativo (Recomendado)

O script interativo solicita os dados do administrador de forma segura:

```bash
npm run create-admin
```

Ou diretamente:

```bash
node src/database/create-admin.js
```

O script irá solicitar:
- Nome completo
- E-mail
- Senha (mínimo 6 caracteres)
- Confirmação de senha

## Opção 2: Script via Linha de Comando

Para automação ou uso em scripts, você pode passar os dados como argumentos:

```bash
npm run create-admin:cli "Nome do Admin" admin@exemplo.com senha123
```

Ou diretamente:

```bash
node src/database/create-admin-cli.js "Nome do Admin" admin@exemplo.com senha123
```

**⚠️ Atenção:** Ao usar a linha de comando, a senha ficará visível no histórico do terminal. Use com cuidado!

## Validações

O script valida:
- ✅ Nome não pode estar vazio
- ✅ E-mail deve ter formato válido
- ✅ E-mail não pode já estar cadastrado
- ✅ Senha deve ter no mínimo 6 caracteres
- ✅ Confirmação de senha deve coincidir com a senha

## O que o script faz?

1. Valida os dados fornecidos
2. Verifica se o e-mail já existe no sistema
3. Cria uma equipe para o administrador
4. Faz hash da senha usando bcrypt
5. Cria o usuário com role `'admin'` no banco de dados
6. Exibe os dados do administrador criado

## Permissões do Administrador

Usuários com role `'admin'` têm acesso a:
- ✅ Cadastrar novos usuários de suporte
- ✅ Acessar a página de mensagens
- ✅ Todas as funcionalidades do sistema

## Exemplo de Uso

```bash
# Modo interativo
npm run create-admin

# Modo CLI
npm run create-admin:cli "João Silva" joao@admin.com MinhaSenh@123
```

## Troubleshooting

### Erro: "E-mail já cadastrado"
- O e-mail fornecido já existe no sistema (como usuário ou profissional)
- Use um e-mail diferente

### Erro: "Senha deve ter no mínimo 6 caracteres"
- A senha fornecida é muito curta
- Use uma senha com pelo menos 6 caracteres

### Erro: "Token inválido ou expirado"
- Este erro não deve ocorrer no script de criação de admin
- Se ocorrer, verifique se o banco de dados está acessível

