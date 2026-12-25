import { preparePhoto } from "../shared/photo";
import { API_URL, ApiError, readError } from "../shared/api";

export type Guess = { class_name: string; display_name: string; confidence: number };

export type DiseaseInfo = {
  crop: string;
  disease: string;
  scientific_name?: string;
  severity?: string;
  description?: string;
  symptoms?: string[];
  organic_treatment?: string[];
  chemical_treatment?: string[];
  prevention?: string[];
  weather?: { preferred_temperature?: string; preferred_humidity?: string; rain_risk?: string };
  spread_speed?: string;
  follow_up?: string;
};

export type Diagnosis = {
  status: "confident" | "uncertain";
  message: string | null;
  prediction: {
    class_name: string;
    display_name: string;
    crop: string;
    disease: string;
    confidence: number;
    top_predictions: Guess[];
  };
  disease_info: DiseaseInfo | null;
};

export async function sendPhoto<T>(endpoint: "scan" | "predict", image: File, form = new FormData()): Promise<T> {
  const token = sessionStorage.getItem("farmToken");
  if (!token) throw new ApiError(401, "Sign in before checking a photo.");
  form.set("file", await preparePhoto(image));
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/disease/${endpoint}`, {
      method: "POST", body: form, headers: { Authorization: "Bearer " + token },
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection.");
  }
  if (res.status === 401) {
    if (sessionStorage.getItem("farmToken") === token) sessionStorage.removeItem("farmToken");
    throw new ApiError(401, "Your session expired. Sign in again.");
  }
  if (!res.ok) throw await readError(res);
  return res.json() as Promise<T>;
}

export function predictDisease(image: File): Promise<Diagnosis> {
  return sendPhoto<Diagnosis>("predict", image);
}
