const API_BASE_URL = "/api";

export async function request(
  endpoint: string,
  options?: RequestInit,
): Promise<Response> {
  let response: Response;
   try {
     response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  } catch {
    throw new Error("Der Server ist derzeit nicht erreichbar.");
  }

  if (!response.ok) {
    let message = "Ein unbekannter Fehler ist aufgetreten.";

    try {
      const errorData = await response.json();

      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      }
    } catch {
      // Die Fehlerantwort enthält kein gültiges JSON.
    }

    throw new Error(message);
  }
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("text/html")) {
    throw new Error("Die Serverantwort konnte nicht verarbeitet werden.");
  }
  return response;
}