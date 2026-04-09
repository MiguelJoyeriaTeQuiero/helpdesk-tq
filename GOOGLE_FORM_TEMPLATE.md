# Instrucciones: Crear el Google Form de Satisfacción IT

Sigue estos pasos para crear el formulario de satisfacción mensual que se enviará a los directores de tienda.

---

## Paso 1: Acceder a Google Forms

1. Abre tu navegador y ve a **[forms.google.com](https://forms.google.com)**
2. Asegúrate de estar con la cuenta de Google corporativa de TQ Joyería
3. Haz clic en **"Formulario en blanco"** (el icono con el símbolo `+`)

---

## Paso 2: Configurar el formulario

### Título y descripción

1. Haz clic en "Formulario sin título" y escribe:
   ```
   Encuesta de Satisfacción IT — TQ Joyería
   ```
2. En el campo de descripción escribe:
   ```
   Por favor, dedica 2 minutos a valorar el desempeño del equipo IT este mes.
   Tu opinión nos ayuda a mejorar el servicio en todas las tiendas.
   ```

---

## Paso 3: Añadir las preguntas

### Pregunta 1: Nombre del director

1. Haz clic en el campo "Pregunta sin título"
2. Escribe: `Nombre del director`
3. Cambia el tipo a **"Respuesta corta"** (en el menú desplegable de tipo de pregunta)
4. Activa el interruptor **"Obligatoria"** (esquina inferior derecha de la pregunta)

---

### Pregunta 2: Puntuación del desempeño IT

1. Haz clic en el botón `+` (añadir pregunta)
2. Escribe: `Puntuación del desempeño IT este mes`
3. Cambia el tipo a **"Escala lineal"**
4. Configura la escala:
   - Mínimo: **1** — Etiqueta: `Muy deficiente`
   - Máximo: **5** — Etiqueta: `Excelente`
5. Activa **"Obligatoria"**

---

### Pregunta 3: Qué ha funcionado bien

1. Haz clic en `+` (añadir pregunta)
2. Escribe: `¿Qué ha funcionado bien este mes?`
3. Cambia el tipo a **"Párrafo"**
4. Esta pregunta puede ser **opcional** (no marcar "Obligatoria")
5. Añade una descripción de ayuda (icono `...` > "Descripción"):
   ```
   Comparte qué aspectos del soporte IT han funcionado correctamente.
   ```

---

### Pregunta 4: Qué podría mejorar

1. Haz clic en `+` (añadir pregunta)
2. Escribe: `¿Qué podría mejorar?`
3. Cambia el tipo a **"Párrafo"**
4. Esta pregunta puede ser **opcional**
5. Añade descripción de ayuda:
   ```
   Indica cualquier área donde el equipo IT pueda mejorar su servicio.
   ```

---

## Paso 4: Personalizar el formulario

1. Haz clic en el icono de **paleta** (arriba a la derecha) para personalizar los colores
2. Selecciona el color **azul oscuro** (#1e3a5f o el más cercano) como color del encabezado
3. Opcionalmente añade el logo de TQ Joyería en el encabezado (icono de imagen)

---

## Paso 5: Configurar las opciones del formulario

1. Haz clic en el icono de **engranaje** (Configuración, arriba a la derecha)
2. En la pestaña "Presentación":
   - Activa "Mostrar barra de progreso"
   - En el mensaje de confirmación escribe:
     ```
     ¡Gracias por tu valoración! Tu opinión es muy importante para nosotros.
     ```
3. En la pestaña "Respuestas":
   - Activa "Recopilar direcciones de correo electrónico" (opcional, según política)
4. Haz clic en **"Guardar"**

---

## Paso 6: Obtener el enlace para compartir

1. Haz clic en el botón **"Enviar"** (esquina superior derecha)
2. Selecciona el icono de **cadena/enlace** (segunda pestaña)
3. Activa "Acortar URL" si lo deseas
4. Haz clic en **"Copiar"**
5. **Pega este enlace en la configuración de HelpDesk TQ**:
   - Ve al panel admin → Encuestas → Configuración
   - Pega la URL en el campo "URL del Google Form"
   - Haz clic en "Guardar configuración"

---

## Paso 7: Ver las respuestas

- Las respuestas se guardan automáticamente en Google Forms
- Puedes verlas en: Formulario → pestaña **"Respuestas"**
- También puedes exportarlas a Google Sheets con el icono de hoja de cálculo verde
- **Registra manualmente** las puntuaciones en HelpDesk TQ para alimentar los KPIs:
  - Panel admin → Encuestas → Respuestas → "Registrar respuesta manual"

---

## Resumen del formulario final

| # | Pregunta | Tipo | Obligatoria |
|---|----------|------|-------------|
| 1 | Nombre del director | Respuesta corta | Sí |
| 2 | Puntuación del desempeño IT este mes | Escala lineal (1-5) | Sí |
| 3 | ¿Qué ha funcionado bien? | Párrafo | No |
| 4 | ¿Qué podría mejorar? | Párrafo | No |

---

> **Nota:** El equipo IT recibirá los resultados agregados en el Dashboard de KPIs de HelpDesk TQ una vez registradas las respuestas manualmente.
