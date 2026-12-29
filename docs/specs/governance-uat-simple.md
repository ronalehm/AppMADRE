# UAT simple y validación única del entorno

- Módulo: governance
- Estado: aprobado
- ID: SPEC-governance-uat-simple
- Riesgo: alto (cambia reglas de gobierno y relaja controles de evidencia de la UAT)
- Ruta: SDD-ADVANCED (disparador: `docs/SETUP.md`, agentes y hooks)
- Fase actual: Fase 1

## Objetivo
Que la UAT sea corta para quien valida y que el entorno se valide una vez, al montar el proyecto, en lugar de acreditarse en cada ronda. La plantilla es genérica: la regla vale para cualquier proyecto; Clerk y Neon son los ejemplos de este.

## Pedido del usuario (textual)
1. "Regla inicial de todo proyecto: validar el entorno (Clerk, Neon, que funcione) al montarlo y dejarlo anotado. No se repite mientras no cambie la configuración."
2. "UAT simple: para empezar, URL, commit y casos; del validador, solo el nombre; sin pedir evidencia del entorno."
3. "Una funcionalidad por vez: qué hacer, qué debe pasar, pasó (sí / no / con observación)."
4. "Validación progresiva: lo que ya pasó no se vuelve a validar. Si algo falla, se corrige y se prueba esa parte, más lo que la corrección haya tocado."
5. "Al final, un resumen corto."

Pedido adicional (donde precisa las respuestas visibles de 3, manda este):

> "Cambiar la lógica del agente product (.claude/agents/product.md y docs/uat/product-agent.md, y docs/SETUP.md donde lo contradiga). Objetivo: UAT simple, centrada en funcionalidades vistas por el usuario.
> - Para empezar: URL, commit y casos. Del validador, solo el nombre.
> - El entorno se valida una vez al montar el proyecto; no se vuelve a pedir.
> - Una card por funcionalidad: qué hacer y qué debe pasar.
> - Una sola respuesta: pasa / no pasa / con observación. Si pasa, sigue sola con la siguiente, sin menú entre pasos.
> - Sin consola ni códigos de salida para pruebas por pantalla.
> - Lo que pasó no se repite, salvo que una corrección lo haya tocado.
> - Si algo falla, anotar qué se vio y seguir con lo independiente.
> - Al final, un resumen corto."

## Qué ya existe
| Punto | Hoy | Acción |
|---|---|---|
| 1 | SETUP «Entorno» verifica al inicio de cada ronda y repite ante cambios de configuración, credenciales, conexión, roles, sesión o versión del código. No hay anotación por proyecto. | Cambiar |
| 2 | `product-agent.md` §3 exige 6 evidencias del EUA y detiene la ronda sin ellas; `orchestrator.md` §6.2 pide un brief extenso. | Cambiar |
| 3 | SETUP 8.1 ya pide una prueba por interacción; el contrato usa card por paso, muchos campos y menú de 3 acciones. | Simplificar contrato |
| 4 | Ya cubierto: SETUP «Pruebas y observaciones» (repetir solo lo afectado) y «Trazabilidad por commit»; `product-agent.md` §2 opción 3. | No duplicar ni editar esas reglas |
| 5 | No cubierto: el cierre es el paquete extenso de `product-agent.md` §8. | Cambiar |
| Fallos (adicional) | Ya cubierto: SETUP «Bloqueos», con la excepción de riesgo crítico, seguridad o integridad. | Citar; no duplicar ni editar |
| Respuestas visibles (adicional) | SETUP «Resultados mostrados y estados internos» y el contrato ofrecen PASS / NO PASS / PASS CON OBSERVACIONES / NO EJECUTADO. | Cambiar |
| Una sola respuesta (adicional) | El contrato §4 trata un texto sin salida como evidencia insuficiente; SETUP «Trazabilidad y aceptación» y el adaptador niegan PASS por «afirmación genérica». | Precisar |

