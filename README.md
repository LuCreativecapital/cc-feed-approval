# Feed approval widget (Notion)

Grilla tipo Instagram para aprobar posts del "Content Calendar" de Notion.

## Setup (10 min)
1. **Integración**: https://www.notion.so/my-integrations → New integration (Internal) → copiá el token. En Capabilities activá Read, Update e Insert content + Read/Insert comments.
2. **Compartir la database**: abrí *Content Calendar* en Notion → `•••` → Connections → agregá tu integración.
3. **Deploy**: subí esta carpeta a GitHub → vercel.com → New Project → importala. En Environment Variables cargá:
   - `NOTION_TOKEN` = el token
   - `NOTION_DATABASE_ID` = `42a8ddcbc20381a798dff8c42499256f`
   - `ACCESS_KEY` = (opcional) una palabra secreta
4. **Embed**: en la página de Notion escribí `/embed` y pegá `https://TU-APP.vercel.app` (o `...?key=TU_ACCESS_KEY`).

## Cómo funciona
- Lee la database ordenada por `Order` y muestra la imagen de `Image` (o `Image URL` si no hay archivo).
- **Aprobar** → Status = Approved.
- **Pedir cambios** → Status = Changes requested, guarda el texto en `Client feedback` y deja un comentario en la fila.
- Se refresca cada 30 s.

Local: `cp .env.example .env.local`, completá, `npm i && npm run dev`.
