import { useParams } from "react-router-dom";
import "./InterviewRoom.css";
import Editor from "@monaco-editor/react";
import { useState, useEffect } from "react";
import { socket } from "../socket";

function InterviewRoom() {
  const { roomId } = useParams();

  const [output, setOutput] = useState("Output will appear here...");
  const [input, setInput] = useState("");
  const [executionTime, setExecutionTime] = useState("");
  const [status, setStatus] = useState("");

  const [room, setRoom] = useState(null);
  const [roomLoading, setRoomLoading] = useState(true);
  const [roomError, setRoomError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");

  const [code, setCode] = useState(
    "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    \n}",
  );

  const [language, setLanguage] = useState("cpp");

  // Fetch room details from MongoDB
  useEffect(() => {
    async function fetchRoom() {
      try {
        const response = await fetch(`https://codecollab-yn86.onrender.com/room/${roomId}`);

        const result = await response.json();

        if (!response.ok) {
          setRoomError(result.error || "Room not found");
          return;
        }

        setRoom(result.room);
        setLanguage(result.room.language);

        console.log("Room details:", result.room);
      } catch (error) {
        console.error("Error fetching room:", error);
        setRoomError("Backend connection failed");
      } finally {
        setRoomLoading(false);
      }
    }

    fetchRoom();
  }, [roomId]);

  // Socket.IO connection and room joining
  useEffect(() => {
    if (!room) return;

    function handleConnect() {
      console.log("Connected to server:", socket.id);

      setConnectionStatus("Connected");

      // Join the current coding room
      socket.emit("join-room", roomId);
    }

    function handleDisconnect() {
      console.log("Disconnected from server");
      setConnectionStatus("Disconnected");
    }
    function handleCodeUpdate(data) {
      setCode(data.code);
    }

    function handleJoinedRoom(joinedRoomId) {
      console.log("Successfully joined room:", joinedRoomId);
    }

    function handleUserJoined(user) {
      console.log("Another user joined:", user.socketId);
    }

    function handleUserLeft(user) {
      console.log("Another user left:", user.socketId);
    }

    function handleRoomError(message) {
      console.error("Room error:", message);
      setRoomError(message);
    }

    // Register event listeners
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("joined-room", handleJoinedRoom);
    socket.on("user-joined", handleUserJoined);
    socket.on("user-left", handleUserLeft);
    socket.on("room-error", handleRoomError);
    socket.on("code-update", handleCodeUpdate);
    // Connect or handle an existing connection
    if (socket.connected) {
      handleConnect();
    } else {
      socket.connect();
    }

    // Cleanup when leaving the interview room
    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("joined-room", handleJoinedRoom);
      socket.off("user-joined", handleUserJoined);
      socket.off("user-left", handleUserLeft);
      socket.off("room-error", handleRoomError);
      socket.off("code-update", handleCodeUpdate);

      socket.disconnect();
    };
  }, [room, roomId]);

  // Execute code using Judge0
  async function testbackend() {
    setOutput("Sending code to backend...");

    try {
      const response = await fetch("https://codecollab-yn86.onrender.com/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: code,
          language: language,
          input: input,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setOutput(result.error || "Code execution failed");
        return;
      }

      setStatus(result.status);
      setExecutionTime(result.time);

      setOutput(result.error || result.output || "No output");

      console.log("Backend response:", result);
    } catch (error) {
      console.error(error);
      setOutput("Backend connection failed!");
    }
  }

  return (
    <>
      {roomLoading && <p>Loading room...</p>}

      {roomError && <p>{roomError}</p>}

      {!roomLoading && !roomError && room && (
        <div className="room-container">
          <div className="room-header">
            <h2>CodeCollab</h2>

            <div className="room-info">
              <span>Room ID: {roomId}</span>
            </div>

            <span className="livestatus">● {connectionStatus}</span>
          </div>

          <div className="room-main">
            <div className="problem-panel">
              <h3>Problem Description</h3>

              <h2>Two Sum</h2>

              <p>
                Given an array of integers nums and an integer target, return
                indices of the two numbers such that they add up to target.
              </p>

              <h4>Example:</h4>

              <pre>
                Input: nums = [2,7,11,15], target = 9{"\n"}
                Output: [0,1]
              </pre>
            </div>

            <div className="editor-panel">
              <div className="editor-header">
                <h3>Code Editor</h3>

                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="cpp">C++</option>
                  <option value="python">Python</option>
                  <option value="java">Java</option>
                </select>
              </div>

              <Editor
                height="400px"
                theme="vs-dark"
                language={language}
                value={code}
                onChange={(value) => {
                  const newCode = value || "";
                  
                  setCode(newCode);
                  console.log("Sender:", socket.id);

                  socket.emit("code-change", {
                    code: newCode,
                  });
                }}
              />
            </div>
          </div>

          <div className="input-panel">
            <h3>Input</h3>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter your input here..."
            />
          </div>

          <div className="output-panel">
            <div className="output-header">
              <h3>Output</h3>

              <div className="output-actions">
                <button
                  className="clear-btn"
                  onClick={() => {
                    setOutput("");
                    setStatus("");
                    setExecutionTime("");
                  }}
                >
                  Clear
                </button>

                <button className="run-btn" onClick={testbackend}>
                  ▶ Run Code
                </button>
              </div>
            </div>

            <div className="output-info">
              <span
                className={status === "Accepted" ? "accepted" : "error-status"}
              >
                {status}
              </span>

              <span>
                Time:{" "}
                {executionTime === "N/A"
                  ? "Not available"
                  : `${executionTime}s`}
              </span>
            </div>

            <div className="output-content">
              <pre>{output || "Your output will appear here..."}</pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default InterviewRoom;
