function getWeather() {
    let city = document.getElementById("cityInput").value.trim();
    document.getElementById("weatherCard").classList.add("hidden");
    document.getElementById("errorMsg").classList.add("hidden");
    if (city === "") {
        alert("Please enter a city name!");
        return;
    }
    let url = `/api/weather?city=${encodeURIComponent(city)}`;
    fetch(url)
        .then(function(response){
            return response.json();
        })
        .then(function(data){
            if (String(data.cod) === "404") {
                document.getElementById("errorMsg").textContent = "City not found! Try Again.";
                document.getElementById("errorMsg").classList.remove("hidden");
            } else {
                document.getElementById("cityName").textContent = data.name + ", " + data.sys.country;
                document.getElementById("temperature").textContent = "Temperature: " + data.main.temp + "°C";
                document.getElementById("description").textContent = "Clouds: " + data.weather[0].description;
                document.getElementById("humidity").textContent = "Humidity: " + data.main.humidity + "%";
                document.getElementById("wind").textContent = "Wind Speed: " + data.wind.speed + " m/s";
                document.getElementById("weatherCard").classList.remove("hidden");
            }
        })
        .catch(function(error){
            console.error("Error fetching weather data:", error);
            document.getElementById("errorMsg").textContent = "Error fetching weather data. Please try again.";
            document.getElementById("errorMsg").classList.remove("hidden");
        });
}
document.addEventListener("DOMContentLoaded", function() {
    document.getElementById("cityInput").addEventListener("keypress", function(e) {
        if (e.key === "Enter") {
            getWeather();
        }
    });
});