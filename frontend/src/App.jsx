import { useEffect, useRef, useState } from "react";

const CATS = [
  { id: "DSA", title: "DSA coding", meta: "3 problems, 90 minutes", minutes: 90,
    desc: "Easy, medium and hard problems in HackerRank style. Gemini judges your code." },
  { id: "APTITUDE", title: "Aptitude", meta: "50 questions, 60 minutes", minutes: 60,
    desc: "20 quantitative, 15 logical and 15 verbal questions." },
  { id: "TECHNICAL", title: "Technical MCQ", meta: "50 questions, 50 minutes", minutes: 50,
    desc: "DSA, OOPs, DBMS, OS, networks and output-based code questions." },
];
const LANGS = { java: "Java", python: "Python", cpp: "C++" };
const STUB = {
  java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // write your solution\n    }\n}\n",
  python: "import sys\n\ndef main():\n    data = sys.stdin.read().split()\n    # write your solution\n\nmain()\n",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // write your solution\n    return 0;\n}\n",
};
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const BASE = import.meta.env.VITE_API_URL || "";

async function api(path, body) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch(BASE + "/api" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Access-Code": localStorage.getItem("oa-code") || "" },
      body: JSON.stringify(body),
    });
    if (r.status === 401) {
      localStorage.removeItem("oa-code");
      if (attempt === 0) {
        const c = window.prompt("Enter your access code");
        if (!c) throw new Error("Access code required.");
        localStorage.setItem("oa-code", c);
        continue;
      }
      throw new Error("Wrong access code.");
    }
    if (!r.ok) throw new Error(`Server error ${r.status}. Check the backend log and your Gemini key.`);
    return r.json();
  }
}

function useCountdown(total, onEnd) {
  const [left, setLeft] = useState(total);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => {
      const l = Math.max(total - Math.floor((Date.now() - t0) / 1000), 0);
      setLeft(l);
      if (l === 0) { clearInterval(id); end.current(); }
    }, 1000);
    return () => clearInterval(id);
  }, [total]);
  return left;
}

function Top({ title, left, onSubmit, children }) {
  return (
    <header className="top">
      <strong>{title}</strong>
      <div className="top-right">
        {children}
        <span className={"timer" + (left < 300 ? " low" : "")}>{fmt(left)}</span>
        <button className="btn primary" onClick={onSubmit}>Submit test</button>
      </div>
    </header>
  );
}

function Home({ onStart, error }) {
  return (
    <main className="home">
      <h1>Placement OA simulator</h1>
      <p className="lead">Choose a round. Gemini writes a fresh test every time, modelled on TCS, Infosys, Wipro, Cognizant and Amazon online assessments.</p>
      {error && <p className="err">{error}</p>}
      <div className="cats">
        {CATS.map((c) => (
          <button key={c.id} className="cat" onClick={() => onStart(c)}>
            <h2>{c.title}</h2><span>{c.meta}</span><p>{c.desc}</p>
          </button>
        ))}
      </div>
    </main>
  );
}

function Mcq({ cat, qs, onFinish }) {
  const [ans, setAns] = useState({});
  const [cur, setCur] = useState(0);
  const [marked, setMarked] = useState({});
  const left = useCountdown(cat.minutes * 60, () => onFinish(ans));
  const q = qs[cur];
  const submit = () => {
    const un = qs.length - Object.keys(ans).length;
    if (window.confirm(`${un} question(s) unanswered. Submit the test?`)) onFinish(ans);
  };
  const clear = () => setAns(({ [cur]: _, ...rest }) => rest);
  return (
    <div className="shell">
      <Top title={cat.title} left={left} onSubmit={submit} />
      <div className="mcq">
        <section className="qpane">
          <p className="qmeta">{q.section}: {q.topic} ({q.difficulty})</p>
          <h2>Question {cur + 1} of {qs.length}</h2>
          <div className="qtext">{q.question}</div>
          {q.options.map((o, i) => (
            <button key={i} className={"opt" + (ans[cur] === i ? " sel" : "")} onClick={() => setAns({ ...ans, [cur]: i })}>
              <b>{"ABCD"[i]}</b><span>{o}</span>
            </button>
          ))}
          <div className="controls">
            <button className="btn" disabled={cur === 0} onClick={() => setCur(cur - 1)}>Previous</button>
            <button className="btn" onClick={() => setMarked({ ...marked, [cur]: !marked[cur] })}>{marked[cur] ? "Unmark review" : "Mark for review"}</button>
            <button className="btn" onClick={clear}>Clear answer</button>
            <button className="btn primary" disabled={cur === qs.length - 1} onClick={() => setCur(cur + 1)}>Save and next</button>
          </div>
        </section>
        <aside className="palette">
          <h3>Question palette</h3>
          <div className="grid">
            {qs.map((_, i) => (
              <button key={i}
                className={"pn" + (ans[i] !== undefined ? " done" : "") + (marked[i] ? " mark" : "") + (i === cur ? " now" : "")}
                onClick={() => setCur(i)}>{i + 1}</button>
            ))}
          </div>
          <p className="legend">Green: answered. Amber: marked. Outlined: current.</p>
        </aside>
      </div>
    </div>
  );
}

