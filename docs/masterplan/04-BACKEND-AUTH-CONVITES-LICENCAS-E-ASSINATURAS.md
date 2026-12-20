# 04 — Backend, Autenticação, Convites LACOR, Licenças, Assinaturas e Governança

Este capítulo detalha o desenho completo do backend (`apps/api`), modelo relacional de dados, segurança de sessão e multi-tenant, **sistema de convites semestrais da LACOR** (baseado em e-mail pessoal, sem vínculo técnico com sistemas universitários), **arquitetura de assinaturas e entitlements (sem preços definidos)**, conformidade LGPD e governança jurídica de propriedade intelectual.

---

## 1. Modelo de Dados Relacional (Mermaid `erDiagram`)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "possui"
    USERS ||--o{ PROJECTS : "cria"
    USERS ||--o{ ENTITLEMENTS : "recebe"
    USERS ||--o{ SUBSCRIPTIONS : "contrata"
    USERS ||--o{ CUSTOM_COMPONENTS : "cria"
    USERS ||--o{ CUSTOM_ARENAS : "cria"
    USERS ||--o{ COMPILE_JOBS : "submete"
    USERS ||--o{ AUDIT_LOGS : "gera"
    ORGANIZATIONS ||--o{ SEMESTER_INVITES : "emite"
    SEMESTER_INVITES ||--o| ENTITLEMENTS : "concede"
    PROJECTS ||--o{ PROJECT_VERSIONS : "versiona"
    SUBSCRIPTIONS ||--o{ BILLING_EVENTS : "registra"

    USERS {
        uuid id PK
        text email UK
        text password_hash
        text display_name
        text role
        boolean totp_enabled
        text totp_secret_enc
        timestamptz email_verified_at
        timestamptz created_at
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
        text refresh_token_hash
        text user_agent_summary
        text ip_prefix
        timestamptz expires_at
        timestamptz revoked_at
    }
    ORGANIZATIONS {
        uuid id PK
        text slug UK
        text name
        text kind
        timestamptz created_at
    }
    SEMESTER_INVITES {
        uuid id PK
        uuid org_id FK
        text code_hash UK
        text semester_label
        text batch_label
        uuid issued_by_user_id FK
        uuid redeemed_by_user_id FK
        timestamptz expires_at
        timestamptz redeemed_at
        timestamptz revoked_at
    }
    ENTITLEMENTS {
        uuid id PK
        uuid user_id FK
        text plan_code
        text source
        uuid source_ref_id
        timestamptz valid_from
        timestamptz valid_until
        timestamptz revoked_at
    }
    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        text provider
        text external_sub_id UK
        text plan_code
        text status
        timestamptz current_period_end
        boolean cancel_at_period_end
    }
    BILLING_EVENTS {
        uuid id PK
        uuid subscription_id FK
        text provider_event_id UK
        text event_type
        jsonb payload_sanitized
        timestamptz processed_at
    }
    PROJECTS {
        uuid id PK
        uuid owner_id FK
        text name
        text category
        text schema_version
        text visibility
        text active_blob_key
        text thumbnail_hash
        timestamptz updated_at
        timestamptz deleted_at
    }
    PROJECT_VERSIONS {
        uuid id PK
        uuid project_id FK
        int version_num
        text blob_key
        text sha256
        text note
        timestamptz created_at
    }
    CUSTOM_COMPONENTS {
        uuid id PK
        uuid owner_id FK
        text name
        text component_id
        text manifest_json
        text glb_hash
        text script_hash
        text visibility
    }
    CUSTOM_ARENAS {
        uuid id PK
        uuid owner_id FK
        text name
        text arena_json
        text visibility
    }
    COMPILE_JOBS {
        uuid id PK
        uuid user_id FK
        text board_id
        text status
        text hex_blob_key
        int flash_bytes
        int duration_ms
        timestamptz created_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_user_id FK
        text action
        text target_type
        uuid target_id
        jsonb metadata_safe
        timestamptz created_at
    }
```

### Notas de Integridade do Schema

- **Índices obrigatórios:** `(owner_id, updated_at DESC)` em `projects`, `(user_id, valid_until)` em `entitlements`, `(provider_event_id)` único em `billing_events` (idempotência de webhooks) e `(code_hash)` único em `semester_invites` (códigos nunca armazenados em texto puro).
- **Exclusão lógica (*soft delete*):** projetos excluídos recebem `deleted_at` com janela de recuperação de **30 dias** antes do expurgo físico definitivo no PostgreSQL e no R2.

---

## 2. Autenticação, Autorização (RBAC/ABAC) e Segurança

| Controle | Especificação Obrigatória |
| --- | --- |
| **Hash de senha** | **Argon2id** (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`) + pepper via variável de ambiente |
| **Cookies e tokens** | Access JWT curto (`15 min`) + Refresh token opaco rotativo (`14 dias`) em cookie `HttpOnly + Secure + SameSite=Lax` |
| **Detecção de reuso** | Se um refresh token já rotacionado for reutilizado, toda a família de sessões do usuário é revogada imediatamente |
| **2FA obrigatório** | **TOTP (RFC 6238)** obrigatório para contas com papel `admin`, com códigos de recuperação de uso único hasheados |
| **Limite de sessões** | `Passe Semestral LACOR`: máximo de **2 sessões simultâneas** (nova sessão revoga a mais antiga com aviso) |
| **Anti-IDOR rigoroso** | Toda rota que aceita `:id` aplica predicado explícito `WHERE id = $1 AND owner_id = $2` (ou escopo `org_id` verificado no servidor) |
| **Hardening HTTP** | `CSP` estrito, `HSTS`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, proteção CSRF por *double-submit* / origem |
| **Rate-limit** | Redis token bucket por IP e por `user_id`: login (`5/min`), resgate de convite (`10/hora`), compilação (`12/min`), upload (`20/min`) |

---

## 3. Sistema de Convites Semestrais da LACOR

Atendendo à diretriz estratégica aprovada, o acesso de ligantes da LACOR **não depende de e-mail institucional** nem de integração com sistemas da universidade:

```mermaid
stateDiagram-v2
    [*] --> Emitido : "Admin cria lote semestral (ex.: 2027.1)"
    Emitido --> Resgatado : "Ligante resgata com e-mail pessoal"
    Emitido --> Expirado : "Prazo de resgate vencido"
    Emitido --> Revogado : "Admin cancela codigo nao usado"
    Resgatado --> Ativo : "Entitlement lacor_member ate fim do semestre"
    Ativo --> Renovado : "Admin renova para proximo semestre (2027.2)"
    Ativo --> Expirado : "Fim da vigencia semestral"
    Ativo --> Revogado : "Admin revoga imediatamente (desligamento)"
    Expirado --> ReadOnly : "Projetos do aluno preservados (plano Free)"
    Revogado --> ReadOnly : "Projetos do aluno preservados (plano Free)"
```

### Regras Operacionais do Convite

1. **Formato do Código:** 128 bits de entropia formatados em Base32 legível (ex.: `LACOR-2027-XXXX-XXXX-XXXX`), exibidos **uma única vez** ao Admin no momento da emissão; o banco armazena somente `SHA-256(code + pepper)`.
2. **Emissão em Lote:** Admin seleciona `semester_label` (ex.: `2027.1`), quantidade (ex.: `30` convites), data de expiração do resgate e data de término do semestre; exporta CSV seguro com os códigos para entrega controlada aos ligantes.
3. **Resgate Único:** qualquer usuário autenticado com e-mail pessoal verificado resgata 1 código; o sistema cria atomicamente o registro em `entitlements` (`plan_code = 'lacor_member'`), marca `redeemed_at` e grava `audit_logs`.
4. **Revogação Instantânea e Não Destrutiva:** quando o semestre expira ou um ligante é desligado, ele **não perde os projetos criados** — apenas reverte automaticamente para os limites do plano `Free` (projetos extras ficam visíveis em modo somente leitura para exportação/consulta).

---

## 4. Arquitetura de Licenças, Entitlements e Assinaturas (Sem Preços)

> **Nota explícita:** nenhum valor monetário, tabela de preços ou desconto é definido neste documento. A arquitetura suporta qualquer política futura de precificação ou periodicidade (mensal, trimestral, semestral, anual ou passe de temporada de competição) **exclusivamente via configuração no servidor**.

### 4.1 Matriz de Capacidades (*Entitlements* Server-Side)

| Recurso / Capacidade | `free` (Externo Gratuito) | `lacor_member` (Passe Semestral) | `pro` (Assinatura — *preço a definir*) | `school` *(hook futuro)* | `admin` (Equipe Gestora) |
| --- | :---: | :---: | :---: | :---: | :---: |
| Bancada Dual `2D ↔ 3D` + Protoboard | Completo | Completo | Completo | Completo | Completo |
| **Grupo E (OLED SSD1306, LEDs, Buzzer, Passivos)** | **100% Free** | Completo | Completo | Completo | Completo |
| Catálogo básico (Uno, Nano, sensores didáticos) | Completo | Completo | Completo | Completo | Completo |
| Catálogo avançado IoT & Robótica (Heltec, SHT31, GPS, MG995, IR 5/8ch, LiPo) | Bloqueado *(visualizável)* | Completo | Completo | Configurável | Completo |
| ERC Preventivo completo (22 regras) | Básico | Completo | Completo | Completo | Completo |
| Simulação Arduino em `avr8js` (cliente) | Ideal | Ideal + Falhas | Ideal + Falhas | Configurável | Completo |
| Compilação real Docker `arduino-cli` | Cota básica | Cota ampliada | Cota ampliada | Cota por turma | Ilimitado |
| `QEMU` ESP32 / `ngspice-wasm` avançado | — | Liberado | Liberado | Configurável | Completo |
| Modelador CAD 3D Visual + STL/DXF | Básico | Completo | Completo | Completo | Completo |
| **Code-CAD + ECAD↔MCAD ilimitado + Montagem 3D** | Limite inicial | Completo | Completo | Completo | Completo |
| Física avançada (atrito, luz, ruído, rampas, sumô, braço FK/IK, drone, combate) | Cenários base | Completo | Completo | Configurável | Completo |
| **Editor de Componentes & Editor de Arenas (UGC)** | Privado (limite) | Completo | Completo | Por turma | Completo |
| Nº de projetos ativos em nuvem | Cota inicial | Cota ampliada | Cota ampliada | Por aluno | Ilimitado |
| Gestão de convites, catálogo e auditoria | — | — | — | Painel professor | Completo (`2FA`) |

### 4.2 Interface Agnóstica de Cobrança (`BillingAdapter`)

O domínio da aplicação **nunca** chama SDKs de gateway diretamente. Toda comunicação passa por uma interface limpa:

- `createCheckoutSession(userId, planCode, cycle): Promise<{ checkoutUrl: string }>`
- `createCustomerPortalSession(userId): Promise<{ portalUrl: string }>`
- `verifyAndParseWebhook(rawBody, signatureHeader): Promise<NormalizedBillingEvent>`
- `cancelAtPeriodEnd(externalSubId): Promise<void>`

**Regras obrigatórias de segurança financeira e consistência:**
1. **Idempotência de webhook:** todo evento recebido é inserido em `billing_events` com `UNIQUE(provider_event_id)`; entregas duplicadas retornam `200 OK` sem reprocessar.
2. **Fonte de verdade de entitlements:** um `downgrade` por inadimplência entra em *grace period* configurável (ex.: 5 dias) antes de reverter `entitlements` para `free` — **jamais** apaga projetos do usuário.
3. **Verificação exclusiva no servidor:** o frontend usa `GET /v1/me/entitlements` apenas para exibir/ocultar UI; toda ação protegida (`POST /v1/compile`, criação acima da cota, exportação Pro) é validada novamente na API.

---

## 5. Conformidade LGPD (Lei nº 13.709/2018)

- **Minimização de dados:** coletamos apenas e-mail pessoal, nome de exibição, hash de senha e projetos/configurações estritamente necessários ao funcionamento. Nenhum dado acadêmico, CPF (exceto se exigido futuramente pelo gateway fiscal de cobrança) ou e-mail universitário é exigido na conta gratuita ou no Passe LACOR.
- **Direitos do titular (endpoints dedicados):**
  - *Exportação (portabilidade):* botão **Exportar Todos os Meus Dados (.zip)** contendo projetos `.lacorproj.json` v2, peças customizadas e metadados de conta.
  - *Exclusão (direito ao esquecimento):* exclusão de conta com confirmação em duas etapas, revogando sessões e agendando limpeza física de blobs no R2 e registros em `30 dias` (preservando apenas logs fiscais/legais anonimizados quando obrigatórios).
- **Retenção de logs:** logs técnicos operacionais expiram em `30 dias`; logs de auditoria administrativa de convites/segurança ficam retidos por `12 meses`.
- **Consentimento de cookies:** somente cookies estritamente necessários de sessão/CSRF por padrão — zero trackers de terceiros ou publicidade.

---

## 6. Governança de Licenças e Propriedade Intelectual (Pendências Abertas)

Embora o repositório esteja público atualmente por decisão explícita do titular da conta (com `LICENSE` declarando *All Rights Reserved* e `private: true` / `license: "UNLICENSED"` nos 7 workspaces), o produto final comercial exige concluir os itens já documentados em `docs/publication/`:

1. Formalizar os **6 itens** de `LACOR_AUTHORIZATION_CHECKLIST.md` (cadeia de titularidade conforme **Lei nº 9.609/1998, art. 4º**, eventuais contribuições de ligantes e autorização escrita de uso da marca/nome `LACOR`).
2. Submeter `PRIVATE-LICENSE-DRAFT.md` e os futuros **Termos de Uso / Política de Privacidade SaaS** à revisão de advogado brasileiro especializado em PI/software.
3. Avaliar o **registro facultativo de programa de computador no INPI** ao atingir a versão `V1.0` estável, como evidência adicional de autoria e data.
4. Resolver em branch dedicada os **7 alertas atuais do Dependabot** (especialmente `zod` High em runtime via upgrade controlado para `zod@4.x` e `vitest@5.x` em dev).
5. Manter no CI o gate contínuo `npm run check:licenses` (Zero GPL/LGPL/AGPL no bundle cliente) + `npm run check:dlp` + geração de SBOM CycloneDX 1.5 a cada release.
