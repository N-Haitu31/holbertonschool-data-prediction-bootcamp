import { useState } from "react";
import { DAYS, HOURS, WEATHERS } from "../constants";

const fieldClass =
  "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:bg-stone-100";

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
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:p-6">
      <fieldset disabled={loading} className="grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2">
        <div>
          <label htmlFor="day" className="text-sm font-medium text-stone-700">Jour de la semaine</label>
          <select id="day" className={fieldClass} value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
            {DAYS.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="hour" className="text-sm font-medium text-stone-700">Heure de visite</label>
          <select id="hour" className={fieldClass} value={hour} onChange={(e) => setHour(e.target.value)}>
            {HOURS.map((h) => (
              <option key={h} value={h}>{h} h</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="weather" className="text-sm font-medium text-stone-700">Météo</label>
          <select id="weather" className={fieldClass} value={weather} onChange={(e) => setWeather(e.target.value)}>
            {WEATHERS.map((w) => (
              <option key={w.value} value={w.value}>{w.label}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <label htmlFor="holiday" className="flex items-center gap-3 rounded-lg border border-stone-300 px-3 py-2 text-stone-700">
            <input
              id="holiday"
              type="checkbox"
              className="h-5 w-5 accent-emerald-700"
              checked={schoolHoliday}
              onChange={(e) => setSchoolHoliday(e.target.checked)}
            />
            Vacances scolaires
          </label>
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 w-full rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-400 sm:w-auto"
      >
        {loading ? "Calcul des estimations…" : "Estimer les temps d'attente"}
      </button>
    </form>
  );
}
