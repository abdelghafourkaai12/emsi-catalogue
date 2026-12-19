import Constants from "expo-constants";

const expoHost = Constants.expoConfig?.hostUri?.split(":")[0];
const apiBaseUrl = (
  process.env.EXPO_PUBLIC_API_URL ?? `http://${expoHost ?? "localhost"}:3000`
).replace(/\/$/, "");

async function requeteJSON<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
  });
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`Le serveur a répondu avec le statut ${response.status}.`);
    }
    throw new Error("Le serveur a renvoyé une réponse invalide.");
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : `Le serveur a répondu avec le statut ${response.status}.`;
    throw new Error(message);
  }

  return result as T;
}

export async function getJSON<T>(path: string): Promise<T> {
  return requeteJSON<T>(path);
}

export async function postJSON<T = unknown>(
  path: string,
  body: Record<string, unknown>,
): Promise<T> {
  return requeteJSON<T>(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}
