import { useState } from "react";
import { motion } from "framer-motion";

import SeverityCard from "../components/disease/SeverityCard";
import UploadCard from "../components/disease/UploadCard";
import PreviewCard from "../components/disease/PreviewCard";
import LoadingCard from "../components/disease/LoadingCard";
import PredictionCard from "../components/disease/PredictionCard";
import RecomCard from "../components/disease/RecomCard";

import { predictDisease } from "../services/disease";

export default function DiseaseDetection() {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  const [loading, setLoading] = useState(false);

  const [prediction, setPrediction] = useState<any>(null);
  const [diseaseInfo, setDiseaseInfo] = useState<any>(null);

  const handleAnalyze = async () => {
    if (!image) return;

    try {
      setPrediction(null);
      setDiseaseInfo(null);
      setLoading(true);

      const result = await predictDisease(image);

      setPrediction(result.prediction);
      setDiseaseInfo(result.disease_info);
    } catch (error) {
      console.error(error);
      alert("Prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    setImage(null);
    setPreview("");
    setPrediction(null);
    setDiseaseInfo(null);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-orange-50 to-red-50">
      <div className="max-w-6xl mx-auto px-6 py-10">

        <motion.div
          initial={{ opacity: 0, y: -25 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-4xl font-bold text-gray-800">
            🌿 Disease Detection
          </h1>

          <p className="text-gray-600 mt-2">
            Upload a crop leaf image to detect diseases using AI.
          </p>

        </motion.div>

        <div className="mt-8">

          {!preview && !loading && !prediction && (
            <UploadCard
              setImage={setImage}
              setPreview={setPreview}
            />
          )}

          {preview && !loading && !prediction && (
            <PreviewCard
              preview={preview}
              image={image}
              onAnalyze={handleAnalyze}
              onRemove={handleRemove}
            />
          )}

          {loading && <LoadingCard />}

          {prediction && !loading && (
            <>
  <PredictionCard
    prediction={{
      crop: prediction.crop,
      disease: prediction.disease,
      confidence: prediction.confidence,
      severity: diseaseInfo?.severity || "Unknown",
    }}
  />

  <div className="mt-8">
    <SeverityCard
      severity={diseaseInfo?.severity || "Unknown"}
    />
  </div>

  <RecomCard
    prediction={{
      ...prediction,
      ...diseaseInfo,
    }}
  />
</>
          )}

        </div>

      </div>
    </div>
  );
}