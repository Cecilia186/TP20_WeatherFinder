
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";

const weatherDescriptions = {
  0: "Cerah",
  1: "Cerah Berawan",
  2: "Berawan Sebagian",
  3: "Mendung",
  45: "Berkabut",
  48: "Kabut Tebal",
  51: "Gerimis Ringan",
  53: "Gerimis",
  55: "Gerimis Lebat",
  61: "Hujan Ringan",
  63: "Hujan",
  65: "Hujan Lebat",
  71: "Salju Ringan",
  73: "Salju",
  75: "Salju Lebat",
  80: "Hujan Lokal",
  81: "Hujan Lokal",
  82: "Hujan Lebat Lokal",
  95: "Badai Petir",
};

function getWindDirection(degree) {
  const directions = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"];
  return directions[Math.round(degree / 45) % 8];
}

export default function App() {
  const [searchInput, setSearchInput] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const city = searchInput.trim();

    if (!city) {
      setWeather(null);
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const timeout = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const geoResponse = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            city
          )}&count=1&language=id`,
          { signal: controller.signal }
        );

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
          setWeather(null);
          setError("Kota tidak ditemukan. Coba nama kota lain.");
          setLoading(false);
          return;
        }

        const location = geoData.results[0];

        const weatherResponse = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current_weather=true&daily=temperature_2m_max,temperature_2m_min&timezone=auto`,
          { signal: controller.signal }
        );

        const weatherData = await weatherResponse.json();
        const current = weatherData.current_weather;

        setWeather({
          city: location.name,
          country: location.country,
          temperature: current.temperature,
          condition:
            weatherDescriptions[current.weathercode] || "Kondisi tidak diketahui",
          windSpeed: current.windspeed,
          windDirection: getWindDirection(current.winddirection),
          isDay: current.is_day,
          maxTemp: weatherData.daily.temperature_2m_max[0],
          minTemp: weatherData.daily.temperature_2m_min[0],
        });

        setHistory((previous) => [
          location.name,
          ...previous.filter(
            (item) => item.toLowerCase() !== location.name.toLowerCase()
          ),
        ].slice(0, 5));

        setLoading(false);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError("Gagal mengambil data cuaca. Periksa koneksi internet.");
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [searchInput]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>WeatherFinder</Text>
        <Text style={styles.subtitle}>
          Cari tahu cuaca kota favoritmu
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Masukkan nama kota..."
          placeholderTextColor="#9CA3AF"
          value={searchInput}
          onChangeText={setSearchInput}
        />

        {history.length > 0 && (
          <View style={styles.historyContainer}>
            <Text style={styles.historyTitle}>Riwayat Pencarian</Text>
            <View style={styles.historyList}>
              {history.map((city, index) => (
                <TouchableOpacity
                  key={`${city}-${index}`}
                  style={styles.historyChip}
                  onPress={() => setSearchInput(city)}
                >
                  <Text style={styles.historyText}>{city}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {loading && (
          <View style={styles.messageContainer}>
            <ActivityIndicator size="large" color="#A78BFA" />
            <Text style={styles.message}>Sedang mencari cuaca...</Text>
          </View>
        )}

        {!loading && error !== "" && (
          <Text style={styles.error}>{error}</Text>
        )}

        {!loading && !error && !weather && searchInput.trim() === "" && (
          <Text style={styles.message}>
            Masukkan nama kota untuk melihat informasi cuaca.
          </Text>
        )}

        {!loading && weather && (
          <View style={styles.weatherCard}>
            <Text style={styles.city}>{weather.city}</Text>
            <Text style={styles.country}>{weather.country}</Text>

            <Text style={styles.temperature}>
              {weather.temperature}°C
            </Text>

            <Text style={styles.condition}>{weather.condition}</Text>

            <Text style={styles.dayNight}>
              {weather.isDay === 1 ? "☀️ Siang Hari" : "🌙 Malam Hari"}
            </Text>

            <View style={styles.infoGrid}>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Suhu Maksimum</Text>
                <Text style={styles.infoValue}>
                  {weather.maxTemp}°C
                </Text>
              </View>

              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Suhu Minimum</Text>
                <Text style={styles.infoValue}>
                  {weather.minTemp}°C
                </Text>
              </View>

              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Kecepatan Angin</Text>
                <Text style={styles.infoValue}>
                  {weather.windSpeed} km/jam
                </Text>
              </View>

              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Arah Angin</Text>
                <Text style={styles.infoValue}>
                  {weather.windDirection}
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111827",
  },
  content: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 65,
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#A5B4FC",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 28,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#111827",
  },
  historyContainer: {
    marginTop: 22,
  },
  historyTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 12,
  },
  historyList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  historyChip: {
    backgroundColor: "#374151",
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  historyText: {
    color: "#FFFFFF",
    fontSize: 13,
  },
  messageContainer: {
    alignItems: "center",
    marginTop: 45,
  },
  message: {
    color: "#D1D5DB",
    textAlign: "center",
    marginTop: 25,
    fontSize: 15,
  },
  error: {
    color: "#FCA5A5",
    textAlign: "center",
    marginTop: 30,
    fontSize: 15,
  },
  weatherCard: {
    backgroundColor: "#1F2937",
    borderRadius: 20,
    padding: 22,
    marginTop: 28,
    alignItems: "center",
  },
  city: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
  },
  country: {
    color: "#9CA3AF",
    fontSize: 14,
    marginTop: 4,
  },
  temperature: {
    color: "#FFFFFF",
    fontSize: 58,
    fontWeight: "bold",
    marginTop: 15,
  },
  condition: {
    color: "#C4B5FD",
    fontSize: 18,
    marginTop: 4,
  },
  dayNight: {
    color: "#FDE68A",
    fontSize: 16,
    marginTop: 12,
  },
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 25,
    width: "100%",
    gap: 10,
  },
  infoBox: {
    backgroundColor: "#374151",
    width: "48%",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  infoLabel: {
    color: "#D1D5DB",
    fontSize: 12,
    textAlign: "center",
  },
  infoValue: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 8,
    textAlign: "center",
  },
});
