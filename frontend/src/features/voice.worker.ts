import { env, pipeline } from "@huggingface/transformers";

env.allowLocalModels = false;
if (env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1;

const load = () => pipeline("automatic-speech-recognition", "Xenova/whisper-small", {
  device: "wasm", dtype: "q8",
});
let recognizer: ReturnType<typeof load> | undefined;
self.onmessage = async ({ data }: MessageEvent<{ samples: Float32Array; language: string }>) => {
  try {
    recognizer ??= load();
    const transcribe = await recognizer;
    const result = await transcribe(data.samples, {
      language: data.language === "en" ? "english" : data.language === "ta" ? "tamil" : undefined,
      task: "transcribe", chunk_length_s: 30, stride_length_s: 5,
    });
    const text = (Array.isArray(result) ? result[0] : result).text.trim();
    self.postMessage({ text });
  } catch {
    recognizer = undefined;
    self.postMessage({ error: "Transcription failed. Check your connection for the first model download, then retry." });
  }
};
