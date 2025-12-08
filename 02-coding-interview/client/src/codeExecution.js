// client/src/codeExecution.js

/**
 * Executes JavaScript safely within a sandboxed iframe.
 * @param {string} code - The user code to run.
 * @returns {Promise<Array<{text: string, isError: boolean}>>}
 */
export const executeJavaScript = (code) => {
  return new Promise((resolve) => {
    const logs = [];

    // 1. Create an invisible iframe
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";

    // Sandbox allows scripts but restricts parent access (no allow-same-origin)
    iframe.sandbox = "allow-scripts";

    document.body.appendChild(iframe);

    // 2. Define the Runner Script
    // We override console.log/error to capture output and send it to parent
    const runnerScript = `
            <script>
                const send = (type, args) => {
                    // Convert args to strings for safe transport
                    const text = args.map(arg => 
                        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
                    ).join(' ');
                    window.parent.postMessage({ type, text }, '*');
                };

                // Hijack console
                console.log = (...args) => send('log', args);
                console.error = (...args) => send('error', args);
                console.warn = (...args) => send('log', args); // Treat warn as log for simplicity

                // Listen for code from parent
                window.addEventListener('message', (event) => {
                    try {
                        // Eval is safe(ish) here because we are in a sandboxed iframe
                        const result = eval(event.data);
                        // If the code returns a value (like "2+2"), print it
                        if (result !== undefined) {
                            console.log(result);
                        }
                    } catch (err) {
                        console.error(err.toString());
                    } finally {
                        // Signal execution finished
                        window.parent.postMessage({ type: 'done' }, '*');
                    }
                });
            </script>
        `;

    iframe.srcdoc = runnerScript;

    // 3. Listen for messages from the iframe
    const handleMessage = (e) => {
      // Security: In production, check e.origin, but iframe "null" origin is tricky.
      // Since we created the iframe, we trust the source effectively.

      if (e.data.type === "log") {
        logs.push({ text: e.data.text, isError: false });
      } else if (e.data.type === "error") {
        logs.push({ text: e.data.text, isError: true });
      } else if (e.data.type === "done") {
        cleanup();
      }
    };

    window.addEventListener("message", handleMessage);

    const cleanup = () => {
      window.removeEventListener("message", handleMessage);
      document.body.removeChild(iframe);
      resolve(logs);
    };

    // 4. Trigger execution after iframe loads
    iframe.onload = () => {
      // Send the code to the iframe
      iframe.contentWindow.postMessage(code, "*");
    };
  });
};

/**
 * Lazy loads Pyodide and executes Python code.
 * @param {string} code
 * @returns {Promise<Array<{text: string, isError: boolean}>>}
 */
let pyodideInstance = null;

export const executePython = async (code) => {
  const logs = [];

  // 1. Lazy Load Pyodide script
  if (!window.loadPyodide) {
    // Add script tag dynamically
    await new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js";
      script.onload = resolve;
      document.head.appendChild(script);
    });
  }

  // 2. Initialize Pyodide (once)
  if (!pyodideInstance) {
    pyodideInstance = await window.loadPyodide();
  }

  // 3. Setup output capturing
  // We can use pyodide.setStdout (v0.25+)
  pyodideInstance.setStdout({
    batched: (msg) => logs.push({ text: msg, isError: false }),
  });
  pyodideInstance.setStderr({
    batched: (msg) => logs.push({ text: msg, isError: true }),
  });

  try {
    // 4. Run the code
    await pyodideInstance.runPythonAsync(code);
  } catch (err) {
    logs.push({ text: err.toString(), isError: true });
  }

  return logs;
};
