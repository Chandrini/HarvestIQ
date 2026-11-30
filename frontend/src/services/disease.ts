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

export async function predictDisease(image: File): Promise<Diagnosis> {
  const form = new FormData();
  form.append("file", image);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/disease/predict`, { method: "POST", body: form });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }
  if (!res.ok) throw await readError(res);
  return res.json() as Promise<Diagnosis>;
}
