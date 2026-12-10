import { useState } from "react";
import { DAYS, HOURS, WEATHERS } from "../constants";
import { Icon } from "./Artwork";

const fieldClass =
  "w-full rounded-xl bg-white px-3 py-2.5 text-[#10201E] focus:outline-none focus:ring-4 focus:ring-[#FFD23F] disabled:bg-stone-200 sm:flex-1";

// Une ligne du formulaire : icône + libellé à gauche, champ à droite
function Row({ icon, label, htmlFor, children }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <label htmlFor={htmlFor} className="flex items-center gap-3 font-semibold text-[#EFFFFA] sm:w-56">
        <Icon name={icon} />
        {label}
      </label>
      {children}
    </div>
  );
}

export default function PredictionForm({ onSubmit, loading }) {
  const [dayOfWeek, setDayOfWeek] = useState("Saturday");
  const [hour, setHour] = useState("14");
  const [weather, setWeather] = useState("Sunny");
  const [schoolHoliday, setSchoolHoliday] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    if (loading) return; // empêche les envois répétés
    // Contrat de POST /predict : hour est un nombre, is_school_holiday vaut 0 ou 1
    onSubmit({
      day_of_week: dayOfWeek,
      hour: Number(hour),
      weather,
      is_school_holiday: schoolHoliday ? 1 : 0,
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={loading} className="min-w-0 space-y-3 rounded-2xl border border-[#4DB8A8] p-4 sm:p-5">
        <Row icon="day" label="Jour" htmlFor="day">
          <select id="day" className={fieldClass} value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
            {DAYS.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </Row>

        <Row icon="hour" label="Heure" htmlFor="hour">
          <select id="hour" className={fieldClass} value={hour} onChange={(e) => setHour(e.target.value)}>
            {HOURS.map((h) => (
              <option key={h} value={h}>{h} h</option>
            ))}
          </select>
        </Row>

        <Row icon="weather" label="Météo" htmlFor="weather">
          <select id="weather" className={fieldClass} value={weather} onChange={(e) => setWeather(e.target.value)}>
            {WEATHERS.map((w) => (
              <option key={w.value} value={w.value}>{w.label}</option>
            ))}
          </select>
        </Row>

        <Row icon="holiday" label="Vacances scolaires" htmlFor="holiday">
          <div className="flex items-center gap-3 sm:flex-1">
            <input
              id="holiday"
              type="checkbox"
              className="h-7 w-7 accent-[#FFD23F]"
              checked={schoolHoliday}
              onChange={(e) => setSchoolHoliday(e.target.checked)}
            />
            <span aria-hidden="true">{schoolHoliday ? "Oui" : "Non"}</span>
          </div>
        </Row>
      </fieldset>

      <div className="mt-5 text-center">
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-[#FFD23F] px-9 py-4 text-lg font-bold text-[#2A1A00] shadow-[0_6px_0_#B7860B,0_0_28px_#FFD23F99] motion-safe:transition motion-safe:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-stone-400 disabled:shadow-none sm:w-auto"
        >
          {loading ? "Calcul des estimations…" : "Estimer les temps d'attente"}
        </button>
      </div>
    </form>
  );
}
