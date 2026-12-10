import { useState } from "react";
import { ApiError, predictWaitTimes } from "./api";
import PredictionForm from "./components/PredictionForm";
import Results from "./components/Results";
import { ATTRACTIONS } from "./constants";

export default function App() {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [predictions, setPredictions] = useState([]);
  const [error, setError] = useState("");
  const [conditions, setConditions] = useState(null);

  async function handleSubmit(newConditions) {
    if (status === "loading") return;
    setStatus("loading");
    setPredictions([]); // les anciennes estimations ne restent jamais affichées
    setError("");
    setConditions(newConditions);
    try {
      setPredictions(await predictWaitTimes(newConditions));
      setStatus("success");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Une erreur est survenue. Réessayez.");
      setStatus("error");
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="bg-emerald-900 px-4 py-10 text-center text-white sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-200">Jurassic Wait</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Préparez votre aventure</h1>
        <p className="mx-auto mt-3 max-w-xl text-emerald-100">
          Indiquez quand vous venez au parc et comparez, en un coup d'œil, l'attente estimée devant chacune de nos trois attractions.
        </p>
      </header>

      <main className="mx-auto max-w-4xl space-y-10 px-4 py-8">
        <section aria-labelledby="attractions">
          <h2 id="attractions" className="text-xl font-semibold">Nos trois attractions</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {Object.entries(ATTRACTIONS).map(([id, attraction]) => (
              <li key={id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
                <h3 className="font-semibold">{attraction.name}</h3>
                <p className="mt-1 text-sm text-stone-600">{attraction.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="conditions">
          <h2 id="conditions" className="text-xl font-semibold">Vos conditions de visite</h2>
          <div className="mt-4">
            <PredictionForm onSubmit={handleSubmit} loading={status === "loading"} />
          </div>
        </section>

        <section aria-labelledby="estimations" aria-live="polite">
          <h2 id="estimations" className="text-xl font-semibold">Temps d'attente estimés</h2>
          <div className="mt-4">
            <Results
              status={status}
              predictions={predictions}
              error={error}
              conditions={conditions}
              onRetry={() => handleSubmit(conditions)}
            />
          </div>
        </section>

        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Estimations calculées à partir de données fictives. Les durées réelles peuvent varier.
        </p>
      </main>
    </div>
  );
}