## Alcance y reglas
- Incluye: RN-01 a RN-09 en los archivos del plan.
- No incluye: cambios al hook `spec-approval.mjs`, al catálogo de comandos (C1 a C4), a los modos E1/E2, al reviewer, a las rutas SDD, a las aprobaciones o firmas, al gate de liberación a DEV Beta, a `.github/PULL_REQUEST_TEMPLATE.md`, a código de la aplicación ni a specs firmadas. No crea scripts de verificación del entorno ni automatiza la detección de cambios de configuración. No cambia PR #7.

- RN-01 (entorno): al montar un proyecto se valida que sus servicios funcionan y que las cuentas y bases de prueba están aisladas de producción, y se anota en `docs/evidence/environment.md`: quién, cuándo (o «sin dato»), servicios validados, resultado y aislamiento declarado. Sin evidencia adjunta ni secretos. Se repite solo si cambia la configuración (ver D3). Sin anotación vigente, la ronda no inicia y primero se valida el entorno.
- RN-02 (inicio): a la persona se le exige para empezar solo URL, commit exacto, casos y el nombre del validador. No se pide evidencia del entorno: `product` solo comprueba que exista la anotación de RN-01. Las demás condiciones del gate de inicio siguen vigentes y las cumple el equipo, no el validador: PR identificable con rama y commit, APROBADO del reviewer, entorno del commit preparado, aislamiento (por la anotación) e instrucciones sencillas.
- RN-03 (card): una card por funcionalidad, con tres bloques visibles: **Qué hacer** (incluye la URL donde probar), **Qué debe pasar** y **¿Pasa?**, con una sola respuesta: pasa / no pasa / con observación. Progreso «Funcionalidad n de m». «No pasa» y «con observación» exigen qué se vio. Mapeo: pasa = PASS, no pasa = FAIL, con observación = PASS CON OBSERVACIÓN. «Pasa» en respuesta a una card basta como evidencia manual de una prueba por pantalla: lo validado es su «Qué debe pasar», no una afirmación genérica, y no se piden capturas ni salida. No se asume resultado ante una respuesta ambigua. Tras «pasa» se muestra la card siguiente sin preguntar ni ofrecer menú; la card siguiente va en un mensaje posterior a la respuesta, nunca antes de ella.
- RN-04 (terminal): consola, comando, resultado esperado y código de salida aparecen solo si la funcionalidad no puede probarse por pantalla; se mantienen la validación de evidencia y las reglas de consola.
- RN-05 (progresiva): se aplica la regla existente de trazabilidad por commit. Lo que pasó queda vigente si el commit nuevo no lo toca; tras un fallo se prueba la parte corregida y lo que la corrección tocó.
- RN-06 (cierre): resumen corto en un único bloque: funcionalidad o iniciativa, URL, commit, nombre del validador, una línea por funcionalidad con su resultado, observaciones (ID, qué se esperaba, qué ocurrió, prioridad y decisión de Producto), pendientes o bloqueados, aceptación (sí/no) y la nota de que no autoriza cambios. El registro `docs/evidence/<slug>-uat.md` conserva sus 12 campos; lo técnico queda `PENDIENTE · <responsable>`. La prioridad y la decisión de Producto no se piden entre cards: se piden una vez, al cierre (ver D8). El mismo resumen sirve al pausar y para continuar una validación anterior.
- RN-07 (controles que se conservan): reviewer técnico; aislamiento de datos de prueba respecto de producción y de DEV Beta; revalidación de permisos, seguridad, integridad y aislamiento cuando un cambio toque su área; commit exacto en cada PASS; autorizaciones de spec y de gobierno y firmas SSH; aceptación funcional explícita; gate de liberación a DEV Beta. Si durante la ronda se observa que la URL es de producción o DEV Beta sin aislamiento, o hay datos reales, la ronda se detiene aunque exista la anotación.
- RN-08 (sustitución): esta spec sustituye, solo en lo indicado, decisiones firmadas sin editarlas: `governance-product-uat-commands.md` (RN-C12 y RN-C13: card por paso, menú de acciones y evidencia del EUA antes de la primera card; evidencia mínima del EUA de RN-C16 parte E1; AC-C21) y `governance-product-uat-agent.md` (RN-01 card; RN-03 y AC-13 solo en las etiquetas visibles de resultado; RN-07 paquete extenso en el chat; RN-08 en los datos exigidos para iniciar). El resto sigue vigente.
- RN-09 (fallo y continuidad): ante «no pasa» se anota lo que se vio y se aplica la regla «Bloqueos» de SETUP, citada y sin copiarla: se sigue con lo independiente, con su excepción de riesgo crítico, seguridad o integridad. Tras anotar la observación, también con «con observación», la card siguiente se muestra sin menú, salvo que aplique esa excepción.

