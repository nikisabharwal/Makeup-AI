import { useState } from "react";
import CameraView from "./cameraView";
import FinishLook from "./FinishLook";
import "./App.css";

const looks = [
  {
    id: "natural",
    name: "Natural Glow",
    description: "Fresh, minimal, everyday makeup",
    image: "/natural.jpg"
  },
  {
    id: "soft-glam",
    name: "Soft Glam",
    description: "Polished and balanced glam",
    image: "/soft-glam.jpg"
  },
  {
    id: "full-glam",
    name: "Full Glam",
    description: "Bold, dramatic night look",
    image: "/full-glam.jpg"
  }
];

export default function App() {
  const [selectedLook, setSelectedLook] = useState(null);
  const [isFinished, setIsFinished] = useState(false);

  const resetApp = () => {
    setIsFinished(false);
    setSelectedLook(null);
  };

  return (
    <div className="app-shell">
      <div className="app-container">

        <div className="top-bar">
          <div className="logo">MakeupAI</div>
        </div>

        {!selectedLook ? (
          <>
            <div className="hero">
              <h1>Find Your Perfect Look</h1>
              <p>AI-powered real-time makeup guidance</p>
            </div>

            <div className="look-grid">
              {looks.map((look) => (
                <div
                  key={look.id}
                  className="look-card"
                  onClick={() => {
                    setSelectedLook(look);
                    setIsFinished(false);
                  }}
                >
                  <img src={look.image} alt={look.name} />
                  <div className="look-content">
                    <h3>{look.name}</h3>
                    <p>{look.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : isFinished ? (
          <FinishLook
            look={selectedLook.name}
            onBack={resetApp}
          />
        ) : (
          <CameraView
            look={selectedLook.name}
            onBack={resetApp}
            onFinish={() => setIsFinished(true)}
          />
        )}

      </div>
    </div>
  );
}
