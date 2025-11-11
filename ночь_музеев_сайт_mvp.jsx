import React, { useMemo, useState } from "react";

// ===== Dummy dataset (замени на реальные данные) =====
const EVENTS = [
  {
    id: "e1",
    title: "Интерактивная ночь в Историческом музее",
    district: "Центр",
    museum: "Исторический музей",
    start: "18:00",
    end: "23:00",
    tags: ["история", "семья", "экскурсия"],
    capacity: 300,
    crowdScore: 0.8,
    price: 0,
  },
  {
    id: "e2",
    title: "Саунд-инсталляция в Музее Современного Искусства",
    district: "Запад",
    museum: "МСИ",
    start: "19:30",
    end: "01:00",
    tags: ["современное", "музыка", "ночь"],
    capacity: 220,
    crowdScore: 0.6,
    price: 0,
  },
  {
    id: "e3",
    title: "Мастерская археолога для детей",
    district: "Север",
    museum: "Археологический центр",
    start: "17:00",
    end: "21:00",
    tags: ["дети", "семья", "мастер-класс"],
    capacity: 120,
    crowdScore: 0.4,
    price: 0,
  },
  {
    id: "e4",
    title: "Ночной кинопоказ в Кино-музее",
    district: "Центр",
    museum: "Кино-музей",
    start: "22:00",
    end: "02:00",
    tags: ["кино", "ночь", "молодёжь"],
    capacity: 180,
    crowdScore: 0.75,
    price: 0,
  },
  {
    id: "e5",
    title: "Экспресс-лекции: город как текст",
    district: "Юг",
    museum: "Городской музей",
    start: "18:30",
    end: "22:00",
    tags: ["лекция", "история", "урбанистика"],
    capacity: 150,
    crowdScore: 0.5,
    price: 0,
  },
  {
    id: "e6",
    title: "Ночной маркет локальных брендов",
    district: "Центр",
    museum: "Арт-кластер у Ратуши",
    start: "18:00",
    end: "02:00",
    tags: ["маркет", "еда", "музыка", "ночь"],
    capacity: 400,
    crowdScore: 0.9,
    price: 0,
  },
];

const TAGS = [
  { id: "история", label: "История" },
  { id: "современное", label: "Современное искусство" },
  { id: "музыка", label: "Музыка" },
  { id: "дети", label: "Для детей" },
  { id: "семья", label: "Семейное" },
  { id: "кино", label: "Кино" },
  { id: "лекция", label: "Лекции" },
  { id: "мастер-класс", label: "Мастер-классы" },
  { id: "маркет", label: "Маркет" },
  { id: "еда", label: "Еда" },
  { id: "ночь", label: "Поздно ночью" },
  { id: "урбанистика", label: "Урбанистика" },
];

const DISTRICTS = ["Центр", "Север", "Юг", "Запад", "Восток"];

// ===== Helpers =====
function timeToMinutes(t) {
  const [h, m] = t.split(":" ).map(Number);
  return h * 60 + m;
}

function inWindow(e, from, to) {
  const s = timeToMinutes(e.start);
  const end = timeToMinutes(e.end);
  const f = timeToMinutes(from);
  const t = timeToMinutes(to);
  // интервал пересекается, если старт раньше конца окна и конец позже старта окна
  return s < t && end > f;
}

function softScore(event, prefTags, avoidCrowds) {
  const tagScore = prefTags.length
    ? event.tags.filter(t => prefTags.includes(t)).length / Math.max(1, prefTags.length)
    : 0.2; // базовое значение, если ничего не выбрано
  const crowdScore = avoidCrowds ? 1 - event.crowdScore : 0.5;
  // лёгкая форсировка семейности, если выбран режим "семья"
  return tagScore * 0.65 + crowdScore * 0.35;
}

function buildItinerary(events, limit = 4) {
  // жадный выбор без пересечений по времени
  const chosen = [];
  const occupied = [];
  for (const e of events) {
    const s = timeToMinutes(e.start);
    const end = timeToMinutes(e.end);
    const overlaps = occupied.some(([a, b]) => s < b && end > a);
    if (!overlaps) {
      chosen.push(e);
      occupied.push([s, end]);
    }
    if (chosen.length >= limit) break;
  }
  return chosen.sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
}

