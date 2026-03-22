import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();

/* ===============================
   MIDDLEWARE
================================ */
app.use(cors({
  origin: ["http://localhost:5173", "http://127.0.0.1:5173"]
}));

app.use(express.json({ limit: "10mb" }));

// Request logger (must be before routes)
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

console.log("🚀 SERVER LOADING...");

/* ===============================
   Azure OpenAI Client
================================ */
const client = new OpenAI({
  apiKey: process.env.AZURE_OPENAI_API_KEY,
  baseURL: `${process.env.AZURE_OPENAI_ENDPOINT}/openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT}`,
  defaultQuery: {
    "api-version": process.env.AZURE_OPENAI_API_VERSION
  },
  defaultHeaders: {
    "api-key": process.env.AZURE_OPENAI_API_KEY
  }
});

/* ===============================
   BASIC ROUTES
================================ */
app.get("/health", (req, res) => {
  res.send("OK");
});

app.get("/step", (req, res) => {
  res.json({ message: "ok" });
});

/* ===============================
   UPDATE FEEDBACK
================================ */
app.post("/feedback", async (req, res) => {
  try {
    console.log("🧠 /feedback endpoint hit");

    const { imageBase64, look, currentStep } = req.body;

    if (!imageBase64 || !look || !currentStep) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const response = await client.chat.completions.create({
      messages: [
        {
          role: "system",
          content:
            "You are a professional makeup artist. Give feedback only on the current step. Do NOT suggest the next step."
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `The user is doing a ${look} makeup look. The current step is: ${currentStep}. Evaluate it.`
            },
            {
              type: "image_url",
              image_url: { url: imageBase64 }
            }
          ]
        }
      ]
    });

    res.json({ feedback: response.choices?.[0]?.message?.content });
  } catch (err) {
    console.error("❌ /feedback error:", err);
    res.status(500).json({ error: "Failed to generate feedback" });
  }
});

/* ===============================
   PERSONALIZED STEP
================================ */
app.post("/step", async (req, res) => {
  try {
    console.log("➡️ /step endpoint hit");

    const { imageBase64, look, nextStep } = req.body;

    if (!imageBase64 || !look || !nextStep) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const response = await client.chat.completions.create({
      messages: [
        {
          role: "system",
          content:
            "You are a professional makeup artist. Give personalized step-by-step guidance."
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `The user is doing ${look}. Next step: ${nextStep}. Explain clearly based on image.`
            },
            {
              type: "image_url",
              image_url: { url: imageBase64 }
            }
          ]
        }
      ]
    });

    res.json({ instruction: response.choices?.[0]?.message?.content });
  } catch (err) {
    console.error("❌ /step error:", err);
    res.status(500).json({ error: "Failed to generate step guidance" });
  }
});

/* ===============================
   ASK
================================ */
app.post("/ask", async (req, res) => {
  try {
    const { look, step, instruction, question } = req.body;

    if (!question || !instruction) {
      return res.status(400).json({ error: "Missing question or instruction" });
    }

    const response = await client.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are a helpful makeup artist."
        },
        {
          role: "user",
          content: `Look: ${look}, Step: ${step}, Instruction: ${instruction}, Question: ${question}`
        }
      ]
    });

    res.json({ answer: response.choices?.[0]?.message?.content });
  } catch (err) {
    console.error("❌ /ask error:", err);
    res.status(500).json({ error: "Failed to answer question" });
  }
});

/* ===============================
   RATE
================================ */
app.post("/rate", async (req, res) => {
  try {
    const { imageBase64, look } = req.body;

    const response = await client.chat.completions.create({
      messages: [
        {
          role: "system",
          content:
            "You are a makeup expert. Give rating out of 10 with suggestions."
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Rate this ${look} makeup look.`
            },
            {
              type: "image_url",
              image_url: { url: imageBase64 }
            }
          ]
        }
      ]
    });

    res.json({ rating: response.choices?.[0]?.message?.content });
  } catch (err) {
    console.error("❌ /rate error:", err);
    res.status(500).json({ error: "Failed to rate look" });
  }
});

/* ===============================
   START SERVER (MAC FIX)
================================ */
app.listen(5001, "0.0.0.0", () => {
  console.log("✅ Backend running on http://localhost:5001");
});