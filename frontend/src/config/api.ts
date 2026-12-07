const API_BASE_URL = "/api";

export async function request(
  endpoint: string,
  options?: RequestInit,
): Promise<Response> {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    options,
  );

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

  return response;
}