import React, { useState, useRef, useEffect } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  Navigate,
} from "react-router-dom";
import Editor from "@monaco-editor/react";
import { initSocket } from "../socket";
import OutputWindow from "../components/OutputWindow";
// Import the new executor functions
import { executeJavaScript, executePython } from "../codeExecution";

const EditorPage = () => {
  const socketRef = useRef(null);
  const codeRef = useRef(null);
  const location = useLocation();
  const { roomId } = useParams();
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [code, setCode] = useState("// Type your code here...");
  const [output, setOutput] = useState([]);
  const [language, setLanguage] = useState("javascript");
  const [isRunning, setIsRunning] = useState(false); // Loading state

  if (!location.state) {
    return <Navigate to="/" />;
  }

  // ... (useEffect for socket setup remains unchanged) ...
  useEffect(() => {
    const init = async () => {
      socketRef.current = await initSocket();
      socketRef.current.on("connect_error", (err) => handleErrors(err));
      socketRef.current.on("connect_failed", (err) => handleErrors(err));
      function handleErrors(e) {
        console.log("socket error", e);
        alert("Socket connection failed, try again later.");
        navigate("/");
      }
      socketRef.current.emit("join-room", {
        roomId,
        username: location.state?.username,
      });
      socketRef.current.on("users-updated", (clients) => setClients(clients));
      socketRef.current.on("code-update", (newCode) => {
        if (newCode !== codeRef.current) {
          setCode(newCode);
          codeRef.current = newCode;
        }
      });
      socketRef.current.on("language-update", (newLanguage) =>
        setLanguage(newLanguage)
      );
    };
    init();
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const handleCodeChange = (value) => {
    codeRef.current = value;
    setCode(value);
    if (socketRef.current) {
      socketRef.current.emit("code-change", { roomId, code: value });
    }
  };

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setLanguage(newLang);
    if (socketRef.current)
      socketRef.current.emit("language-change", { roomId, language: newLang });
  };

  // --- UPDATED RUN LOGIC ---
  const runCode = async () => {
    setIsRunning(true);
    setOutput([]); // Clear previous output

    try {
      let resultLogs = [];

      if (language === "javascript") {
        resultLogs = await executeJavaScript(code);
      } else if (language === "python") {
        resultLogs = await executePython(code);
      } else {
        resultLogs = [
          {
            text: `Execution for ${language} is not supported yet.`,
            isError: true,
          },
        ];
      }

      setOutput(resultLogs);
    } catch (error) {
      setOutput([{ text: `System Error: ${error.message}`, isError: true }]);
    } finally {
      setIsRunning(false);
    }
  };

  const copyRoomId = async () => {
    /* ... */
  };
  const leaveRoom = () => {
    /* ... */
  };

  return (
    <div className="mainWrap">
      <div className="aside">
        {/* ... Sidebar ... */}
        <div className="asideInner">
          <div className="logo">Code Sync</div>
          <h3>Connected</h3>
          <div className="clientsList">
            {clients.map((client) => (
              <div key={client.socketId} className="client">
                <span className="userAvatar">
                  {client.username.substring(0, 2).toUpperCase()}
                </span>
                <span>{client.username}</span>
              </div>
            ))}
          </div>
        </div>
        {/* ... Buttons ... */}
      </div>

      <div className="editorWrap">
        <div className="toolbar">
          <select
            className="selectBox"
            value={language}
            onChange={handleLanguageChange}
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
          </select>

          <button
            className="btn runBtn"
            onClick={runCode}
            disabled={isRunning}
            style={{ opacity: isRunning ? 0.7 : 1 }}
          >
            {isRunning ? "Running..." : "Run ▶"}
          </button>
        </div>

        <Editor
          height="75vh"
          theme="vs-dark"
          language={language}
          value={code}
          onChange={handleCodeChange}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            wordWrap: "on",
            automaticLayout: true,
          }}
        />

        <OutputWindow output={output} />
      </div>
    </div>
  );
};

export default EditorPage;
