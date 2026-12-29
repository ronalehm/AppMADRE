# Registro UAT: users-madre-roles (INC-01 · Roles y permisos de MADRE)

Formato: `docs/forms/uat.md` (secciones 5, 6 y 8). Reglas: `docs/SETUP.md`, «UAT y cambios solicitados».

## Portada

- Iniciativa: INC-01 · Roles y permisos de MADRE
- PR: #7 · https://github.com/ronalehm/AppMADRE/pull/7
- Rama: `feat/madre-roles`
- Commit probado: `c475e4a`
- URL probada: http://localhost:3001 (el brief decía 3000; corregido por el validador)
- Fecha: 29/12/2026
- Validador de Producto: Ronald Lora
- Modalidad: ASISTIDA, pruebas por pantalla

## Gate de inicio de ronda

- gate: obligatorio
- Justificación: la iniciativa cambia roles y permisos de la aplicación (`docs/SETUP.md`, «Obligatoriedad y "UAT no aplicable"»).
- alcance: PR
- PR: #7 · Rama: `feat/madre-roles` · Commit exacto: `c475e4a`
- Datos para empezar: URL http://localhost:3001 · Commit exacto `c475e4a` · Casos UAT-01 a UAT-06 · Validador Ronald Lora
- Anotación del entorno: `docs/evidence/environment.md`

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | Cumplida: PR #7, `feat/madre-roles`, `c475e4a` |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | APROBADO del reviewer, según informó el responsable (el veredicto no está archivado) |
| 3 | Copia local o entorno de pruebas del commit del PR | Cumplida: entorno local, commit `c475e4a` |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | Cumplida: anotación vigente en `docs/evidence/environment.md` |
| 5 | Alcance funcional y casos UAT disponibles para el Orchestrator | Cumplida: el orchestrator entregó el alcance y los casos en el brief de la ronda |
| 6 | Instrucciones sencillas para el usuario funcional | Cumplida: product guió las pruebas por pantalla en modalidad ASISTIDA; el validador probó sin operar Git ni ejecutar procesos técnicos para los casos |

### Revisión técnica y versión

- Revisión técnica: APROBADO del reviewer, según informó el responsable (el veredicto no está archivado).
- Entre `82c19f3` y `c475e4a` no cambió código de la aplicación según el resumen (sí un test de hooks, documentos y agentes).
- El usuario ejecutó `git diff --name-only 6cc1731 c475e4a` y solo salieron archivos de `.claude/` y `docs/`.

### Entorno

- Entorno: local. Anotación vigente en `docs/evidence/environment.md`.
- Migración 0006 aplicada (`npm run db:migrate` mostró SKIP para 0006).

## Registro UAT compacto

Entorno verificado: local, http://localhost:3001. alcance: PR.

Verificación de código (una vez por ronda y funcionalidad): sin dato.

### Pruebas

#### Automatizadas

sin dato.

#### Manuales

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| UAT-01 | manual | PASS | `c475e4a` | Admin cambia un user a Psicólogo y Recepción; la tabla muestra la etiqueta | sin dato |
| UAT-02 | manual | PASS | `c475e4a` | Admin invita Recepción y Psicólogo, no Admin | sin dato |
| UAT-03 | manual | PASS | `c475e4a` | Superadmin no aparece como rol asignable | sin dato |
| UAT-04 | manual | PASS | `c475e4a` | Recepción y Psicólogo entran al panel, sin acceso a Usuarios | sin dato |
| UAT-05 | manual | PASS | `c475e4a` | Marca «También atiende como psicólogo» en un admin; persiste y sigue gestionando usuarios | sin dato |
| UAT-06 | manual | PASS | `c475e4a` | Nadie cambia su propio rol ni marca; un admin no edita a otro admin | sin dato |

Estado de ciclo de vida de UAT-01 a UAT-06: 2. resultado manual confirmado.

**Resultado general: PASS.**

### Observaciones (12 campos)

Ninguna.

| ID | Prueba relacionada | Descripción | Clasificación | Prioridad | Decisión | Autorización | Implementación (PR y/o ticket) | Regresión | Aceptación | Responsable / asignado | Estado de ciclo de vida |
|---|---|---|---|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — | — | — | — | — |

### Estados de ciclo de vida

1. resultado automatizado
2. resultado manual confirmado
3. evidencia pendiente
4. mejora solicitada
5. cambio autorizado
6. cambio implementado y revisado
7. revalidación funcional aceptada

## Resumen de cierre

```md
Funcionalidad o iniciativa: INC-01 · Roles y permisos de MADRE
URL: http://localhost:3001
Commit: c475e4a
Validador: Ronald Lora

Resultados (una línea por funcionalidad):
- UAT-01 · Admin cambia un user a Psicólogo y Recepción; la tabla muestra la etiqueta · PASS
- UAT-02 · Admin invita Recepción y Psicólogo, no Admin · PASS
- UAT-03 · Superadmin no aparece como rol asignable · PASS
- UAT-04 · Recepción y Psicólogo entran al panel, sin acceso a Usuarios · PASS
- UAT-05 · Marca «También atiende como psicólogo» en un admin; persiste y sigue gestionando usuarios · PASS
- UAT-06 · Nadie cambia su propio rol ni marca; un admin no edita a otro admin · PASS

Observaciones:
- Ninguna.

Pendientes o bloqueados:
- Developer original: PENDIENTE · orchestrator
- Publicador: PENDIENTE · orchestrator
- Gate de liberación a DEV Beta: PENDIENTE · DevOps / Integrador
- Datos de prueba que quedaron (un segundo admin, que es el usuario de UAT-01; la marca de psicólogo en el admin; dos invitaciones +clerk_test): PENDIENTE · responsable técnico, limpieza si hace falta
Aceptación: sí
Nota: este resumen no autoriza cambios.
```

## Aceptación funcional

- Sí: Producto (Ronald Lora) acepta INC-01 en la versión `c475e4a`.
- Esta aceptación no aprueba specs ni autoriza cambios, merge, despliegue o liberación.