## Diseño y dependencias
| Archivo | Cambio |
|---|---|
| `docs/SETUP.md` | §3 «UAT y cambios solicitados»: reemplazar el párrafo «Entorno» por RN-01; precisar RN-02 en «Gate de inicio de pruebas» (incluida la línea «Conciliaciones»); card de RN-03 en 8.1; etiquetas pasa / no pasa / con observación en «Resultados mostrados y estados internos» (estados internos y precedencia sin cambios); en «Trazabilidad y aceptación», precisar que «pasa» sobre una card no es afirmación genérica (RN-03); resumen de RN-06. RN-09 no requiere editar «Bloqueos». No tocar «Trazabilidad por commit», «Bloqueos», «Seguridad de DEV Beta» ni el gate de liberación. |
| `docs/uat/product-agent.md` | §1 (ASISTIDA: card por funcionalidad, sin «pega la salida» en pruebas por pantalla), §2 (la opción 2 ya no valida evidencia del EUA; la opción 3 recupera resultados por funcionalidad desde el resumen), §3 (anotación de RN-01 en lugar de las 6 evidencias), §4 (card RN-03, RN-04 y RN-09; la validación de evidencia de salida queda solo para terminal), §6 (último párrafo), §8 (resumen RN-06). §5 y §7 sin cambios. |
| `.claude/agents/product.md` | Alinear `description`, «Contrato», «Alcance y límites», «Bienvenida», «Identificación y brief», «Gate», «Card», «Resultados y estados», «Observaciones» y «Paquete» con el contrato, citándolo sin copiarlo. |
| `.claude/agents/orchestrator.md` | §6 pasos 2 y 3: brief mínimo (URL, commit, casos, nombre del validador) y completitud del resumen. El orquestador completa o marca `PENDIENTE` lo técnico (PR, rama, revisión, Developer, publicador, tickets) sin pedirlo al validador ni bloquear el inicio por Developer, publicador o Linear. |
| `.claude/hooks/spec-approval.test.mjs` | Actualizar solo la prueba AC-C21, que hoy exige «por paso», «Paso n de m» y las 3 acciones. No tocar DEMO-ADJ-01 ni las demás. |
| `docs/forms/uat.md` | Solo formato: casos en tres columnas, gate y resumen corto. Sin reglas (si las tuviera se reclasifica por D7). |
| `docs/evidence/environment.md` (nuevo) | Anotación de RN-01. Para este proyecto: declaración de Oztacen «Clerk y Neon validados al montar el proyecto»; fecha de montaje «sin dato» salvo que se aporte. |

Dependencias: ninguna de paquetes. `CLAUDE.md` y `reviewer.md` no requieren cambios.

## Fallos, seguridad y riesgos residuales
| Riesgo | Respuesta | Residual |
|---|---|---|
| La anotación es declarativa, sin evidencia | RN-07 detiene la ronda ante señales visibles | Nadie verifica que la declaración sea cierta ni que siga siendo cierta |
| Cambia la configuración y nadie actualiza la anotación | Quien cambia la configuración revalida y anota | No hay detección automática |
| Se eliminan comprobaciones del EUA (host Neon distinto de DEV/DEV Beta, emails sintéticos, claves `pk_test_`, runner solo con `.env.uat`) | Se declaran al montar como «aislado» | Una UAT podría correr sobre datos o entorno equivocados sin que `product` lo detecte |
| Menos datos para publicar o liberar | El gate de liberación no cambia | Los datos faltantes se completan después |

