import { ATTRACTIONS, DAYS, WEATHERS } from "../constants";

function label(list, value) {
  return list.find((item) => item.value === value)?.label ?? value;
}

export default function Results({ status, predictions, error, conditions, onRetry }) {
  if (status === "idle") {
    return (
      <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-stone-600">
        Choisissez vos conditions de visite, puis lancez l'estimation.
      </p>
    );
  }

  if (status === "loading") {
    return (
      <div role="status" className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-stone-200">
        <p className="animate-pulse font-medium text-stone-700">Calcul des estimations…</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900">
        <p className="font-medium">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white transition hover:bg-red-800"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-stone-700">
        {label(DAYS, conditions.day_of_week)}, {conditions.hour} h, {label(WEATHERS, conditions.weather).toLowerCase()},{" "}
        vacances scolaires : {conditions.is_school_holiday === 1 ? "oui" : "non"}
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {predictions.map((prediction) => (
          <li key={prediction.attraction_id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
            <h3 className="font-semibold text-stone-900">
              {ATTRACTIONS[prediction.attraction_id]?.name ?? prediction.attraction_id}
            </h3>
            <p className="mt-2 text-stone-600">Environ</p>
            <p className="text-3xl font-bold text-emerald-800">
              {Math.round(prediction.predicted_wait_time)} <span className="text-lg font-medium">min</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
