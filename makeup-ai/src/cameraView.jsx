import { useEffect, useRef, useState } from "react";

const STEP_FLOW = [
  "Prep skin with moisturizer",
  "Apply primer evenly",
  "Apply foundation",
  "Apply concealer",
  "Apply bronzer",
  "Add blush",
  "Add eyeshadow",
  "Apply highlighter",
  "Finish with lip product"
];

export default function CameraView({ look, onBack, onFinish }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);

  const progressPercent =
    ((stepIndex + 1) / STEP_FLOW.length) * 100;

  /* ==============================
     CAMERA INITIALIZATION
  ============================== */

  useEffect(() => {
    let stream;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCaption("Camera permission denied.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const captureFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;

    const ctx = canvas.getContext("2d");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    return canvas.toDataURL("image/jpeg");
  };

  const formatText = (text) => {
    if (!text) return null;

    const lines = text.split("\n");

    return lines.map((line, i) => {
      const parts = line.split(/(\*\*.*?\*\*)/g);

      return (
        <div key={i}>
          {parts.map((part, index) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={index}>
                  {part.replace(/\*\*/g, "")}
                </strong>
              );
            }
            return part;
          })}
        </div>
      );
    });
  };

  const analyzeStep = async () => {
    if (loading) return;
    setLoading(true);

    const imageBase64 = captureFrame();

    try {
      const res = await fetch("http://localhost:5001/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          look,
          currentStep: STEP_FLOW[stepIndex]
        })
      });

      const data = await res.json();
      setCaption(data.feedback);
    } catch {
      setCaption("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const goToNextStep = async () => {
    if (stepIndex >= STEP_FLOW.length - 1) return;

    const nextIndex = stepIndex + 1;
    const nextStep = STEP_FLOW[nextIndex];
    const imageBase64 = captureFrame();

    try {
      const res = await fetch("http://localhost:5001/step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          look,
          nextStep
        })
      });

      const data = await res.json();
      setStepIndex(nextIndex);
      setCaption(data.instruction);
      setAnswer("");
    } catch {
      setCaption("Could not generate next step guidance.");
    }
  };

  const askQuestion = async () => {
    if (!question.trim()) return;

    setAsking(true);

    try {
      const res = await fetch("http://localhost:5001/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          look,
          step: STEP_FLOW[stepIndex],
          instruction: caption,
          question
        })
      });

      const data = await res.json();
      setAnswer(data.answer);
      setQuestion("");
    } catch {
      setAnswer("Sorry, I couldn’t answer that right now.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="camera-page">

      <div className="camera-header">
        <button className="back-button" onClick={onBack}>←</button>
        <div>
          <h2>{look}</h2>
          <span className="step-badge">
            Step {stepIndex + 1} of {STEP_FLOW.length}
          </span>
        </div>
      </div>

      <div className="progress-bar-container">
        <div
          className="progress-bar-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="camera-wrapper">
        <video ref={videoRef} autoPlay playsInline />
        <canvas ref={canvasRef} hidden />
      </div>

      <div className="glass-card">
        <p><strong>Current Step:</strong> {STEP_FLOW[stepIndex]}</p>
      </div>

      <div className="dual-button-row">
        <button
          className="secondary-button half-button"
          onClick={analyzeStep}
          disabled={loading}
        >
          {loading ? "Updating..." : "Update Feedback"}
        </button>

        <button
          className="primary-button half-button"
          onClick={goToNextStep}
        >
          Get Next Step →
        </button>
      </div>

      {caption && (
        <div className="glass-card">
          {formatText(caption)}
        </div>
      )}

      {stepIndex === STEP_FLOW.length - 1 && (
        <button
          className="complete-look-button"
          onClick={onFinish}
        >
          Complete Look
        </button>
      )}

      <div className="glass-card">
        <p className="question-title">Have a question?</p>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about blending, order, products..."
        />

        <button
          className="secondary-button"
          onClick={askQuestion}
          disabled={asking}
        >
          {asking ? "Asking..." : "Ask AI"}
        </button>

        {answer && (
          <div className="answer-card">
            {formatText(answer)}
          </div>
        )}
      </div>

    </div>
  );
}