## Criterios de aceptación
- [x] AC-01 (RN-01) Dado SETUP §3, cuando se lee, entonces exige validar el entorno al montar, anotarlo y repetir solo ante cambio de configuración, sin nombrar Clerk o Neon más que como ejemplos.
- [x] AC-02 (RN-01) Dado `docs/evidence/environment.md`, cuando se lee, entonces contiene la declaración de Oztacen, sin secretos, datos personales de usuarios ni datos inventados.
- [x] AC-03 (RN-01, negativo) Dado un proyecto sin anotación vigente, cuando se pide una ronda, entonces el contrato indica que no inicia y que primero se valida el entorno.
- [ ] AC-04 (RN-02) Dado un brief con URL, commit, casos y nombre del validador y una anotación vigente, cuando `product` abre la ronda, entonces no pide rol, apellidos ni evidencia del entorno. Y dado que falte URL, commit, casos o nombre, pide solo ese dato.
- [x] AC-05 (RN-02, negativo) Dado un PR sin APROBADO del reviewer o sin commit exacto, cuando se intenta iniciar, entonces el contrato, el adaptador y el orquestador mantienen el bloqueo.
- [ ] AC-06 (RN-03, RN-04) Dada una funcionalidad de pantalla, cuando se muestra la card, entonces tiene solo Qué hacer, Qué debe pasar y ¿Pasa? (pasa / no pasa / con observación), con progreso n de m, sin consola, código de salida ni menú de acciones.
- [ ] AC-07 (RN-03, negativo) Dada una respuesta ambigua o un «no pasa» sin descripción, cuando `product` la recibe, entonces no asigna PASS ni cierra la funcionalidad.
- [x] AC-08 (RN-05) Dado el diff, cuando se revisa, entonces las reglas de trazabilidad por commit y de repetición de lo afectado siguen sin cambios ni copias.
- [ ] AC-09 (RN-06) Dado el cierre de una ronda, cuando `product` entrega, entonces es un único resumen con los campos de RN-06 y el orquestador lo acepta como completo.
- [x] AC-10 (RN-07, negativo) Dado el diff, cuando se revisa, entonces no se elimina ni debilita ningún control de RN-07.
- [x] AC-11 (RN-08) Dado el diff, cuando se revisa, entonces no cambia ninguna spec firmada, `approvals.jsonl` ni `spec-approval.mjs`, y `npx vitest run .claude/hooks` pasa.
- [ ] AC-12 (RN-03) Dada una card respondida con «pasa», cuando `product` contesta, entonces registra PASS y muestra la card siguiente sin preguntar, sin menú y sin pedir evidencia adicional; la card siguiente nunca aparece antes de la respuesta.
- [ ] AC-13 (RN-09) Dado un «no pasa» con lo observado y sin riesgo crítico, cuando `product` lo registra, entonces sigue con la siguiente funcionalidad independiente y no muestra las dependientes. Y dado un riesgo crítico, de seguridad o integridad, aplica la excepción de «Bloqueos».

## Trazabilidad
| RN | AC | Prueba |
|---|---|---|
| RN-01 | AC-01 a AC-03 | Revisión de contenido |
| RN-02 | AC-04, AC-05 | Revisión de contenido y sesión guiada |
| RN-03, RN-04 | AC-06, AC-07, AC-12 | `.claude/hooks/spec-approval.test.mjs` (AC-C21) y sesión guiada |
| RN-09 | AC-13 | Revisión del diff (cita sin copia) y sesión guiada |
| RN-05 | AC-08 | Revisión del diff |
| RN-06 | AC-09 | Sesión guiada |
| RN-07, RN-08 | AC-10, AC-11 | Revisión del diff y `npx vitest run .claude/hooks` |

## Tests
- Hooks: el comportamiento del hook no cambia, pero sus tests validan textos del contrato y del adaptador. Actualizar AC-C21 primero (debe fallar), luego los documentos; `npx vitest run .claude/hooks` en verde.
- AC-C21 nueva: contrato y adaptador contienen «Qué hacer», «Qué debe pasar», «¿Pasa?», «pasa / no pasa / con observación», «Funcionalidad n de m» y «mensaje posterior»; conserva las aserciones negativas actuales y agrega que ninguno contenga «Paso n de m», «1 continuar», «2 repetir» ni «3 registrar».
- Sesión guiada `claude --agent product` para AC-04, AC-06, AC-07, AC-09, AC-12 y AC-13; si no se ejecuta, se reporta NO EJECUTADO.
- Sin `npm run build`: no hay código de aplicación.
- UAT del propio cambio: no aplicable (gobierno y documentación, sin impacto visible en la aplicación); mantiene las verificaciones técnicas.

