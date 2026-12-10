// value = valeur exacte attendue par POST /predict ; label = texte affiché au visiteur.
export const DAYS = [
  { value: "Monday", label: "Lundi" },
  { value: "Tuesday", label: "Mardi" },
  { value: "Wednesday", label: "Mercredi" },
  { value: "Thursday", label: "Jeudi" },
  { value: "Friday", label: "Vendredi" },
  { value: "Saturday", label: "Samedi" },
  { value: "Sunday", label: "Dimanche" },
];

export const WEATHERS = [
  { value: "Sunny", label: "Ensoleillé" },
  { value: "Cloudy", label: "Nuageux" },
  { value: "Rainy", label: "Pluvieux" },
  { value: "Storm", label: "Orageux" },
];

// Heures d'ouverture : de 9 à 20
export const HOURS = Array.from({ length: 12 }, (_, i) => 9 + i);

// Clés = attraction_id renvoyés par l'API
export const ATTRACTIONS = {
  t_rex_escape: {
    name: "T-Rex Escape",
    description: "Gardez votre sang-froid face au roi des prédateurs.",
  },
  raptor_river: {
    name: "Raptor River",
    description: "Une descente en eaux vives en territoire de raptors.",
  },
  jurassic_safari: {
    name: "Jurassic Safari",
    description: "Un safari au cœur du parc, à la rencontre des géants.",
  },
};

// Habillage uniquement : couleur du cadre de chaque attraction
export const ATTRACTION_COLORS = {
  t_rex_escape: "#FF6B5E",
  raptor_river: "#4FD2FF",
  jurassic_safari: "#6BE88A",
};

// Libellé affiché selon la durée estimée (choix d'affichage, pas une donnée du modèle)
export function waitLevel(minutes) {
  if (minutes < 40) return { label: "Attente courte", color: "#6BE88A" };
  if (minutes < 70) return { label: "Attente moyenne", color: "#FFD23F" };
  return { label: "Attente longue", color: "#FF8A7E" };
}
