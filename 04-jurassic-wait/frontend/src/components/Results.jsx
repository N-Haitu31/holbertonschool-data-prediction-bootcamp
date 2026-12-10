import { ATTRACTION_COLORS, ATTRACTIONS, DAYS, WEATHERS, waitLevel } from "../constants";
import { ATTRACTION_ART } from "./Artwork";

function label(list, value) {
  return list.find((item) => item.value === value)?.label ?? value;
}

// Une carte par attraction : sa description, puis son estimation quand elle est arrivée
function AttractionCard({ id, status, prediction }) {
  const attraction = ATTRACTIONS[id];
  const Art = ATTRACTION_ART[id];
  const color = ATTRACTION_COLORS[id];
  const minutes = prediction ? Math.round(prediction.predicted_wait_time) : null;
  const level = prediction ? waitLevel(minutes) : null;

  return (
    <li
      className="overflow-hidden rounded-2xl border-[3px] bg-[#0B2E2B] text-center motion-safe:transition motion-safe:hover:-translate-y-1"
      style={{ borderColor: color, boxShadow: `0 0 18px ${color}88` }}
    >
      <Art />
      <div className="flex flex-col items-center gap-2 px-4 pt-3 pb-4">
        <h3 className="text-lg font-bold">{attraction.name}</h3>
        {status === "success" && prediction ? (
          <>
            <p className="font-display text-4xl">≈ {minutes} min</p>
            <span className="rounded-full px-3 py-1 text-sm font-bold text-[#101010]" style={{ background: level.color }}>
              {level.label}
            </span>
          </>
        ) : status === "loading" ? (
          <p className="text-[#CDEFE8] motion-safe:animate-pulse">Calcul en cours…</p>
        ) : (
          <p className="text-sm text-[#CDEFE8]">{attraction.description}</p>
        )}
      </div>
    </li>
  );
}

export default function Results({ status, predictions, error, conditions, onRetry }) {
  return (
    <div className="space-y-4">
      {status === "idle" && (
        <p className="text-[#CDEFE8]">Choisissez vos conditions de visite, puis lancez l'estimation.</p>
      )}

      {status === "loading" && (
        <p role="status" className="font-semibold text-[#CDEFE8]">Calcul des estimations…</p>
      )}

      {status === "error" && (
        <div role="alert" className="rounded-2xl border-2 border-red-300 bg-red-50 p-5 text-red-900">
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800"
          >
            Réessayer
          </button>
        </div>
      )}

      {status === "success" && (
        <p className="text-[#CDEFE8]">
          Estimations pour : {label(DAYS, conditions.day_of_week)}, {conditions.hour} h,{" "}
          {label(WEATHERS, conditions.weather).toLowerCase()}, vacances scolaires :{" "}
          {conditions.is_school_holiday === 1 ? "oui" : "non"}
        </p>
      )}

      <ul className="grid gap-5 sm:grid-cols-3">
        {Object.keys(ATTRACTIONS).map((id) => (
          <AttractionCard
            key={id}
            id={id}
            status={status}
            // Association par attraction_id, jamais par position dans la réponse
            prediction={predictions.find((p) => p.attraction_id === id)}
          />
        ))}
      </ul>
    </div>
  );
}