## Archivos sensibles
Ninguno.

## Cambios de gobierno
- `docs/SETUP.md`
- `docs/uat/product-agent.md`
- `.claude/agents/product.md`
- `.claude/agents/orchestrator.md`
- `.claude/hooks/spec-approval.test.mjs`

## Implementación respecto de PR #7
No en la rama `feat/madre-roles`: todo commit que se le suba entraría en PR #7 (se asume que PR #7 sale de esa rama; no se verificó contra el remoto). Usar rama y worktree propios desde `main`; los archivos de gobierno, `docs/forms/uat.md` y `docs/evidence/` no difieren entre `main` y `feat/madre-roles`. Las firmas están ligadas al checkout: copiar esta spec al worktree y aprobarla y autorizarla allí. Las sesiones abiertas deben reiniciarse para cargar las reglas nuevas.

## Plan de tareas
### Fase 1
- [x] T1 — Actualizar la fuente normativa (RN-01, RN-02, RN-03, RN-06, RN-07; cita de «Bloqueos» para RN-09 sin editarla) · archivos: `docs/SETUP.md` · depende de: — · secuencial (base)
- [x] T2 — Actualizar la prueba AC-C21, el contrato y el adaptador · archivos: `.claude/hooks/spec-approval.test.mjs`, `docs/uat/product-agent.md`, `.claude/agents/product.md` · depende de: T1 · paralelo
- [x] T3 — Brief mínimo y recepción del resumen · archivos: `.claude/agents/orchestrator.md` · depende de: T1 · paralelo
- [x] T4 — Formato operativo y anotación del entorno · archivos: `docs/forms/uat.md`, `docs/evidence/environment.md` · depende de: T1 · paralelo

## Preguntas abiertas
La spec ya está redactada con la opción recomendada; aprobarla la acepta.

1. D1 (card). Recomendado: card por funcionalidad de tres bloques, sin card por paso ni menú continuar/repetir/registrar. Alternativa: conservar ambos y solo acortar textos (no toca el test del hook, pero queda menos simple).
2. D2 (no pude probar). El pedido lista tres respuestas. Recomendado: no ofrecerla como opción, pero si el validador dice que no pudo probar, registrar NO EJECUTADO o BLOQUEADO según la causa, nunca PASS.
3. D3 (qué es «configuración»). Recomendado: variables de entorno, credenciales, conexión o rama de base de datos e instancia o proyecto de cada servicio. No lo son el commit, la sesión ni el rol del usuario de prueba. Esto retira «roles, sesión, versión del código» de la regla de entorno actual.
4. D4 (controles de aislamiento). El punto 2 elimina las comprobaciones listadas en la tabla de riesgos. ¿Se acepta ese riesgo residual?
5. D5 (paquete). Recomendado: el resumen corto reemplaza al paquete extenso del chat. Alternativa: resumen más paquete técnico a pedido.
6. D6 (PR #7). La UAT en curso lee el contrato del checkout donde se lanza `product`. Recomendado: integrar primero este cambio en `main` y lanzar `product` desde un checkout actualizado, probando la app en el commit de PR #7, sin agregar commits a ese PR. Si no se integra antes, INC-01 sigue con las reglas actuales: la declaración de Oztacen por sí sola no las reemplaza.
7. D7 («¿Empezamos?»). El contrato pregunta «¿Empezamos?» tras resumir la ronda, antes de la primera card. El pedido quita el menú entre pasos, no menciona esta pregunta. Recomendado: quitarla y mostrar la primera card junto al resumen (URL, commit, casos, validador). Alternativa: conservarla.
8. D8 (prioridad y decisión de observaciones). Siguen siendo de Producto. Recomendado: pedirlas una sola vez al cierre, antes del resumen; lo que no responda queda `PENDIENTE · Producto`. Alternativa: pedirlas al registrar cada observación (agrega preguntas entre cards).

## Definition of Done
AC con evidencia en el veredicto del reviewer; lo no ejecutado figura como NO EJECUTADO con su motivo.
