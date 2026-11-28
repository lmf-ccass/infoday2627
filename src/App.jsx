import { useRef, useState } from 'react';
import './App.css';
import { BASES, TRAITS, ENVS, MAX_TRAITS } from './data';
import { buildPrompt, calcSurvival, generateImage } from './logic';

export default function App() {
  const [base, setBase] = useState(null);
  const [traits, setTraits] = useState([]);
  const [env, setEnv] = useState(null);

  const [phase, setPhase] = useState('idle'); // idle | loading | done | error
  const [result, setResult] = useState(null); // { src, prompt, survival }
  const [error, setError] = useState('');

  // 金鑰只放在記憶體,不存 localStorage
  const keyRef = useRef('');
  const [keyDraft, setKeyDraft] = useState('');
  const [keySet, setKeySet] = useState(false);

  const ready = base && traits.length > 0 && env;

  function lockKey(v) {
    const t = v.trim();
    if (!t) return;
    keyRef.current = t;
    setKeyDraft('');
    setKeySet(true);
  }

  function toggleTrait(id) {
    setTraits((cur) =>
      cur.includes(id)
        ? cur.filter((x) => x !== id)
        : cur.length >= MAX_TRAITS ? cur : [...cur, id]
    );
  }

  async function onGenerate() {
    const prompt = buildPrompt(base, traits, env);
    const survival = calcSurvival(base, traits, env);
    setPhase('loading');
    setError('');
    try {
      const src = await generateImage(prompt, keyRef.current);
      setResult((old) => {
        if (old) URL.revokeObjectURL(old.src);
        return { src, prompt, survival };
      });
      setPhase('done');
    } catch (e) {
      setError(e.message);
      setPhase('error');
    }
  }

  function onReset() {
    setResult((old) => {
      if (old) URL.revokeObjectURL(old.src);
      return null;
    });
    setBase(null);
    setTraits([]);
    setEnv(null);
    setError('');
    setPhase('idle');
  }

  const busy = phase === 'loading';

  return (
    <div className="app">
      <header>
        <h1>🧬 古今生物狂想曲:AI 基因站</h1>
        <p>扮演基因工程師,創造前所未見的混合生物</p>
      </header>

      <div className="layout">
        {/* ---------- 左側控制面板 ---------- */}
        <section className="panel controls">
          <h2><span className="step emerald">1</span> 演化基底(單選)</h2>
          <div className="chips">
            {BASES.map((b) => (
              <button
                key={b.id} type="button" disabled={busy}
                className={`chip emerald ${base === b.id ? 'on' : ''}`}
                onClick={() => setBase(b.id)}
              >
                {b.icon} {b.label}
              </button>
            ))}
          </div>

          <h2>
            <span className="step cyan">2</span> 基因特徵(可多選,最多 {MAX_TRAITS})
            <small>{traits.length}/{MAX_TRAITS}</small>
          </h2>
          <div className="chips scroll">
          {TRAITS.map((t) => {
              const on = traits.includes(t.id);
              const full = !on && traits.length >= MAX_TRAITS;
              return (
                <button
                  key={t.id} type="button" disabled={busy || full}
                  className={`chip cyan ${on ? 'on' : ''}`}
                  onClick={() => toggleTrait(t.id)}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <h2><span className="step purple">3</span> 生態棲息地(單選)</h2>
          <div className="chips">
            {ENVS.map((e) => (
              <button
                key={e.id} type="button" disabled={busy}
                className={`chip purple ${env === e.id ? 'on' : ''}`}
                onClick={() => setEnv(e.id)}
              >
                {e.icon} {e.label}
              </button>
            ))}
          </div>

          <button
            type="button" className="generate"
            disabled={!ready || busy} onClick={onGenerate}
          >
            {busy ? '合成中…' : ready ? '🧬 開始基因合成' : '請先完成三個步驟'}
          </button>

          <details className="staff">
            <summary>工作人員設定</summary>
            <input
              type="password" autoComplete="off" value={keyDraft}
              placeholder={keySet ? '●●●●●●●●(已設定)' : '貼上 pk_ 金鑰'}
              onChange={(e) => setKeyDraft(e.target.value)}
              onPaste={(e) => { e.preventDefault(); lockKey(e.clipboardData.getData('text')); }}
              onBlur={() => lockKey(keyDraft)}
              onKeyDown={(e) => e.key === 'Enter' && lockKey(keyDraft)}
            />
            <p className="hint">金鑰只存在記憶體,重新整理就消失。</p>
          </details>
        </section>

        {/* ---------- 右側觀察區 ---------- */}
        <section className="panel viewer">
          {phase === 'idle' && (
            <div className="center">
              <div className="big">🧪</div>
              <p>等待基因序列…<br />請在左側完成三個步驟</p>
            </div>
          )}

          {phase === 'loading' && (
            <div className="center">
              <div className="dna" aria-hidden="true">🧬</div>
              <p>AI 正在繪製生態圖像…<br /><small>約需 10 到 30 秒</small></p>
            </div>
          )}

          {phase === 'error' && (
            <div className="center">
              <div className="big">⚠️</div>
              <p className="error">{error}</p>
              <p><small>你的選擇還在,再按一次「開始基因合成」即可</small></p>
            </div>
          )}

          {phase === 'done' && result && (
            <div className="result">
              <img src={result.src} alt="AI 生成的混合生物" />

              <div className="survival">
                <div className="sv-head">
                  <strong>生存機率 {result.survival.score}%</strong>
                  <span>{result.survival.level}</span>
                </div>
                <div className="bar">
                  <div
                    className={`fill ${result.survival.score >= 70 ? 'hi' : result.survival.score >= 40 ? 'mid' : 'lo'}`}
                    style={{ width: `${result.survival.score}%` }}
                  />
                </div>
                <ul>
                  {result.survival.notes.length === 0 && <li>沒有特別加分或扣分</li>}
                  {result.survival.notes.map((n, i) => (
                    <li key={i} className={n.good ? 'good' : 'bad'}>{n.text}</li>
                  ))}
                </ul>
              </div>

              <details>
                <summary>查看實際使用的 AI 提示詞</summary>
                <p className="prompt">{result.prompt}</p>
              </details>

              <button type="button" className="reset" onClick={onReset}>
                🔄 重置基因站
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}