// ===== UI =====
function Badge({ children }) {
  return (
    <span className="inline-flex items-center px-2 py-1 text-xs rounded-full border border-slate-700/40 bg-slate-800/40">
      {children}
    </span>
  );
}

function Card({ children }) {
  return (
    <div className="rounded-2xl border border-slate-700/40 bg-slate-900/60 shadow-xl p-4">
      {children}
    </div>
  );
}

function SectionTitle({ title, subtitle }) {
  return (
    <div className="mb-3">
      <h2 className="text-xl md:text-2xl font-semibold tracking-tight">{title}</h2>
      {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
    </div>
  );
}

export default function App() {
  const [familyMode, setFamilyMode] = useState("solo"); // solo | family | kids
  const [prefTags, setPrefTags] = useState(["современное", "музыка"]);
  const [district, setDistrict] = useState("Любой");
  const [timeFrom, setTimeFrom] = useState("18:00");
  const [timeTo, setTimeTo] = useState("23:59");
  const [avoidCrowds, setAvoidCrowds] = useState(true);

  const filtered = useMemo(() => {
    let base = EVENTS.filter(e => inWindow(e, timeFrom, timeTo));
    if (district !== "Любой") base = base.filter(e => e.district === district);
    // если семейный режим, добавим теговый приоритет
    const pref = new Set(
      familyMode === "family" || familyMode === "kids"
        ? [...prefTags, "семья", ...(familyMode === "kids" ? ["дети"] : [])]
        : prefTags
    );
    const scored = base
      .map(e => ({ e, score: softScore(e, [...pref], avoidCrowds) }))
      .sort((a, b) => b.score - a.score)
      .map(x => x.e);
    return scored;
  }, [familyMode, prefTags, district, timeFrom, timeTo, avoidCrowds]);

  const itinerary = useMemo(() => buildItinerary(filtered, 5), [filtered]);

  function toggleTag(id) {
    setPrefTags(prev => (prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]));
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* gradient bg */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_40%_at_50%_0%,rgba(78,115,248,0.15),transparent_60%),radial-gradient(40%_30%_at_80%_60%,rgba(56,189,248,0.12),transparent_60%),radial-gradient(30%_30%_at_20%_80%,rgba(110,231,183,0.10),transparent_60%)]" />

      <header className="sticky top-0 z-30 backdrop-blur supports-[backdrop-filter]:bg-slate-950/60 border-b border-slate-800">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="font-bold tracking-tight">Ночь Музеев 2.0</div>
          <nav className="hidden md:flex gap-4 text-sm text-slate-300">
            <a href="#plan" className="hover:text-white">Маршрут</a>
            <a href="#map" className="hover:text-white">Карта</a>
            <a href="#biz" className="hover:text-white">Бизнес</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Hero */}
        <section className="grid md:grid-cols-2 gap-6 items-center">
          <div>
            <h1 className="text-3xl md:text-5xl font-semibold leading-tight">Персональный план на Ночь Музеев</h1>
            <p className="text-slate-300 mt-3">Ответь на пару вопросов — и получи маршрут по твоим интересам, без давки и лишних кругов по городу.</p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Badge>Персонализация</Badge>
              <Badge>Интерактивная карта</Badge>
              <Badge>Разгрузка площадок</Badge>
            </div>
          </div>
          <Card>
            <SectionTitle title="Опрос" subtitle="Мы подстроим рекомендации под твой режим" />
            <div className="grid gap-3">
              <label className="text-sm">Формат посещения</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "solo", label: "Соло/с друзьями" },
                  { id: "family", label: "Семья" },
                  { id: "kids", label: "С детьми" },
                ].map(o => (
                  <button
                    key={o.id}
                    onClick={() => setFamilyMode(o.id)}
                    className={`px-3 py-2 rounded-xl border text-sm ${
                      familyMode === o.id
                        ? "bg-slate-100 text-slate-900"
                        : "border-slate-700/50 hover:border-slate-600"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>

              <label className="text-sm mt-2">Интересы</label>
              <div className="flex flex-wrap gap-2">
                {TAGS.map(t => (
                  <button
                    key={t.id}
                    onClick={() => toggleTag(t.id)}
                    className={`px-3 py-2 rounded-xl border text-sm ${
                      prefTags.includes(t.id)
                        ? "bg-slate-100 text-slate-900"
                        : "border-slate-700/50 hover:border-slate-600"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <label className="text-sm mt-2">Район</label>
              <div className="flex gap-2 flex-wrap">
                {["Любой", ...DISTRICTS].map(d => (
                  <button
                    key={d}
                    onClick={() => setDistrict(d)}
                    className={`px-3 py-2 rounded-xl border text-sm ${
                      district === d
                        ? "bg-slate-100 text-slate-900"
                        : "border-slate-700/50 hover:border-slate-600"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 mt-2">
                <div>
                  <label className="text-sm">С</label>
                  <input
                    type="time"
                    value={timeFrom}
                    onChange={e => setTimeFrom(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/60"
                  />
                </div>
                <div>
                  <label className="text-sm">До</label>
                  <input
                    type="time"
                    value={timeTo}
                    onChange={e => setTimeTo(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/60"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 mt-2 text-sm">
                <input
                  type="checkbox"
                  checked={avoidCrowds}
                  onChange={e => setAvoidCrowds(e.target.checked)}
                />
                Избегать самых перегруженных площадок
              </label>
            </div>
          </Card>
        </section>

        {/* Recommendations */}
        <section id="plan" className="mt-10">
          <SectionTitle title="Твой маршрут" subtitle="Слотим без пересечений по времени" />
          {itinerary.length === 0 ? (
            <p className="text-slate-400">В выбранном окне времени ничего не нашли. Попробуй расширить время или снять фильтры.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {itinerary.map(e => (
                <Card key={e.id}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">{e.title}</h3>
                    <Badge>{e.start}–{e.end}</Badge>
                  </div>
                  <p className="text-sm text-slate-300 mt-1">{e.museum} • {e.district}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {e.tags.map(t => <Badge key={t}>{t}</Badge>)}
                    <Badge>загрузка: {(e.crowdScore * 100) | 0}%</Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Map mock */}
        <section id="map" className="mt-10">
          <SectionTitle title="Интерактивная карта" subtitle="Кликабельные районы с подсветкой загруженности" />
          <Card>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {DISTRICTS.map(d => {
                const events = filtered.filter(e => e.district === d);
                const avgCrowd = events.length
                  ? Math.round((events.reduce((s, x) => s + x.crowdScore, 0) / events.length) * 100)
                  : 0;
                return (
                  <button key={d} onClick={() => setDistrict(d)}
                    className={`text-left p-4 rounded-xl border transition ${
                      district === d ? "bg-slate-100 text-slate-900" : "border-slate-700/50 hover:border-slate-600"
                    }`}>
                    <div className="flex items-center justify-between">
                      <div className="font-semibold">{d}</div>
                      <Badge>загрузка {avgCrowd}%</Badge>
                    </div>
                    <p className="text-sm mt-2 opacity-80">Событий: {events.length}</p>
                  </button>
                );
              })}
            </div>
          </Card>
        </section>

        {/* Business section */}
        <section id="biz" className="mt-10">
          <SectionTitle title="Бизнес-партнёры" subtitle="Где поесть, что купить, кого поддержать" />
          <div className="grid md:grid-cols-3 gap-4">
            {["Фуд-корт у Ратуши", "Маркет локальных брендов", "Кофейни-партнёры"].map((x, i) => (
              <Card key={i}>
                <h3 className="font-semibold">{x}</h3>
                <p className="text-sm text-slate-300 mt-1">Добавь список брендов, график, карту точек. Монетизация через слот/пакет партнёрства.</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-12 pb-10 pt-6 border-t border-slate-800 text-slate-400 text-sm">
          © {new Date().getFullYear()} Ночь Музеев 2.0 • MVP. Данные демонстрационные.
        </footer>
      </main>
    </div>
  );
}
