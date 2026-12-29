# Inicio: "Por llamar" muestra hasta 3 citas por día

- Módulo: reception
- Estado: aprobado
- ID: SPEC-reception-home-calls-per-day
- Riesgo: bajo (solo presentación, datos ficticios)
- Ruta: SDD-LITE (contradice una regla de una spec firmada)
- Fase actual: Fase 1

## Objetivo

Que recepción vea las llamadas de "Mañana" sin abrir nada. Con los datos de prueba hay 4 sin confirmar hoy y 4 mañana, y el límite de 3 para toda la lista deja todas las de mañana ocultas.

Pedido del usuario: «sí, mostrá 3 por día»

## Alcance

- Sustituye: RN-06 y AC-08 de `docs/specs/reception-home.md`, solo para "Por llamar". Esa spec no se edita.
- Incluye: límite de 3 por día en "Por llamar".
- No incluye: cambios en "Por cobrar", en el mensaje "Todo al día", en el orden ni en el contenido de cada cita.

## Requisitos

1. "Hoy" y "Mañana" muestran cada uno como máximo 3 citas sin confirmar.
2. El resto de cada día se abre con su propio "Ver N más", debajo de ese día.
3. Un día sin citas sin confirmar no muestra su rótulo.

## Criterios de aceptación

- [x] Dadas 4 citas sin confirmar hoy y 4 mañana, entonces se ven 3 de cada día y cada día ofrece "Ver 1 más".
- [x] Dado un día con 3 citas o menos, entonces ese día no muestra "Ver N más".
- [x] Dados más de 3 saldos, entonces "Por cobrar" sigue mostrando 3 y "Ver N más".

## Diseño técnico

- `modules/reception/components/TodoList.tsx`: el límite de "Por llamar" se aplica dentro de cada día, con `<details>` nativo como hoy.

## Reutilización

`MAX_VISIBLE`, el `<details>` y `CallItem` existentes. Sin componentes ni paquetes nuevos.

## Tests

`modules/reception/components/TodoList.test.tsx`: límite por día, "Ver N más" por día, día sin "Ver N más" y "Por cobrar" sin cambios.

## Plan de tareas

### Fase 1

- [x] T1 — Límite de 3 por día en "Por llamar" · archivos: `modules/reception/components/TodoList.tsx`, `modules/reception/components/TodoList.test.tsx` · depende de: `reception-home` · secuencial
