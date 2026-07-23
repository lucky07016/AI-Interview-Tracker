import React, { useState } from 'react';
import { 
  Sparkles, Play, Award, CheckCircle2, XCircle, ChevronRight, 
  MessageSquare, RefreshCw, Layers, ShieldAlert, Cpu, Eye, EyeOff 
} from 'lucide-react';
import { generateQuestions, evaluateAnswer } from '../../fallbackEngine.js';

export default function InteractiveSandbox({ apiKey, useFallback, model }) {
  // Generation state
  const [role, setRole] = useState('Software Engineer');
  const [roundType, setRoundType] = useState('technical');
  const [topic, setTopic] = useState('React Hooks');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(2);
  const [generating, setGenerating] = useState(false);
  
  // Questions list
  const [questions, setQuestions] = useState([]);
  const [activeQuestion, setActiveQuestion] = useState(null);
  
  // Answer & Evaluation State
  const [answer, setAnswer] = useState('');
  const [includeCodeTests, setIncludeCodeTests] = useState(false);
  const [testsPassed, setTestsPassed] = useState(0);
  const [testsTotal, setTestsTotal] = useState(5);
  const [showRubric, setShowRubric] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [evalError, setEvalError] = useState('');

  const clearConversation = () => {
    setQuestions([]);
    setActiveQuestion(null);
    setAnswer('');
    setEvaluationResult(null);
    setEvalError('');
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    clearConversation();
    
    try {
      const input = { mode: 'generate', role, round_type: roundType, topic, difficulty, count };
      const runOffline = useFallback || !apiKey;
      let result;

      if (runOffline) {
        result = generateQuestions(input);
      } else {
        const selectedModel = model || 'gemini-2.0-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`;
        const systemInstruction = 'You are the scoring and question-generation engine for an AI interview system. Respond with ONLY valid JSON — no markdown, no commentary, no code fences.';
        const userPrompt = `Generate ${count} questions for a ${roundType} interview. Role: ${role}, Topic: ${topic}, Difficulty: ${difficulty}. Output Schema: { "questions": [ { "text": string, "ideal_answer_points": [string], "difficulty": string, "topic": string } ] }`;

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: userPrompt }] }],
            systemInstruction: { parts: [{ text: systemInstruction }] },
            generationConfig: { responseMimeType: "application/json" }
          })
        });

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`);
        }
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        result = JSON.parse(text);
      }

      setQuestions(result.questions || []);
      if (result.questions?.length > 0) {
        setActiveQuestion(result.questions[0]);
      }
    } catch (err) {
      console.error(err);
      const result = generateQuestions({ mode: 'generate', role, round_type: roundType, topic, difficulty, count });
      setQuestions(result.questions || []);
      if (result.questions?.length > 0) {
        setActiveQuestion(result.questions[0]);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (!activeQuestion) return;
    setEvaluating(true);
    setEvaluationResult(null);
    setEvalError('');

    try {
      const codeTests = includeCodeTests ? { passed: Number(testsPassed), total: Number(testsTotal) } : null;
      const input = {
        mode: 'evaluate',
        question: activeQuestion.text,
        ideal_answer_points: activeQuestion.ideal_answer_points,
        candidate_answer: answer,
        round_type: roundType,
        code_test_results: codeTests
      };

      const runOffline = useFallback || !apiKey;
      let result;

      if (runOffline) {
        result = evaluateAnswer(input);
      } else {
        const selectedModel = model || 'gemini-2.0-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`;
        const systemInstruction = 'You are the scoring and question-generation engine for an AI interview system. Respond with ONLY valid JSON — no markdown, no commentary, no code fences. Apply evaluation rules strictly.';
        const userPrompt = `Evaluate this response:
Question: ${input.question}
Ideal Answer Points: ${JSON.stringify(input.ideal_answer_points)}
Candidate's Answer: ${input.candidate_answer}
Round Type: ${input.round_type}
Code Test Results: ${JSON.stringify(input.code_test_results)}

Return Schema:
{
  "scores": { "correctness": number, "communication": number, "depth": number, "composite": number },
  "matched_points": [string],
  "missed_points": [string],
  "feedback": string,
  "suggested_next_difficulty": "easy" | "medium" | "hard"
}`;

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: userPrompt }] }],
            systemInstruction: { parts: [{ text: systemInstruction }] },
            generationConfig: { responseMimeType: "application/json" }
          })
        });

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`);
        }
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        result = JSON.parse(text);
      }

      setEvaluationResult(result);
    } catch (err) {
      console.error(err);
      setEvalError('API scoring failed. Displaying local heuristic metrics...');
      const fallbackResult = evaluateAnswer({
        question: activeQuestion.text,
        ideal_answer_points: activeQuestion.ideal_answer_points,
        candidate_answer: answer,
        round_type: roundType,
        code_test_results: includeCodeTests ? { passed: Number(testsPassed), total: Number(testsTotal) } : null
      });
      setEvaluationResult(fallbackResult);
    } finally {
      setEvaluating(false);
    }
  };

  const getScoreColorClass = (score) => {
    if (score >= 80) return 'emerald';
    if (score >= 50) return 'amber';
    return 'rose';
  };

  return (
    <div className="sandbox-layout animate-fadeIn">
      {/* LEFT: Generation & Selection Column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Form Card */}
        <div className="glass-card" style={{ position: 'relative' }}>
          <div className="flex-align-center" style={{ gap: '0.625rem', marginBottom: '1.25rem' }}>
            <Sparkles style={{ width: '1.25rem', height: '1.25rem', color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold' }}>Generate Questions</h3>
          </div>

          <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Target Job Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="input-field"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Round Type</label>
                <select
                  value={roundType}
                  onChange={(e) => setRoundType(e.target.value)}
                  className="input-field"
                >
                  <option value="technical">Technical</option>
                  <option value="hr">HR / Behavioral</option>
                </select>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="input-field"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Core Topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Question Count</label>
              <input
                type="number"
                min="1"
                max="5"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="input-field"
              />
            </div>

            <button
              type="submit"
              disabled={generating}
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.875rem' }}
            >
              {generating ? (
                <>
                  <RefreshCw style={{ width: '1rem', height: '1rem' }} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Cpu style={{ width: '1rem', height: '1rem' }} />
                  Generate Questions
                </>
              )}
            </button>
          </form>
        </div>

        {/* Question Selector List */}
        {questions.length > 0 && (
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h4 style={{ fontSize: '0.875rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>Questions Queue</h4>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {questions.map((q, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setActiveQuestion(q);
                    setEvaluationResult(null);
                    setAnswer('');
                  }}
                  className={`question-item ${activeQuestion?.text === q.text ? 'active' : ''}`}
                >
                  <div className="question-item-header">
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary)' }}>Q{idx + 1}</span>
                    <span className={`badge ${q.difficulty === 'hard' ? 'badge-primary' : q.difficulty === 'medium' ? 'badge-warning' : 'badge-success'}`}>
                      {q.difficulty}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: activeQuestion?.text === q.text ? 'white' : 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {q.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: Answering & Evaluation Column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {activeQuestion ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Question Details Card */}
            <div className="glass-card" style={{ position: 'relative', borderLeft: '4px solid var(--primary)', paddingLeft: '2rem' }}>
              <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary)' }}>
                  Active Interview Question ({activeQuestion.topic})
                </span>
                
                <button
                  onClick={() => setShowRubric(!showRubric)}
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', gap: '0.35rem' }}
                >
                  {showRubric ? <EyeOff style={{ width: '0.875rem', height: '0.875rem' }} /> : <Eye style={{ width: '0.875rem', height: '0.875rem' }} />}
                  <span>{showRubric ? 'Hide Rubric' : 'Show Rubric'}</span>
                </button>
              </div>

              <h2 style={{ fontSize: '1.35rem', fontWeight: '800', lineHeight: 1.4, color: 'white' }}>
                {activeQuestion.text}
              </h2>

              {showRubric && (
                <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'rgba(0, 0, 0, 0.2)', border: '1px solid var(--border-color)', borderRadius: '0.75rem' }} className="animate-fadeIn">
                  <h4 style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                    Ideal Answer Rubric (Required Conceptual Coverage)
                  </h4>
                  <ul style={{ listStyleType: 'none', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {activeQuestion.ideal_answer_points.map((pt, i) => (
                      <li key={i} style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Answer Input Panel */}
            <div className="glass-card">
              <form onSubmit={handleEvaluate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="flex-between">
                  <label style={{ fontSize: '0.875rem', fontWeight: 'bold' }}>Your Response</label>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dark)' }}>
                    Word count: {answer.trim() ? answer.trim().split(/\s+/).length : 0}
                  </span>
                </div>

                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type or paste your detailed answer here. Structure it logically and provide specific architectural, logical, or behavioral examples depending on the question..."
                  rows={8}
                  className="input-field"
                  style={{ resize: 'none', lineHeight: '1.6' }}
                />

                {/* Optional code test configurations for technical rounds */}
                {roundType === 'technical' && (
                  <div style={{ padding: '0.75rem 1rem', background: 'rgba(0, 0, 0, 0.15)', border: '1px solid var(--border-color)', borderRadius: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div className="flex-align-center">
                      <input
                        type="checkbox"
                        id="codeTests"
                        checked={includeCodeTests}
                        onChange={(e) => setIncludeCodeTests(e.target.checked)}
                        style={{ cursor: 'pointer' }}
                      />
                      <label htmlFor="codeTests" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600', cursor: 'pointer' }}>
                        Include automated code test results for this evaluation
                      </label>
                    </div>

                    {includeCodeTests && (
                      <div className="flex-align-center animate-slideUp" style={{ paddingLeft: '1.5rem', gap: '1.5rem' }}>
                        <div className="flex-align-center" style={{ gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Passed:</span>
                          <input
                            type="number"
                            min="0"
                            max={testsTotal}
                            value={testsPassed}
                            onChange={(e) => setTestsPassed(Number(e.target.value))}
                            className="input-field"
                            style={{ width: '4rem', padding: '0.25rem', textAlign: 'center' }}
                          />
                        </div>
                        <div className="flex-align-center" style={{ gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total:</span>
                          <input
                            type="number"
                            min="1"
                            value={testsTotal}
                            onChange={(e) => setTestsTotal(Number(e.target.value))}
                            className="input-field"
                            style={{ width: '4rem', padding: '0.25rem', textAlign: 'center' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={evaluating || !answer.trim()}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '1rem', fontSize: '0.95rem' }}
                >
                  {evaluating ? (
                    <>
                      <RefreshCw style={{ width: '1rem', height: '1rem' }} className="animate-spin" />
                      Evaluating Performance...
                    </>
                  ) : (
                    <>
                      <Award style={{ width: '1rem', height: '1rem' }} />
                      Evaluate & Score Answer
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Error notifications */}
            {evalError && (
              <div className="alert-box alert-danger">
                <ShieldAlert style={{ width: '1.125rem', height: '1.125rem', flexShrink: 0 }} />
                <span>{evalError}</span>
              </div>
            )}

            {/* Evaluation Results Card Dashboard */}
            {evaluationResult && (
              <div className="animate-fadeIn" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                
                {/* 4 Metrics dials */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem' }}>
                  {Object.entries(evaluationResult.scores || {}).map(([key, score]) => (
                    <div key={key} className="glass-card" style={{ padding: '1rem 0.5rem', textAlign: 'center' }}>
                      <span style={{ color: 'var(--text-dark)', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '0.75rem' }}>
                        {key}
                      </span>
                      <div className={`score-circle ${getScoreColorClass(score)}`}>
                        <span className="score-value">{score}</span>
                        <span style={{ fontSize: '0.625rem', opacity: 0.5 }}>/ 100</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Rubric matched/missed listings */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
                  
                  {/* Matched Points */}
                  <div className="glass-card" style={{ borderTop: '3px solid var(--success)' }}>
                    <div className="flex-align-center" style={{ gap: '0.5rem', color: 'var(--success)', fontWeight: 'bold', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
                      <CheckCircle2 style={{ width: '1.125rem', height: '1.125rem' }} />
                      <span>Matched Points ({evaluationResult.matched_points?.length || 0})</span>
                    </div>

                    {evaluationResult.matched_points?.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {evaluationResult.matched_points.map((pt, i) => (
                          <div key={i} style={{ padding: '0.625rem 0.875rem', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.1)', borderRadius: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-main)', lineHeight: '1.4' }}>
                            {pt}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-dark)', fontSize: '0.75rem', fontStyle: 'italic' }}>No ideal points were matched in the response.</p>
                    )}
                  </div>

                  {/* Missed Points */}
                  <div className="glass-card" style={{ borderTop: '3px solid var(--danger)' }}>
                    <div className="flex-align-center" style={{ gap: '0.5rem', color: 'var(--danger)', fontWeight: 'bold', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
                      <XCircle style={{ width: '1.125rem', height: '1.125rem' }} />
                      <span>Missed Points ({evaluationResult.missed_points?.length || 0})</span>
                    </div>

                    {evaluationResult.missed_points?.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {evaluationResult.missed_points.map((pt, i) => (
                          <div key={i} style={{ padding: '0.625rem 0.875rem', background: 'rgba(244, 63, 94, 0.05)', border: '1px solid rgba(244, 63, 94, 0.1)', borderRadius: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-main)', lineHeight: '1.4' }}>
                            {pt}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-dark)', fontSize: '0.75rem', fontStyle: 'italic' }}>Amazing! No points were missed.</p>
                    )}
                  </div>

                </div>

                {/* Candidate Feedback */}
                <div className="glass-card" style={{ position: 'relative' }}>
                  <div className="flex-between" style={{ marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <MessageSquare style={{ width: '1rem', height: '1rem', color: 'var(--primary)' }} />
                      <span>Constructive Candidate Feedback</span>
                    </h4>
                    
                    <div className="flex-align-center" style={{ gap: '0.35rem' }}>
                      <span style={{ fontSize: '0.675rem', color: 'var(--text-dark)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>Next Difficulty:</span>
                      <span className="badge badge-primary">
                        {evaluationResult.suggested_next_difficulty || 'medium'}
                      </span>
                    </div>
                  </div>

                  <p style={{ color: 'var(--text-main)', fontSize: '0.875rem', lineHeight: '1.6', fontStyle: 'italic', background: 'rgba(0,0,0,0.15)', padding: '1rem', borderRadius: '0.75rem', borderLeft: '3px solid var(--secondary)' }}>
                    "{evaluationResult.feedback}"
                  </p>
                </div>

              </div>
            )}
          </div>
        ) : (
          <div style={{ height: '420px', border: '2px dashed var(--border-color)', borderRadius: '1.25rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', background: 'rgba(0, 0, 0, 0.1)' }}>
            <Layers style={{ width: '2.5rem', height: '2.5rem', color: 'var(--text-dark)', marginBottom: '1rem', opacity: 0.5 }} />
            <h4 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>No Active Question</h4>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-dark)', maxWidth: '280px', marginTop: '0.25rem' }}>
              Select or generate a question on the left panel to begin your simulated AI evaluation session.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
