import { useState } from "react";
import { ApiError, predictWaitTimes } from "./api";
import { ParkScene } from "./components/Artwork";
import PredictionForm from "./components/PredictionForm";
import Results from "./components/Results";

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
    <div className="min-h-screen bg-[#1F6B40] pb-10 text-white">
      <header className="relative h-[430px] overflow-hidden">
        <ParkScene />
        <div className="relative flex flex-col items-center px-4 py-10 text-center sm:py-12">
          {/* Enseigne en bois */}
          <div className="rounded-t-[200px] rounded-b-3xl border-[6px] border-[#4A2A10] bg-[#7A4A22] px-6 pt-8 pb-4 shadow-[0_10px_0_rgba(0,0,0,0.25)] sm:px-12">
            <h1 className="font-display text-4xl leading-tight text-[#FFC93C] [text-shadow:4px_4px_0_#7A1F08] sm:text-6xl">
              JURASSIC WAIT
            </h1>
          </div>
          <p className="mt-5 max-w-md rounded-3xl bg-[#FFF4D6] px-5 py-2 font-bold text-[#3A210B]">
            Choisissez votre moment, foncez sur la bonne attraction !
          </p>
        </div>
      </header>

      {/* La borne : cadre brun, bande de chantier, écran vert */}
      <main className="relative mx-auto -mt-12 max-w-4xl px-3 sm:px-5">
        <div className="rounded-[34px] bg-[#8A5A34] p-2 shadow-2xl sm:p-3.5">
          <div className="mx-10 mb-3 h-4 rounded-full bg-[repeating-linear-gradient(45deg,#FFC93C_0_16px,#2A2018_16px_32px)]" />
          <div className="space-y-8 rounded-3xl border-4 border-[#08302C] bg-[#0F4F4A] p-4 sm:p-7">
            <section aria-labelledby="conditions">
              <h2 id="conditions" className="font-display mb-3 text-2xl tracking-wide text-[#FFD23F]">
                Vos conditions de visite
              </h2>
              <PredictionForm onSubmit={handleSubmit} loading={status === "loading"} />
            </section>

            <section aria-labelledby="attractions" aria-live="polite">
              <h2 id="attractions" className="font-display mb-3 text-2xl tracking-wide text-[#FFD23F]">
                Nos trois attractions
              </h2>
              <Results
                status={status}
                predictions={predictions}
                error={error}
                conditions={conditions}
                onRetry={() => handleSubmit(conditions)}
              />
            </section>

            <p className="text-center text-sm text-[#CDEFE8]">
              Estimations calculées à partir de données fictives. Les durées réelles peuvent varier.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