function McqResult({ cat, qs, ans, onHome }) {
  const [wrongOnly, setWrongOnly] = useState(false);
  const ok = (i) => ans[i] === qs[i].answerIndex;
  const score = qs.filter((_, i) => ok(i)).length;
  const attempted = Object.keys(ans).length;
  const sections = {};
  qs.forEach((q, i) => {
    const s = (sections[q.section] ||= { c: 0, t: 0 });
    s.t++; if (ok(i)) s.c++;
  });
  return (
    <main className="result">
      <h1>{cat.title}: {score} / {qs.length}</h1>
      <p className="lead">Attempted {attempted}, correct {score}, wrong {attempted - score}, skipped {qs.length - attempted}. Accuracy {attempted ? Math.round((score / attempted) * 100) : 0}%.</p>
      <div className="sections">
        {Object.entries(sections).map(([n, s]) => (
          <div key={n} className="sec"><b>{n}</b><span>{s.c} / {s.t}</span></div>
        ))}
      </div>
      <div className="row">
        <button className="btn primary" onClick={onHome}>Take another test</button>
        <label className="chk"><input type="checkbox" checked={wrongOnly} onChange={(e) => setWrongOnly(e.target.checked)} /> Show only wrong or skipped</label>
      </div>
      {qs.map((q, i) => (wrongOnly && ok(i) ? null : (
        <article key={i} className={"review " + (ok(i) ? "good" : "bad")}>
          <p className="qmeta">Q{i + 1}. {q.section}: {q.topic} ({q.difficulty})</p>
          <div className="qtext">{q.question}</div>
          {q.options.map((o, j) => (
            <div key={j} className={"ro" + (j === q.answerIndex ? " correct" : "") + (ans[i] === j && j !== q.answerIndex ? " wrong" : "")}>
              <b>{"ABCD"[j]}</b><span>{o}</span>
              {j === q.answerIndex && <em>Correct answer</em>}
              {ans[i] === j && j !== q.answerIndex && <em>Your answer</em>}
            </div>
          ))}
          {ans[i] === undefined && <p className="skip">You skipped this question.</p>}
          <p className="expl"><b>Explanation:</b> {q.explanation}</p>
        </article>
      )))}
    </main>
  );
}

function Dsa({ cat, problems, onFinish }) {
  const [lang, setLang] = useState("java");
  const [codes, setCodes] = useState(() => problems.map(() => STUB.java));
  const [cur, setCur] = useState(0);
  const left = useCountdown(cat.minutes * 60, () => onFinish(codes, lang));
  const p = problems[cur];
  const changeLang = (l) => {
    if (window.confirm("Switching language resets the code for all problems. Continue?")) {
      setLang(l); setCodes(problems.map(() => STUB[l]));
    }
  };
  const onKey = (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const t = e.target, s = t.selectionStart;
    const v = t.value.slice(0, s) + "    " + t.value.slice(t.selectionEnd);
    setCodes(codes.map((c, i) => (i === cur ? v : c)));
    requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; });
  };
  return (
    <div className="shell">
      <Top title="DSA coding round" left={left}
        onSubmit={() => window.confirm("Submit all solutions for evaluation?") && onFinish(codes, lang)}>
        <select value={lang} onChange={(e) => changeLang(e.target.value)}>
          {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Top>
      <div className="tabs">
        {problems.map((x, i) => (
          <button key={i} className={"tab" + (i === cur ? " on" : "")} onClick={() => setCur(i)}>
            Problem {i + 1} ({x.difficulty})
          </button>
        ))}
      </div>
      <div className="dsa">
        <section className="prob">
          <h2>{p.title}</h2>
          <p className="qmeta">{p.topic}</p>
          <p className="pre">{p.statement}</p>
          <h4>Input format</h4><p className="pre">{p.inputFormat}</p>
          <h4>Output format</h4><p className="pre">{p.outputFormat}</p>
          <h4>Constraints</h4><p className="pre mono">{p.constraints}</p>
          {p.examples.map((e, i) => (
            <div key={i} className="ex">
              <h4>Example {i + 1}</h4>
              <p className="mono">Input:</p><pre>{e.input}</pre>
              <p className="mono">Output:</p><pre>{e.output}</pre>
              {e.explanation && <p className="pre">{e.explanation}</p>}
            </div>
          ))}
        </section>
        <textarea className="editor" spellCheck={false} value={codes[cur]} onKeyDown={onKey}
          onChange={(e) => setCodes(codes.map((c, i) => (i === cur ? e.target.value : c)))} />
      </div>
    </div>
  );
}

