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
