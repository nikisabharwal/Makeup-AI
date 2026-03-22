import { useEffect, useRef, useState } from "react";

export default function FinishLook({ look, onBack }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [rating, setRating] = useState("");
  const [ratingLoading, setRatingLoading] = useState(false);

  useEffect(() => {
    let stream;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        console.log("Camera permission denied.");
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

  const rateLook = async () => {
    setRatingLoading(true);

    const imageBase64 = captureFrame();

    try {
      const res = await fetch("http://localhost:5001/rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, look })
      });

      const data = await res.json();
      setRating(data.rating);
    } catch {
      setRating("Could not rate look.");
    } finally {
      setRatingLoading(false);
    }
  };

  return (
    <div className="camera-page">

      <div className="camera-header">
        <button className="back-button" onClick={onBack}>←</button>
        <div>
          <h2>{look}</h2>
          <span className="step-badge">Complete</span>
        </div>
      </div>

      <div className="camera-wrapper">
        <video ref={videoRef} autoPlay playsInline />
        <canvas ref={canvasRef} hidden />
      </div>

      <div className="finish-card">
        <h3>🎉 Congratulations!</h3>
        <p>You’ve completed the look.</p>

        <button
          className="primary-button"
          onClick={rateLook}
          disabled={ratingLoading}
        >
          {ratingLoading ? "Rating..." : "Rate My Look"}
        </button>

        {rating && (
          <div className="rating-card">
            {rating}
          </div>
        )}

        <button
          className="secondary-button"
          onClick={onBack}
        >
          Start Over
        </button>
      </div>

    </div>
  );
}