function DsaResult({ problems, codes, lang, onHome }) {
  const [res, setRes] = useState(null);
  useEffect(() => {
    Promise.all(problems.map((p, i) =>
      api("/evaluate", { problem: p, language: LANGS[lang], code: codes[i] })
        .catch((e) => ({ verdict: "Evaluation failed", score: 0, feedback: e.message }))
    )).then(setRes);
  }, []);
  if (!res) return <main className="center"><div className="spin" /><p>Gemini is reviewing your code. This takes about 20 seconds.</p></main>;
  const total = Math.round(res.reduce((a, r) => a + (r.score || 0), 0));
  return (
    <main className="result">
      <h1>DSA round: {total} / 300</h1>
      <div className="row"><button className="btn primary" onClick={onHome}>Take another test</button></div>
      {res.map((r, i) => (
        <article key={i} className={"review " + (r.verdict === "Accepted" ? "good" : "bad")}>
          <h2>Problem {i + 1}: {problems[i].title}</h2>
          <p><b>{r.verdict}</b>, score {r.score} / 100{r.totalTests ? `, tests passed ${r.passedTests} / ${r.totalTests}` : ""}</p>
          {r.timeComplexity && <p className="mono">Time {r.timeComplexity}, space {r.spaceComplexity} (expected {problems[i].expectedComplexity})</p>}
          <p className="pre">{r.feedback}</p>
          {r.failingCase && (
            <div className="ex"><h4>Failing case</h4>
              <p className="mono">Input:</p><pre>{r.failingCase.input}</pre>
              <p className="mono">Expected:</p><pre>{r.failingCase.expected}</pre>
              <p className="mono">Your code gives:</p><pre>{r.failingCase.actual}</pre>
            </div>)}
          {r.optimalApproach && <p className="expl"><b>Optimal approach:</b> {r.optimalApproach}</p>}
        </article>
      ))}
    </main>
  );
}

export default function App() {
  const [screen, setScreen] = useState("home");
  const [cat, setCat] = useState(null);
  const [data, setData] = useState(null);
  const [out, setOut] = useState(null);
  const [error, setError] = useState("");
  const home = () => { setScreen("home"); setData(null); setOut(null); };

  const start = async (c) => {
    setCat(c); setError(""); setScreen("loading");
    try { setData(await api("/generate", { category: c.id })); setScreen("test"); }
    catch (e) { setError(e.message); setScreen("home"); }
  };

  if (screen === "home") return <Home onStart={start} error={error} />;
  if (screen === "loading")
    return <main className="center"><div className="spin" /><p>Generating your {cat.title} test. This takes 20 to 40 seconds.</p></main>;
  if (screen === "test")
    return cat.id === "DSA"
      ? <Dsa cat={cat} problems={data.problems} onFinish={(codes, lang) => { setOut({ codes, lang }); setScreen("result"); }} />
      : <Mcq cat={cat} qs={data.questions} onFinish={(ans) => { setOut({ ans }); setScreen("result"); }} />;
  return cat.id === "DSA"
    ? <DsaResult problems={data.problems} codes={out.codes} lang={out.lang} onHome={home} />
    : <McqResult cat={cat} qs={data.questions} ans={out.ans} onHome={home} />;
}
