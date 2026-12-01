# Plano: Implementação de Google Analytics 4 + Banner de Consentimento (LGPD)

Status: aguardando execução
Decidido em: 2026-12-01

## Contexto

O site (`adasys.com.br`) está no ar via GitHub Pages, com SEO e GEO (llms.txt, JSON-LD, sitemap) já implementados, mas sem nenhuma telemetria de visitantes. Decisão tomada com o usuário:

- Ferramenta de analytics: **Google Analytics 4**
- Banner de consentimento de cookies: **sim**, implementar (site usa domínio `.br`, sujeito à LGPD)

## Pré-requisito (ação do usuário, fora do código)

- [ ] Criar uma propriedade GA4 em https://analytics.google.com e obter o **Measurement ID** (formato `G-XXXXXXXXXX`).
- O ID será fornecido para a etapa de implementação (via variável de ambiente, não hardcoded no código-fonte).

## Decisões técnicas

1. **Carregamento condicional**: o script do GA4 só é injetado no DOM **depois** que o usuário aceitar o banner de cookies. Enquanto não houver consentimento, nenhum cookie de analytics é setado (requisito LGPD).
2. **Persistência da escolha**: a decisão do usuário (aceitar/recusar) é salva em `localStorage` (ex.: `ada-cookie-consent: "accepted" | "rejected"`), evitando mostrar o banner novamente a cada visita.
3. **Site é 100% estático** (`output: "export"`), então tudo roda client-side: um componente client (`"use client"`) controla o banner e a injeção do script do GA4 via `next/script` com `strategy="afterInteractive"`.
4. **Measurement ID via env var**: `NEXT_PUBLIC_GA_MEASUREMENT_ID`, configurada como *secret/variable* no workflow do GitHub Actions (`.github/workflows/deploy.yml`), para não deixar o ID hardcoded no repositório público (boa prática, mesmo o ID em si não sendo sigiloso).
5. **Rota de exclusão do consentimento**: página `/obrigado` e `/contato` continuam funcionando normalmente; o consentimento é global (persistido em todas as páginas via `layout.tsx`).

## Escopo da implementação

### 1. Componente de consentimento de cookies
- Novo arquivo `app/cookie-consent.tsx` (client component)
- Banner fixo no rodapé da viewport com: texto curto, botão "Aceitar" e botão "Recusar", link para `/privacidade`
- Estilo consistente com o restante do site (cores da marca, já em `globals.css`)
- Ao montar: lê `localStorage`; se não houver decisão prévia, exibe o banner
- Ao clicar "Aceitar": grava decisão, dispara evento customizado (`window.dispatchEvent`) para liberar o carregamento do GA4
- Ao clicar "Recusar": grava decisão, banner some, GA4 nunca carrega

### 2. Componente de Google Analytics
- Novo arquivo `app/google-analytics.tsx` (client component)
- Usa `next/script` para injetar `gtag.js` e inicializar `gtag('config', MEASUREMENT_ID, { anonymize_ip: true })`
- Só renderiza os `<Script>` quando o consentimento salvo for `"accepted"` (checa `localStorage` no mount + escuta o evento do passo 1)
- Measurement ID lido de `process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID`; se a env var não existir no build, o componente não renderiza nada (evita erro em builds locais sem o ID configurado)

### 3. Integração no layout
- `app/layout.tsx`: importar e renderizar `<CookieConsent />` e `<GoogleAnalytics />` dentro do `<body>`, junto ao `<PromoBar />` já existente

### 4. Configuração de ambiente
- Adicionar `NEXT_PUBLIC_GA_MEASUREMENT_ID` como *Repository Variable* (Settings → Secrets and variables → Actions → Variables) no GitHub
- Atualizar `.github/workflows/deploy.yml`, passo "Build static site", para expor a variável de ambiente ao `npm run build`
- Documentar no `.gitignore`/README (se existir) que localmente é preciso um `.env.local` com `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX` para testar o GA4 em dev (opcional, só para teste local)

### 5. Atualização da política de privacidade
- `app/privacidade/page.tsx`: adicionar seção mencionando uso de cookies de analytics (Google Analytics), finalidade (medição de audiência), e que o usuário pode recusar via banner

## Fora de escopo (não incluído neste plano)

- Microsoft Clarity (heatmaps/gravações) — pode ser um plano separado depois, se desejado
- Google Tag Manager — GA4 será implementado direto via gtag.js, sem GTM intermediário
- Google Search Console (verificação de propriedade) — pode ser feito em paralelo, mas não faz parte deste plano de analytics
- Conversões/eventos customizados (ex.: clique no WhatsApp, envio de formulário) — pode ser um plano de "GA4 Eventos" subsequente

## Ordem de execução

1. Usuário cria a propriedade GA4 e informa o Measurement ID
2. Criar `app/cookie-consent.tsx`
3. Criar `app/google-analytics.tsx`
4. Integrar ambos em `app/layout.tsx`
5. Atualizar `app/privacidade/page.tsx` com menção a cookies de analytics
6. Configurar a *Repository Variable* no GitHub e atualizar `deploy.yml`
7. Build local (`npm run build`) para validar que não quebra o export estático
8. Commit e push — deploy automático via Actions
9. Validar em produção: banner aparece, aceitar carrega o GA4 (verificar no Network/Console do navegador ou no relatório "Tempo real" do GA4), recusar não carrega nada

## Critério de pronto

- [ ] Banner de cookies aparece na primeira visita e some após decisão
- [ ] GA4 só carrega após "Aceitar"
- [ ] Decisão persiste entre recarregamentos de página
- [ ] `npm run build` continua gerando o export estático sem erros
- [ ] Relatório "Tempo real" do GA4 mostra acessos após deploy em produção
- [ ] Política de privacidade menciona o uso de cookies de analytics
