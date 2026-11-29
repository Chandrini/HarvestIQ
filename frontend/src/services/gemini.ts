// // type Message = {
// //   role: "user" | "assistant";
// //   content: string;
// // };

// // const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// // const SYSTEM_PROMPT = `
// // You are HarvestIQ, an AI assistant specialized in agriculture.

// // Your expertise includes:
// // - Crop diseases and treatments
// // - Pest identification and management
// // - Fertilizer recommendations
// // - Soil health
// // - Irrigation planning
// // - Weather-based farming advice
// // - Sustainable agriculture

// // Guidelines:
// // - Give clear, practical advice.
// // - Keep responses concise unless more detail is requested.
// // - If you are uncertain, say so instead of guessing.
// // - Prioritize safe farming practices.
// // `;


// // export async function sendMessageToGemini(messages: Message[]) {
// //   try {
// //     // Convert safely for Gemini
// //     const contents = messages
// //   .filter((m) => m.content && m.content.trim() !== "")
// //   .map((m) => ({
// //     role: m.role === "assistant" ? "model" : "user",
// //     parts: [{ text: m.content }],
// //   }));
// //     const response = await fetch(
// //       `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
// //       {
// //         method: "POST",
// //         headers: {
// //           "Content-Type": "application/json",
// //         },
// //         body: JSON.stringify({
// //           contents,
// //         }),
// //       }
// //     );
// //     console.log("KEY:", import.meta.env.VITE_GEMINI_API_KEY);

// //     const data = await response.json();

// //     // 🔴 IMPORTANT: log full error for debugging
// //     if (!response.ok) {
// //       console.error("FULL GEMINI ERROR:", data);
// //       throw new Error(data.error?.message || "Gemini API Error");
// //     }

// //     return (
// //       data?.candidates?.[0]?.content?.parts?.[0]?.text ||
// //       "No response from AI"
// //     );
// //   } catch (err) {
// //     console.error(err);
// //     console.log("KEY:", import.meta.env.VITE_GEMINI_API_KEY);
// //     return "Sorry, something went wrong while contacting HarvestIQ AI.";
// //   }
// // }

// const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// type Message = {
//   role: "user" | "assistant";
//   content: string;
// };

// export async function sendMessageToGemini(messages: Message[]) {
//   if (!API_KEY) {
//     throw new Error("Missing API key.");
//   }

//   const contents = messages
//     .filter((m) => m.content.trim() !== "")
//     .map((m) => ({
//       role: m.role === "assistant" ? "model" : "user",
//       parts: [{ text: m.content }],
//     }));

//   const response = await fetch(
//     `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${API_KEY}`,
//     {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify({
//         systemInstruction: {
//           parts: [
//             {
//               text: `You are HarvestIQ, an AI assistant specialized in agriculture.
// Give practical, accurate farming advice.`,
//             },
//           ],
//         },
//         contents,
//       }),
//     }
//   );

//   const data = await response.json();

//   if (!response.ok) {
//     console.error("STATUS:", response.status);
//     console.error("FULL RESPONSE:", data);
//     throw new Error(data?.error?.message || "Gemini request failed");
//   }

//   return (
//     data.candidates?.[0]?.content?.parts?.[0]?.text ??
//     "No response from HarvestIQ."
//   );
// }
const API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;

type Message = {
  role: "user" | "assistant";
  content: string;
};

export async function sendMessageToGemini(messages: Message[]) {
  if (!API_KEY) {
    throw new Error("Missing OpenRouter API Key.");
  }

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",

        // Optional but recommended by OpenRouter
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "HarvestIQ",
      },
      body: JSON.stringify({
        //model: "google/gemma-4-31b-it:free",
        // model: "meta-llama/llama-3.3-70b-instruct:free",
        //model: "qwen/qwen3-32b:free",
        //model: "mistralai/mistral-small-3.2-24b-instruct:free",
        model: "mistralai/mistral-small-3.2-24b-instruct",
        messages: [
          {
            role: "system",
            content: `You are HarvestIQ, an AI assistant specialized in agriculture.

Rules:
- Keep answers under 120 words unless the user explicitly asks for details.
- Use short paragraphs.
- Use bullet points when appropriate.
- Be practical and beginner-friendly.
- If asked a simple question, answer in 2-4 sentences.
- Focus only on agriculture and farming.`,
          },

          ...messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        ],

        temperature: 0.5,
        max_tokens: 250,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("STATUS:", response.status);
console.error(JSON.stringify(data, null, 2));
    throw new Error(
      data?.error?.message || "OpenRouter request failed"
    );
  }

  return (
    data.choices?.[0]?.message?.content ??
    "No response received."
  );
}

