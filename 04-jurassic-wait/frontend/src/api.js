import { API_URL, TIMEOUT_MS } from "./config";

// Erreur avec un message déjà lisible par le visiteur
export class ApiError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind; // "validation" | "server" | "network"
  }
}

export async function predictWaitTimes(conditions) {
  // AbortController coupe la requête si l'API ne répond pas à temps
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(conditions),
      signal: controller.signal,
    });

    if (response.status === 422) {
      throw new ApiError("validation", "Certaines informations ne sont pas valides. Vérifiez le formulaire puis réessayez.");
    }
    if (!response.ok) {
      throw new ApiError("server", "Le service est momentanément indisponible. Réessayez dans un instant.");
    }

    const data = await response.json();
    if (!Array.isArray(data.predictions) || data.predictions.length === 0) {
      throw new ApiError("server", "La réponse du service est inattendue. Réessayez dans un instant.");
    }
    return data.predictions;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // Réseau coupé, API éteinte, délai dépassé…
    throw new ApiError("network", "Le service est momentanément indisponible. Réessayez.");
  } finally {
    clearTimeout(timer);
  }
}
