// Les variables VITE_* sont copiées dans le code envoyé au navigateur : elles sont publiques.
// L'adresse doit être joignable depuis le navigateur (pas un nom de service Docker).
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

// Au-delà de ce délai, on abandonne la requête : jamais d'attente infinie.
export const TIMEOUT_MS = 8000;
