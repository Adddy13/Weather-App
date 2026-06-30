export default async function handler(req, res) {
  const { city, lat, lon } = req.query;

  if (!city && (!lat || !lon)) {
    return res.status(400).json({ error: "City or coordinates are required" });
  }

  const API_KEY = process.env.OPENWEATHER_API_KEY;
  const base = "https://api.openweathermap.org/data/2.5/forecast";
  const url = city
    ? `${base}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`
    : `${base}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch forecast data" });
  }
}