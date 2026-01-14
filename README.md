# Twenty Webhooks Worker → Facebook CAPI

Worker que recebe webhooks do Twenty CRM e envia eventos para o Facebook Conversions API.

## 🎯 O que faz

1. **Recebe webhook** do Twenty CRM quando uma oportunidade muda
2. **Detecta o estágio** da oportunidade
3. **Busca dados do cliente** (email, telefone) via API do Twenty
4. **Envia evento** para o Facebook Conversions API com dados hasheados

## 📋 Mapeamento de Estágios

| Estágio no Twenty     | Evento Facebook    |
|-----------------------|-------------------|
| `CONTATO`             | `Lead`            |
| `AGENDAMENTO_APRESENTACAO` | `Schedule`   |
| `AGENDAMENTO_PROPOSTA` | `ViewContent`    |
| `EM_NEGOCIACAO`       | `InitiateCheckout`|
| `VENDA_GANHA`         | `Purchase`        |
| `VENDA_PERDIDA`       | *(não envia)*     |

## 🔧 Configuração

### 1. Variáveis de Ambiente (já no wrangler.toml)

```toml
TWENTY_API_URL = "https://twenty.chatflux.ai/api"
SITE_ID = "cf_chatflux"
```

### 2. Secrets (configurar via Wrangler)

```bash
# API Key do Twenty CRM
npx wrangler secret put TWENTY_API_KEY

# Facebook Pixel ID (número, ex: 123456789012345)
npx wrangler secret put FB_PIXEL_ID

# Facebook Conversions API Token
npx wrangler secret put FB_ACCESS_TOKEN
```

## 🚀 Deploy

```bash
# Instalar dependências
npm install

# Deploy para Cloudflare
npx wrangler deploy
```

## 🧪 Testar Localmente

```bash
# Iniciar servidor local
npx wrangler dev

# Testar health check
curl http://localhost:8787/health

# Testar webhook (simular)
curl -X POST http://localhost:8787/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "eventName": "opportunity.updated",
    "objectMetadata": {"nameSingular": "opportunity"},
    "record": {"id": "123", "stage": "VENDA_GANHA"}
  }'
```

## 📦 Estrutura

```
src/
├── index.ts           # Entry point, processa webhooks
├── types.ts           # Tipos e mapeamento de estágios
├── facebook-capi.ts   # Cliente Facebook CAPI com hash SHA-256
├── twenty-api.ts      # Cliente API Twenty CRM
└── capi-formatter.ts  # Formatadores (legacy)
```

## 🔐 Como obter credenciais do Facebook

### Pixel ID
1. Acesse [Facebook Events Manager](https://business.facebook.com/events_manager)
2. Selecione seu Pixel
3. O ID está no topo da página

### Access Token
1. No Events Manager, clique em **Configurações**
2. Role até **Conversions API**
3. Clique em **Gerar token de acesso**
4. Copie o token gerado

## 📄 Exemplo de Payload do Twenty

```json
{
  "targetUrl": "https://seu-worker.workers.dev",
  "eventName": "opportunity.updated",
  "objectMetadata": {
    "id": "xxx",
    "nameSingular": "opportunity"
  },
  "workspaceId": "xxx",
  "webhookId": "xxx",
  "eventDate": "2024-01-01T00:00:00.000Z",
  "record": {
    "id": "opportunity-id",
    "name": "Oportunidade X",
    "stage": "VENDA_GANHA",
    "amount": {
      "amountMicros": 1000000000,
      "currencyCode": "BRL"
    }
  }
}
```

## ✅ Resposta do Worker

```json
{
  "success": true,
  "event_name": "Purchase",
  "stage": "VENDA_GANHA",
  "facebook_result": {
    "success": true,
    "events_received": 1
  }
}
```
