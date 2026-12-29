# APP MADRE | Evidencias de revisión y reutilización

**Fecha:** 13/12/2026 · **Modo:** lectura de GitHub, sin cambios en repositorios, bases de datos o configuraciones.  
**Alcance:** árboles de `main`, archivos de base y migraciones. No se ejecutaron aplicaciones, pruebas, builds, conexión a Neon ni auditoría exhaustiva de seguridad. No se revisó un checkout local. No se copiaron datos, secretos ni firmas de aprobación entre repositorios.

## 1. Repositorios consultados

| Repositorio | Rama | Referencia verificada | Hallazgo |
|---|---|---|---|
| [ronalehm/AppMADRE](https://github.com/ronalehm/AppMADRE) | main | `a6b6df4a365b2e84a53e951d17e1ecfa00cce0d5` | Base de usuarios y perfiles; no aparecen módulos de dominio MADRE en el árbol publicado. Las otras ramas listadas eran de Dependabot. |
| [mentecdev-tech/lab-lansier](https://github.com/mentecdev-tech/lab-lansier) | main | `449933b661cb4d25320c7fa6d5768ea94cdb90a0` | Base visual y modular de referencia; no se acredita aquí un flujo clínico ni un diseño específico de operaciones de laboratorio. |

Ambos árboles se consultaron completos (no truncados). Las referencias de archivos siguientes se fijan a los identificadores devueltos por GitHub. El acceso a estos repositorios es privado/restringido; los enlaces requieren permisos.

## 2. Estructura de datos existente en AppMADRE publicado

| Migración | Tabla / cambios | Propósito |
|---|---|---|
| [0001_app_users.sql](https://github.com/ronalehm/AppMADRE/blob/a6b6df4a365b2e84a53e951d17e1ecfa00cce0d5/db/migrations/0001_app_users.sql) | `app_users`: UUID, Clerk ID, email único normalizado, nombres, apellidos, role, status, invitation_id, timestamps | Identidad de acceso; roles `user`, `admin`, `superadmin` |
| [0002_user_profiles.sql](https://github.com/ronalehm/AppMADRE/blob/a6b6df4a365b2e84a53e951d17e1ecfa00cce0d5/db/migrations/0002_user_profiles.sql) | `user_profiles`: FK/PK user_id, phone, job_title, company, birthday, website, note, updated_at | Perfil de cuenta, no ficha de paciente |
| [0003_user_profiles_phone_type.sql](https://github.com/ronalehm/AppMADRE/blob/a6b6df4a365b2e84a53e951d17e1ecfa00cce0d5/db/migrations/0003_user_profiles_phone_type.sql) | `phone_type`: personal/work/home | Tipo de teléfono de cuenta |
| [0004_user_profile_custom_fields.sql](https://github.com/ronalehm/AppMADRE/blob/a6b6df4a365b2e84a53e951d17e1ecfa00cce0d5/db/migrations/0004_user_profile_custom_fields.sql) | `user_profile_custom_fields`: id, user_id, label, value, position, timestamps; constraints de unicidad y longitud | Campos adicionales de perfil |
| [0005_app_users_clerk_deleted_user_id.sql](https://github.com/ronalehm/AppMADRE/blob/a6b6df4a365b2e84a53e951d17e1ecfa00cce0d5/db/migrations/0005_app_users_clerk_deleted_user_id.sql) | `app_users.clerk_deleted_user_id` | Trazabilidad de eliminación en Clerk |

Los campos de cuenta no son fuente de verdad de identidad del paciente. El hecho de que una cuenta de usuario tenga correo/teléfono no modifica el requisito de ficha del paciente. El catálogo aportado menciona expresamente `demo-catalog.ts` y `0010_madre_reception_catalog.sql` como correspondencia local. No se localizaron esos archivos en el árbol publicado. La brecha de evidencia es importante: Claude debe inspeccionar el proyecto local, sin asumir que las estructuras del dominio deben crearse desde cero ni ejecutar las migraciones de manera automática.

## 3. Referencia visual y modular de Lab Lansier

| Evidencia de código | Patrón comprobado | Recomendación |
|---|---|---|
| [README.md](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/README.md), [package.json](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/package.json) | Next.js App Router, React, TypeScript, Clerk, Neon, Tailwind v4, shadcn/Base UI, Zod, TanStack, Lucide | Reutilizar stack y componentes ya disponibles en destino; no fijar nuevas versiones por analogía |
| [app/globals.css](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/app/globals.css) | Tokens claro/oscuro, tipografía SF Pro por nombre de sistema / Inter, sombras, radios, movimiento, densidad | AppMADRE tiene el mismo blob CSS (`a70b82dc5c06b7e27498dd872bddebba67f12cc5`); adaptar tokens de marca en el destino tras validar paleta |
| [app/layout.tsx](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/app/layout.tsx) | Inter de respaldo, preferencias de tema antes de hidratación, proveedor de autenticación | Conservar comportamiento de base y adaptar metadata de marca según alcance |
| [app/dashboard/layout.tsx](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/app/dashboard/layout.tsx) | SidebarProvider, sidebar 260/64, fondo neutro, contenido central; menú móvil como sheet; `requirePermission` | Desktop First sobre este patrón; no reescribir shell si ya cumple |
| [components/shared/AppSidebar.tsx](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/components/shared/AppSidebar.tsx), [lib/navigation.ts](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/lib/navigation.ts) | Navegación por rol, iconos, colapso, usuario inferior; ítems Inicio/Usuarios | Reutilizar estructura, no navegación ni marca original; extender permisos según aprobación |
| [modules/users/components/UsersView.tsx](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/modules/users/components/UsersView.tsx) | Tabla, búsqueda con debounce, filtros, paginación, panel de detalle, diálogos, estados de error y acciones | Patrón de listados para pacientes/contrataciones/pagos; no copiar campos ni lógica de usuarios |
| [tsconfig.json](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/tsconfig.json) | `strict: true`, alias `@/*`, noEmit | Mantener tipado estricto y convenciones del destino |
| [docs/specs/users-management-design.md](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/docs/specs/users-management-design.md) | Escala tipográfica 32/22/17/14/13/12 px, referencia 1440×900, accesibilidad, componentes y tokens | Referencia visual de base. No es aprobación de un diseño MADRE |
| [docs/evidence/auth-dashboard-design.md](https://github.com/mentecdev-tech/lab-lansier/blob/449933b661cb4d25320c7fa6d5768ea94cdb90a0/docs/evidence/auth-dashboard-design.md) | Evidencias históricas de validación del shell, tema, usuario y regresión | Consultar como antecedente; no reutilizar firmas, aprobaciones ni declarar pruebas en MADRE |

La recomendación es **reutilizar/adaptar** en destino antes de extraer o portar código. Las mejoras transversales se gestionan según Template Evolution; no se ha identificado necesidad de transferir código desde Lansier a AppMADRE porque el patrón base ya existe en el árbol publicado. La revisión no verificó `mentec-governance` vigente, la rama local, una pantalla ejecutada ni las pruebas actuales: Claude debe hacerlo bajo el gobierno del destino, sin saltarse gates. No hacer merge entre repositorios ni cherry-pick ciego.

## 4. Pendientes de verificación antes de SPEC

| Verificación | Evidencia esperada |
|---|---|
| Identidad, rama, commit y cambios locales de AppMADRE | Referencias verificables, sin tocar otros proyectos |
| Datos del dominio y migración `0010_madre_reception_catalog.sql` | Inventario real de tablas/columnas/constraints y equivalencia con D01–D15 |
| Catálogo y condiciones | 32 códigos y valores aprobados, sin restaurar el flujo histórico de la guía Excel |
| Gobierno actual del proyecto | Leer instrucciones del repo y reglas de aprobación vigentes; no heredar firmas de plantilla |
| Identidad de marca MADRE | Diseño anterior/activo de marca autorizado, paleta extraída y validada; solo usar colores del diseño anterior |
| QA de escritorio | Capturas reales 1440×900 y resoluciones de trabajo propuestas, interacción y estados; no inferir de CSS únicamente |
| P01/P02 | Reglas de negocio aprobadas antes de implementar |

No se recibió un archivo nuevo del diseño anterior en los adjuntos disponibles. Las imágenes comerciales existentes y los diagramas históricos no se consideran sustitutos del archivo de diseño para extraer una paleta oficial. No se realizó extracción de HEX ni se aprobaron colores nuevos.
