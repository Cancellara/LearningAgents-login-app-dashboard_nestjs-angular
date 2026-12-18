# T10 · Recuperar contraseña: forgot/reset + @nestjs/mail (Ethereal/log)

## Objetivo
Flujo completo de recuperación de contraseña: endpoint de solicitud (anti-enumeración) con envío de email vía `@nestjs/mail` (Ethereal en `smtp`, consola en `log`) y endpoint de aplicación del reset con token de un solo uso.

## Contexto
- `specs/04-api-contracts.md` §1 (forgot/reset y `GET /auth/me` ya en T08); `specs/03-data-model.md` §2 (`password_reset_tokens`); ADR-013 (mail + tokens hasheados); `specs/05-cross-cutting.md` §1 (auditoría sin PII excesiva).
- **Depende de**: T08 (AuthModule, CredentialsService, UsersRepository). Paralela con T09/T11.

## Alcance
- **Incluye**: migración `M0003_create_password_reset_tokens`, `auth/password-reset-token.entity.ts`, `auth/reset-token.service.ts` (generar/validar/consumir), `auth/mail.service.ts` + `MailModule.forRootAsync` en app.module, plantilla de email, `auth/password-reset.controller.ts` (forgot/reset), schemas Zod, tests unit + e2e.
- **No incluye**: UI de forgot/reset (T17), Ethereal real en CI.

## Requisitos
1. `POST /api/auth/forgot-password` con email → **202** `{ message: "Si el email existe, se ha enviado un enlace de recuperación" }` **siempre** (exista o no); throttle 5/min.
2. Si el email existe (y el usuario está activo): se crea token `crypto.randomBytes(32).toString('hex')` (64 chars), se guarda **solo su SHA-256** en `password_reset_tokens` (`user_id`, `token_hash`, `expires_at = now()+30min`, `used_at NULL`), y se envía email con `{APP_URL}/reset-password?token=<64hex>` y asunto/contenido en castellano.
3. `MAIL_TRANSPORT=log` (default) → el email se loguea con `Logger` (asunto + cuerpo con el enlace; nunca el token va a logs externos, solo al logger local); `MAIL_TRANSPORT=smtp` → `SmtpTransport({ url: SMTP_URL, pool: true })` hacia Ethereal y se loguea la URL de vista previa de Ethereal si el transporte la devuelve.
4. `POST /api/auth/reset-password` con `{ token, password }` (password con política 8+/Aa1) → **204**: actualiza `password_hash` (scrypt) **y revoca todos los refresh tokens del usuario** (`revokeUserRefreshTokens`); token marcado `used_at`.
5. Token inválido/expirado/usado → **400** «El enlace de recuperación no es válido o ha expirado».
6. Al insertar un token nuevo, se purgan los expirados viejos (limpieza oportunista).
7. El email usa plantilla HTML simple + alternativa texto (con el enlace visible), en castellano, con la paleta de marca como acento.
8. Comentarios en castellano explicando anti-enumeración, hash del token y un solo uso.

## Diseño
- **Ficheros**:
  - `backend/src/migrations/M0003_create_password_reset_tokens.ts` — tabla §2 de `03-data-model` (unique `token_hash`).
  - `backend/src/auth/password-reset-token.entity.ts`.
  - `backend/src/auth/reset-token.service.ts` — `createForUser(userId): Promise<string /* token plano */>` (hashea antes de guardar); `consume(token): Promise<userId | null>` (busca por hash, exige `used_at NULL` y `expires_at > now`, marca `used_at`); `cleanExpired()`.
  - `backend/src/auth/mail.service.ts` — `sendPasswordResetEmail(toEmail, resetLink)`: `MailerService`/API de `@nestjs/mail` con plantilla `reset-password`; captura la URL de preview de Ethereal para loguearla.
  - `backend/src/mail/templates/` — plantilla (layout + contenido) según `FileTemplateEngine` de `@nestjs/mail` (verificar estructura requerida por la doc oficial).
  - `backend/src/auth/password-reset.controller.ts` — `@Public()`, los dos endpoints, throttle.
  - `backend/src/auth/auth.schemas.ts` — añade `forgotPasswordSchema`, `resetPasswordSchema`.
  - `backend/src/app.module.ts` — `MailModule.forRootAsync({ useFactory: () => ({ transport: mailTransport(env), templates: new FileTemplateEngine({...}), from: env.MAIL_FROM }) })` según ADR-13/doc de `@nestjs/mail`.
- **Errores y límites**: email inexistente → mismo 202 (req. 1); carrera de dos resets con el mismo token → uno gana (UPDATE condicional como en `markRefreshTokenUsed`); contraseña inválida → 400 (Zod) sin consumir el token.

## Criterios de aceptación
- Dado email no registrado, cuando forgot-password, entonces **202** y **ninguna** fila en `password_reset_tokens`.
- Dado email registrado, cuando forgot-password, entonces **202** + fila con `token_hash` (≠ token plano) + email logueado con enlace.
- Dado token válido, cuando reset-password, entonces **204**; login con la nueva contraseña → 200 y el refresh anterior → 401 (revocado).
- Dado el mismo token usado una segunda vez, cuando reset-password, entonces **400**.
- Dado token con `expires_at` en el pasado (fixture), cuando reset-password, entonces **400**.

## Plan de pruebas
- **Unit**: `reset-token.service.spec.ts` (hash único, consumo único — dos consumes → segundo `null`, expirado → `null`); `mail.service.spec.ts` (con transporte `log`: se llama al logger con el enlace).
- **e2e** (`test/password-reset.e2e-spec.ts`, BD): los 5 criterios end-to-end (registro → forgot → leer token del log capturado o de la BD deshasheada vía fixture → reset → login nueva pass → refresh viejo 401).

## Riesgos y preguntas abiertas
- API exacta de `MailModule`/`FileTemplateEngine` (NestJS 12) ya consultada en Fase 2 (docs.nestjs.com/application/mail); verificar firma de `sendMail` al implementar.
- Obtención del token en el e2e: en `log` transport, capturar el argumento del logger mockeado; alternativa: exponer el token solo en tests vía inyección del `ResetTokenService`.

## Definición de hecho
- [ ] Migración M0003 aplicada.
- [ ] Forgot/reset con anti-enumeración y uso único verificados.
- [ ] Mail en `log` funcionando; `smtp` documentado en `.env.example` (credenciales Ethereal las pone el usuario).
- [ ] Unit + e2e en verde; lint/build/CI verdes.
