import { useState } from "react";
import axios from "axios";
import CodeEditor from "./components/CodeEditor";
import "./App.css";

const API_BASE_URL =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const LANGUAGES = {
  python: {
    id: 71,
    label: "Python",
    monaco: "python",
    template: 'print("Hello, Python!")\n',
  },
  cpp: {
    id: 54,
    label: "C++",
    monaco: "cpp",
    template:
      '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, C++!" << endl;\n    return 0;\n}\n',
  },
  c: {
    id: 50,
    label: "C",
    monaco: "c",
    template:
      '#include <stdio.h>\n\nint main() {\n    printf("Hello, C!\\n");\n    return 0;\n}\n',
  },
  java: {
    id: 62,
    label: "Java",
    monaco: "java",
    template:
      'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, Java!");\n    }\n}\n',
  },
  javascript: {
    id: 63,
    label: "JavaScript",
    monaco: "javascript",
    template: 'console.log("Hello, JavaScript!");\n',
  },
};

function App() {
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState(LANGUAGES.python.template);
  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState("");
  const [errorText, setErrorText] = useState("");
  const [explanation, setExplanation] = useState("");
  const [hint, setHint] = useState("");
  const [showExplanation, setShowExplanation] = useState(true);
  const [showHint, setShowHint] = useState(true);
  const [loadingRun, setLoadingRun] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);

  const handleLanguageChange = (e) => {
    const selected = e.target.value;
    setLanguage(selected);
    setCode(LANGUAGES[selected].template);
    setOutput("");
    setErrorText("");
    setExplanation("");
    setHint("");
  };

  const runCode = async () => {
    setLoadingRun(true);
    setOutput("⏳ Running code...");
    setErrorText("");
    setExplanation("");
    setHint("");

    try {
      const response = await axios.post(`${API_BASE_URL}/api/run`, {
        source_code: btoa(unescape(encodeURIComponent(code))),
        language_id: LANGUAGES[language].id,
        stdin: btoa(unescape(encodeURIComponent(stdin))),
      });

      const data = response.data;
      const decode = (str) =>
        str ? decodeURIComponent(escape(atob(str))) : "";

      if (data.stdout) {
        setOutput(`✅ Output:\n${decode(data.stdout)}`);
      } else if (data.compile_output) {
        const err = decode(data.compile_output);
        setOutput(`❌ Compilation Error:\n${err}`);
        setErrorText(err);
      } else if (data.stderr) {
        const err = decode(data.stderr);
        setOutput(`❌ Runtime Error:\n${err}`);
        setErrorText(err);
      } else {
        setOutput("⚠️ No output returned.");
      }
    } catch (err) {
      console.error(err);
      setOutput(
        err.response?.data?.error ||
          "❌ Error connecting to backend. Check your backend URL or server status."
      );
    } finally {
      setLoadingRun(false);
    }
  };

  const fetchAI = async (type) => {
    if (!errorText) {
      if (type === "explain") setExplanation("ℹ️ Run code with an error first.");
      else setHint("ℹ️ Run code with an error first.");
      return;
    }

    setLoadingAI(true);
    if (type === "explain") {
      setShowExplanation(true);
      setExplanation("🤖 Generating explanation...");
    } else {
      setShowHint(true);
      setHint("📝 Generating hints...");
    }

    try {
      const res = await axios.post(`${API_BASE_URL}/api/explain`, {
        text: errorText,
        type,
        language: LANGUAGES[language].label,
      });

      if (type === "explain") setExplanation(res.data.explanation);
      else setHint(res.data.explanation);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        "❌ Could not reach backend server.";
      if (type === "explain") setExplanation(msg);
      else setHint(msg);
    } finally {
      setLoadingAI(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>⚡ AI-Powered Online Compiler</h1>
        <p>Write • Compile • Run — Instantly!</p>
      </header>

      <div className="toolbar">
        <select
          className="lang-select"
          value={language}
          onChange={handleLanguageChange}
        >
          {Object.entries(LANGUAGES).map(([key, lang]) => (
            <option key={key} value={key}>
              {lang.label}
            </option>
          ))}
        </select>

        <button
          className="btn btn-run"
          onClick={runCode}
          disabled={loadingRun}
        >
          {loadingRun ? "⏳ Running..." : "▶ Run Code"}
        </button>

        <button
          className="btn btn-explain"
          onClick={() => fetchAI("explain")}
          disabled={loadingAI}
        >
          💡 Explain Error
        </button>

        <button
          className="btn btn-hint"
          onClick={() => fetchAI("hint")}
          disabled={loadingAI}
        >
          📝 Get Hint
        </button>

        <button
          className="btn btn-explain"
          onClick={() => setShowExplanation((prev) => !prev)}
        >
          {showExplanation ? "▼ Hide Explanation" : "▲ Show Explanation"}
        </button>

        <button
          className="btn btn-hint"
          onClick={() => setShowHint((prev) => !prev)}
        >
          {showHint ? "▼ Hide Hint" : "▲ Show Hint"}
        </button>
      </div>

      <div className="main-grid">
        <div className="editor-panel">
          <CodeEditor
            language={LANGUAGES[language].monaco}
            value={code}
            onChange={setCode}
          />
        </div>

        <div className="side-panel">
          <div className="card card-output">
            <h3>🧩 Input Console</h3>
            <textarea
              className="stdin-box"
              placeholder="Type input for your program (optional)..."
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
            />
            <h3>🧩 Program Output</h3>
            <pre className="output-pre">{output || "Run code to see output."}</pre>
          </div>

          {showExplanation && (
            <div className="card card-explain">
              <h3>🤖 AI Explanation</h3>
              <pre className="output-pre">
                {explanation || "Click 'Explain Error' after an error occurs."}
              </pre>
            </div>
          )}

          {showHint && (
            <div className="card card-hint">
              <h3>📝 AI Hint</h3>
              <pre className="output-pre">
                {hint || "Click 'Get Hint' for step-by-step debugging hints."}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;