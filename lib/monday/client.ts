const MONDAY_API_URL = "https://api.monday.com/v2";

async function mondayQuery<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const token = process.env.MONDAY_API_TOKEN;
  if (!token) throw new Error("MONDAY_API_TOKEN no configurado");

  const response = await fetch(MONDAY_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
      "API-Version": "2024-01",
    },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 60 }, // Cache 60s
  });

  if (!response.ok) {
    throw new Error(`Error en API de Monday: ${response.status} ${response.statusText}`);
  }

  const json = await response.json();

  if (json.errors?.length) {
    throw new Error(`Error GraphQL Monday: ${json.errors.map((e: { message: string }) => e.message).join(", ")}`);
  }

  return json.data as T;
}

export interface MondayItem {
  id: string;
  name: string;
  state: string;
  column_values: Array<{
    id: string;
    text: string;
    type: string;
  }>;
  created_at: string;
  updated_at: string;
}

export interface MondayBoard {
  id: string;
  name: string;
  description: string | null;
  items_page: {
    cursor: string | null;
    items: MondayItem[];
  };
}

export async function getBoardItems(boardId: string): Promise<MondayBoard> {
  const query = `
    query GetBoard($boardId: ID!) {
      boards(ids: [$boardId]) {
        id
        name
        description
        items_page(limit: 50) {
          cursor
          items {
            id
            name
            state
            created_at
            updated_at
            column_values {
              id
              text
              type
            }
          }
        }
      }
    }
  `;

  const data = await mondayQuery<{ boards: MondayBoard[] }>(query, {
    boardId,
  });

  if (!data.boards?.length) {
    throw new Error(`Tablero ${boardId} no encontrado en Monday.com`);
  }

  return data.boards[0];
}

export async function createMondayItem({
  boardId,
  itemName,
  columnValues,
}: {
  boardId: string;
  itemName: string;
  columnValues?: Record<string, string>;
}): Promise<MondayItem> {
  const mutation = `
    mutation CreateItem($boardId: ID!, $itemName: String!, $columnValues: JSON) {
      create_item(board_id: $boardId, item_name: $itemName, column_values: $columnValues) {
        id
        name
        state
        created_at
        updated_at
        column_values {
          id
          text
          type
        }
      }
    }
  `;

  const data = await mondayQuery<{ create_item: MondayItem }>(mutation, {
    boardId,
    itemName,
    columnValues: columnValues ? JSON.stringify(columnValues) : undefined,
  });

  return data.create_item;
}

export function getItemStatus(item: MondayItem): string {
  // Prioridad: columna con id "status", luego primera columna de tipo "color" cuyo texto
  // no parezca una prioridad (Alta/Media/Baja)
  const byId = item.column_values.find((cv) => cv.id === "status");
  if (byId?.text) return byId.text;

  const PRIORITY_LABELS = ["alta", "media", "baja", "high", "medium", "low", "critical"];
  const byType = item.column_values.find(
    (cv) => cv.type === "color" && cv.text && !PRIORITY_LABELS.includes(cv.text.toLowerCase())
  );
  if (byType?.text) return byType.text;

  return item.state ?? "Sin estado";
}

export function isItemCompleted(item: MondayItem): boolean {
  const status = getItemStatus(item).toLowerCase();
  return (
    status.includes("done") ||
    status.includes("completado") ||
    status.includes("terminado") ||
    status.includes("finalizado") ||
    status.includes("listo") ||
    status.includes("cerrado") ||
    item.state === "done"
  );
}
