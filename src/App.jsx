import { Code2, Plus, Users, ArrowRight, Clock, Terminal } from "lucide-react";
import { Routes, Route, useNavigate } from "react-router-dom";
import InterviewRoom from "./pages/InterviewRoom";
import "./App.css";
import { useState } from "react";

function Home() {
  const navigate = useNavigate();
  const [roomId, setRoomId] = useState("");
  const [joinId, setJoinId] = useState("");
  const [showJoin, setShowJoin] = useState(false);
  async function createRoom() {
    const id = Math.random().toString(36).substring(2, 8);

    setRoomId(id);
    console.log("Room created:", id);

    try {
      const response = await fetch("https://codecollab-yn86.onrender.com/create-room", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roomId: id,
          language: "cpp",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Room creation failed");
        return;
      }

      console.log("Room saved in MongoDB:", result.room);

      navigate(`/room/${id}`);
    } catch (error) {
      console.error("Error creating room:", error);
      alert("Could not connect to backend!");
    }
  }
  async function joinRoom() {
    if (joinId.trim() === "") {
      alert("Please enter a Room ID");
      return;
    }

    const id = joinId.trim();

    try {
      const response = await fetch(`https://codecollab-yn86.onrender.com/room/${id}`);

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Room not found");
        return;
      }

      console.log("Joining room:", result.room);

      navigate(`/room/${id}`);
    } catch (error) {
      console.error("Join room error:", error);
      alert("Could not connect to backend!");
    }
  }
  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <Code2 size={28} />
          <span>CodeCollab</span>
        </div>

        <div className="nav-right">
          <button className="login-btn">Login</button>
          <button className="signup-btn">Get Started</button>
        </div>
      </nav>

      <main className="main">
        <div className="hero">
          <div className="tag">
            <span className="dot"></span>
            REAL-TIME COLLABORATIVE CODING
          </div>

          <h1>
            Code together.
            <br />
            <span>Think better.</span>
          </h1>

          <p>
            A collaborative coding environment designed for technical interviews
            and problem solving.
          </p>

          <div className="actions">
            <button className="primary-btn" onClick={createRoom}>
              <Plus size={18} />
              Create Interview
            </button>

            <button className="secondary-btn" onClick={() => setShowJoin(true)}>
              Join Interview <ArrowRight size={18} />
            </button>
          </div>
          <br />
          {roomId && (
            <div className="room-info">
              <p>your room has been created</p>
              <h3>Room id : {roomId}</h3>
            </div>
          )}
          {showJoin && (
            <div className="join-box">
              <h3>Join an Interview</h3>

              <input
                type="text"
                placeholder="Enter Room ID"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    joinRoom();
                  }
                }}
              />

              <button onClick={joinRoom}>Join Room</button>

              <button onClick={() => setShowJoin(false)}>Cancel</button>
            </div>
          )}
        </div>

        <section className="features">
          <div className="feature-card">
            <Code2 size={25} />
            <h3>Live Code Editor</h3>
            <p>Write and solve problems in a shared coding environment.</p>
          </div>

          <div className="feature-card">
            <Users size={25} />
            <h3>Collaborate</h3>
            <p>Work with interviewers and candidates in real time.</p>
          </div>

          <div className="feature-card">
            <Terminal size={25} />
            <h3>Run Code</h3>
            <p>Execute your solutions and check test cases.</p>
          </div>
        </section>

        <section className="recent">
          <div>
            <h2>Recent Interviews</h2>
            <p>Your recent coding sessions will appear here.</p>
          </div>
          <div className="empty-state">
            <Clock size={32} />
            <span>No interviews yet. Create your first room!</span>
          </div>
        </section>
      </main>
    </div>
  );
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/room/:roomId" element={<InterviewRoom />} />
    </Routes>
  );
}


export default App;
