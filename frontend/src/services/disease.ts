const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

export async function predictDisease(image: File) {
  const formData = new FormData();
  formData.append("file", image);

  const response = await fetch(`${API_URL}/api/disease/predict`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.text();
    console.error(error);
    throw new Error("Prediction failed");
  }

  return await response.json();
}