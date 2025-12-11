# Investment API - Teste Back-end

## Tecnologias usadas
- Node.js + TypeScript
- Express (framework web leve)
- Prisma ORM + SQLite (simplicidade e zero-config)
- Zod (validação de entrada)
- Jest + supertest (testes de integração)
- Swagger UI (documentação interativa)
- date-fns (utilitários de data)

## Como rodar

### Instalação e setup
```bash
npm install
npx prisma migrate dev --name init
npx prisma generate
```

### Modo desenvolvimento
```bash
npm run dev
```
A API estará disponível em `http://localhost:3000`.

### Modo produção
```bash
npm run build
npm start
```

### Testes
```bash
npm test
```

## Endpoints

Todos os endpoints trabalham com datas no formato `YYYY-MM-DD` (ISO 8601).

### POST /api/investments
Criar um novo investimento.

**Request:**
```json
{
  "owner": "john",
  "creation_date": "2024-01-15",
  "amount": 1000
}
```

**Response (201):**
```json
{
  "id": 1,
  "owner": "john",
  "initialAmount": 1000,
  "creationDate": "2024-01-15T00:00:00.000Z"
}
```

**Erros:**
- `400 Bad Request`: Data futura ou valor negativo/zero.

### GET /api/investments/:id
Obter detalhes de um investimento (saldo esperado calculado em tempo real).

**Query parameters:**
- `ref_date` (opcional): Data de referência para cálculo (padrão: hoje).

**Response (200):**
```json
{
  "id": 1,
  "owner": "john",
  "initialAmount": 1000,
  "expectedBalance": 1065.82,
  "withdrawn": false,
  "withdrawalDate": null
}
```

**Erros:**
- `404 Not Found`: ID inexistente.

### POST /api/investments/:id/withdraw
Sacar um investimento (valor total com impostos aplicados aos ganhos).

**Request:**
```json
{
  "withdrawal_date": "2025-02-01"
}
```

**Response (200):**
```json
{
  "id": 1,
  "owner": "john",
  "initialAmount": 1000,
  "withdrawalDate": "2025-02-01T00:00:00.000Z",
  "withdrawnAmount": 1050.25
}
```

**Erros:**
- `400 Bad Request`: Data de saque após hoje ou antes da criação.
- `404 Not Found`: ID inexistente.
- `409 Conflict`: Investimento já foi sacado.

### GET /api/investments
Listar investimentos por proprietário (com paginação).

**Query parameters:**
- `owner` (obrigatório): Nome do proprietário.
- `page` (opcional, padrão: 1): Número da página.
- `limit` (opcional, padrão: 10): Itens por página.

**Response (200):**
```json
{
  "data": [
    {
      "id": 1,
      "owner": "john",
      "initialAmount": 1000,
      "expectedBalance": 1065.82,
      "withdrawn": false
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "pages": 1
  }
}
```

**Erros:**
- `400 Bad Request`: Parâmetro `owner` ausente.

## Documentação Interativa

Se o arquivo `swagger.json` estiver presente, acesse a documentação em:
```
http://localhost:3000/api-docs
```

## Detalhes de implementação

### Cálculo de ganhos
- Taxa: **0.52% ao mês** (composto)
- Fórmula: `balance = initialAmount × (1 + 0.0052)^months`
- Os ganhos são calculados sempre no mesmo dia do mês de criação.

### Tributação
Aplicada **apenas sobre os ganhos** (não sobre o capital inicial):
- **< 1 ano**: 22.5%
- **1–2 anos**: 18.5%
- **> 2 anos**: 15%

### Validações
- Data de criação: não pode ser futura.
- Valor: deve ser positivo.
- Data de saque: não pode ser futura ou anterior à criação.
- Um investimento não pode ser sacado duas vezes.

### Serialização
Valores numéricos são retornados com 2 casas decimais.

## Testes
A suíte de testes (`tests/investment.test.ts`) cobre:
1. Criação e cálculo de saldo.
2. Aplicação correta de impostos nas três faixas.
3. Validação de datas inválidas no saque.
4. Paginação e listagem por proprietário.

Execute com:
```bash
npm test
```

## Estrutura do projeto
```
src/
  app.ts                   - Configuração Express
  server.ts                - Entrypoint
  controllers/             - Handlers HTTP
  services/                - Lógica de negócio
  routes/                  - Rotas
  utils/
    dateUtils.ts           - Cálculos de data/ganho
    httpError.ts           - Classe de erro HTTP
    serializer.ts          - Formatação de saída
prisma/
  schema.prisma            - Schema do banco
tests/
  investment.test.ts       - Testes de integração
```

## Próximos passos sugeridos
- Adicionar autenticação/autorização (JWT, roles).
- Implementar persistência de histórico de transações.
- Melhorar validação com mais regras (ex.: limites de valor).
- Considerar upgrade para Prisma v7 (requer mudanças na configuração datasource).
- Adicionar rate limiting e CORS.
- Implementar migrations automáticas em produção.

# Investment API - Teste Back-end

## Tecnologias usadas
- Node.js + TypeScript
- Express (framework web leve)
- Prisma ORM + SQLite (simplicidade e zero-config)
- Zod (validação)
- Jest + supertest (testes)
- Swagger UI (documentação)

## Como rodar
```bash
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run dev