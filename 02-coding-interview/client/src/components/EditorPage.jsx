import React, { useEffect, useState, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import Editor from "@monaco-editor/react";
import { initSocket } from "../socket";

const EditorPage = () => {
  const socketRef = useRef(null);
  const location = useLocation();
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [code, setCode] = useState("// Write code here...");
  const [output, setOutput] = useState([]);
  const [language, setLanguage] = useState("javascript");

  // Handle case where user refreshes and loses state
  useEffect(() => {
    const init = async () => {
      socketRef.current = await initSocket();

      const username = location.state?.username || "Guest";

      socketRef.current.on("connect_error", (err) => handleErrors(err));
      socketRef.current.on("connect_failed", (err) => handleErrors(err));

      socketRef.current.emit("join-room", { roomId, username });

      socketRef.current.on("users-updated", (clients) => {
        setClients(clients);
      });

      socketRef.current.on("code-update", (newCode) => {
        // Only update if code is different to prevent cursor jumping or loops
        setCode((prev) => {
          if (prev !== newCode) return newCode;
          return prev;
        });
      });
    };
    init();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const handleErrors = (e) => {
    console.log("socket error", e);
    alert("Socket connection failed, try again later.");
    navigate("/");
  };

  // Broadcast changes
  const handleEditorChange = (value) => {
    setCode(value);
    if (socketRef.current) {
      socketRef.current.emit("code-change", { roomId, code: value });
    }
  };

  const copyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      alert("Room ID copied to clipboard!");
    } catch (err) {
      console.error("Failed to copy: ", err);
    }
  };

  // Safe Browser Execution (JS Only)
  const runCode = () => {
    if (language !== "javascript") {
      setOutput([
        "Only JavaScript execution is supported in browser for this demo.",
      ]);
      return;
    }

    const logList = [];
    const originalLog = console.log;

    // Hijack console.log
    console.log = (...args) => {
      logList.push(args.join(" "));
    };

    try {
      // Create function from code string and execute
      // Note: This is client-side execution.
      // For infinite loop protection, we'd need WebWorkers.
      const func = new Function(code);
      func();
    } catch (err) {
      logList.push(`Error: ${err.message}`);
    }

    // Restore console.log
    console.log = originalLog;
    setOutput(logList);
  };

  return (
    <div className="app-container">
      <div className="editor-page">
        {/* Sidebar */}
        <div className="sidebar">
          <h3>Connected</h3>
          <div className="user-list">
            {clients.map((client) => (
              <div key={client.socketId} className="user-badge">
                {client.username}
              </div>
            ))}
          </div>
          <button
            className="btn"
            style={{ marginTop: "auto" }}
            onClick={copyRoomId}
          >
            Copy Room ID
          </button>
          <button
            className="btn"
            style={{ marginTop: "10px", background: "#d9534f" }}
            onClick={() => navigate("/")}
          >
            Leave Room
          </button>
        </div>

        {/* Editor Area */}
        <div className="editor-wrap">
          <div className="toolbar">
            <select
              className="input"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{ width: "120px" }}
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
            </select>
            <button
              className="btn"
              style={{ background: "#28a745" }}
              onClick={runCode}
            >
              Run Code ▶
            </button>
          </div>

          <Editor
            height="100%"
            theme="vs-dark"
            language={language}
            value={code}
            onChange={handleEditorChange}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
            }}
          />
        </div>
      </div>

      {/* Terminal/Output */}
      <div className="output-panel">
        <div style={{ color: "#888", marginBottom: "5px" }}>Output:</div>
        {output.length > 0 ? (
          output.map((line, i) => <div key={i}>{line}</div>)
        ) : (
          <div style={{ color: "#555" }}>Click 'Run Code' to see output...</div>
        )}
      </div>
    </div>
  );
};

export default EditorPage;
