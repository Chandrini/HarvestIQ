import { motion } from "framer-motion";
import {
  FiAlertCircle,
  FiShield,
  FiSun,
  FiActivity,
} from "react-icons/fi";

type Props = {
  prediction: {
    description?: string;
    symptoms?: string[];
    organic_treatment?: string[];
    chemical_treatment?: string[];
    prevention?: string[];
  };
};

export default function RecomCard({ prediction }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      className="
        mt-8
        rounded-3xl
        bg-white/70
        backdrop-blur-xl
        border border-white/30
        shadow-2xl
        p-8
      "
    >
      <h2 className="text-3xl font-bold text-green-700">
        🌱 Disease Information
      </h2>

      {/* Description */}
      <div className="mt-6">
        <h3 className="flex items-center gap-2 text-xl font-semibold text-gray-800">
          <FiActivity />
          Description
        </h3>

        <p className="mt-2 text-gray-600 leading-7">
          {prediction.description || "No description available."}
        </p>
      </div>

      {/* Symptoms */}
      <div className="mt-8">
        <h3 className="flex items-center gap-2 text-xl font-semibold text-red-600">
          <FiAlertCircle />
          Symptoms
        </h3>

        <ul className="mt-3 space-y-2 list-disc pl-6 text-gray-700">
          {prediction.symptoms?.length ? (
            prediction.symptoms.map((item, index) => (
              <li key={index}>{item}</li>
            ))
          ) : (
            <li>No symptoms available.</li>
          )}
        </ul>
      </div>

      {/* Organic Treatment */}
      <div className="mt-8">
        <h3 className="flex items-center gap-2 text-xl font-semibold text-green-700">
        <FiSun />      
            Organic Treatment
        </h3>

        <ul className="mt-3 space-y-2 list-disc pl-6 text-gray-700">
          {prediction.organic_treatment?.length ? (
            prediction.organic_treatment.map((item, index) => (
              <li key={index}>{item}</li>
            ))
          ) : (
            <li>No recommendations available.</li>
          )}
        </ul>
      </div>

      {/* Chemical Treatment */}
      <div className="mt-8">
        <h3 className="flex items-center gap-2 text-xl font-semibold text-orange-600">
          💊 Chemical Treatment
        </h3>

        <ul className="mt-3 space-y-2 list-disc pl-6 text-gray-700">
          {prediction.chemical_treatment?.length ? (
            prediction.chemical_treatment.map((item, index) => (
              <li key={index}>{item}</li>
            ))
          ) : (
            <li>No recommendations available.</li>
          )}
        </ul>
      </div>

      {/* Prevention */}
      <div className="mt-8">
        <h3 className="flex items-center gap-2 text-xl font-semibold text-blue-700">
          <FiShield />
          Prevention
        </h3>

        <ul className="mt-3 space-y-2 list-disc pl-6 text-gray-700">
          {prediction.prevention?.length ? (
            prediction.prevention.map((item, index) => (
              <li key={index}>{item}</li>
            ))
          ) : (
            <li>No prevention tips available.</li>
          )}
        </ul>
      </div>
    </motion.div>
  );
}