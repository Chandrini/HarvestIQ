import { motion } from "framer-motion";

interface Props {
  title: string;
  subtitle: string;
}

export default function SectionHeading({ title, subtitle }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="mx-auto mt-24 max-w-6xl px-6"
    >
      <h2 className="text-5xl font-bold text-gray-900">
        {title}
      </h2>

      <p className="mt-3 text-lg text-gray-500">
        {subtitle}
      </p>
    </motion.div>
  );
}