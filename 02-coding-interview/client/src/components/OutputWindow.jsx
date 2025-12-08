import React from "react";

const OutputWindow = ({ output }) => {
  return (
    <div className="outputWindow">
      <strong>Output:</strong>
      {output && output.length > 0 ? (
        output.map((line, i) => (
          <div key={i} className={`outputLine ${line.isError ? "error" : ""}`}>
            {line.text}
          </div>
        ))
      ) : (
        <div style={{ opacity: 0.5, marginTop: "5px" }}>
          Click "Run" to see output (JS only)...
        </div>
      )}
    </div>
  );
};

export default OutputWindow;
