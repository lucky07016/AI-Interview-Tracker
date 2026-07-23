import React, { useState } from 'react';
import { Play, Copy, Check, Info, FileText } from 'lucide-react';
import { generateQuestions, evaluateAnswer } from '../../fallbackEngine.js';

const GENERATE_TEMPLATE = `{
  "mode": "generate",
  "role": "Software Engineer",
  "round_type": "technical",
  "topic": "JavaScript Closures",
  "difficulty": "medium",
  "count": 2
}`;

const EVALUATE_TEMPLATE = `{
  "mode": "evaluate",
  "question": "What is a closure in JavaScript, and how is it used to emulate private methods?",
  "ideal_answer_points": [
    "A closure is a function combined with its lexical environment.",
    "It allows an inner function to access variables from an outer scope.",
    "It emulates private methods by returning public functions that share access to private variables."
  ],
  "candidate_answer": "A closure is when an inner function remembers variables from its outer
   scope. We can make private variables inside a function and return public methods that edit them,
   thus creating private variables.",
  "round_type": "technical",
  "code_test_results": null
}`;

export default function JsonPlayground({ apiKey, useFallback, model }) {
  const [inputText, setInputText] = useState(GENERATE_TEMPLATE);
  const [outputText, setOutputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const loadTemplate = (type) => {
    setError('');
    if (type === 'generate') {
      setInputText(GENERATE_TEMPLATE);
    } else {
      setInputText(EVALUATE_TEMPLATE);
    }
  };

  const copyToClipboard = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const executeEngine = async () => {
    setError('');
    setOutputText('');
    setLoading(true);

    try {
      let parsedInput;
      try {
        parsedInput = JSON.parse(inputText);
      } catch (err) {
        throw new Error(`JSON Parsing Error: ${err.message}`);
      }

      if (!parsedInput.mode || (parsedInput.mode !== 'generate' && parsedInput.mode !== 'evaluate')) {
        throw new Error("Missing or invalid 'mode' field. Must be 'generate' or 'evaluate'.");
      }

      let result;
      const runOffline = useFallback || !apiKey;

      if (runOffline) {
        if (parsedInput.mode === 'generate') {
          result = generateQuestions(parsedInput);
        } else {
          result = evaluateAnswer(parsedInput);
        }
      } else {
        const isGen = parsedInput.mode === 'generate';
        const selectedModel = model || 'gemini-2.0-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`;

        let systemInstruction = '';
        let userPrompt = '';

        if (isGen) {
          systemInstruction = 'You are the scoring and question-generation engine for an AI interview system. Respond with ONLY valid JSON — no markdown, no commentary, no code fences.';
          userPrompt = `Generate ${parsedInput.count || 2} questions for a ${parsedInput.round_type || 'technical'} interview. Role: ${parsedInput.role || 'Software Engineer'}, Topic: ${parsedInput.topic || 'general'}, Difficulty: ${parsedInput.difficulty || 'medium'}. Return schema: { "questions": [ { "text": string, "ideal_answer_points": [string], "difficulty": string, "topic": string } ] }`;
        } else {
          systemInstruction = 'You are the scoring and question-generation engine for an AI interview system. Respond with ONLY valid JSON — no markdown, no commentary, no code fences. Apply evaluation rules strictly.';
          userPrompt = `Evaluate this response:
Question: ${parsedInput.question}
Ideal Answer Points: ${JSON.stringify(parsedInput.ideal_answer_points)}
Candidate's Answer: ${parsedInput.candidate_answer}
Round Type: ${parsedInput.round_type}
Code Test Results: ${JSON.stringify(parsedInput.code_test_results)}

Return Schema:
{
  "scores": { "correctness": number, "communication": number, "depth": number, "composite": number },
  "matched_points": [string],
  "missed_points": [string],
  "feedback": string,
  "suggested_next_difficulty": "easy" | "medium" | "hard"
}`;
        }

        const payload = {
          contents: [{ parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemInstruction }] },
          generationConfig: { responseMimeType: "application/json" }
        };

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Gemini API Error (${response.status}): ${errText}`);
        }

        const data = await response.json();
        const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!textResponse) {
          throw new Error('Gemini API returned an empty response.');
        }

        result = JSON.parse(textResponse);
      }

      setOutputText(JSON.stringify(result, null, 2));

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid-2 animate-fadeIn">
      {/* Input Panel */}
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '620px' }}>
        <div className="flex-between" style={{ marginBottom: '1rem' }}>
          <div className="flex-align-center">
            <FileText style={{ width: '1.25rem', height: '1.25rem', color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold' }}>Input JSON</h3>
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => loadTemplate('generate')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
              Generate Template
            </button>
            <button onClick={() => loadTemplate('evaluate')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}>
              Evaluate Template
            </button>
          </div>
        </div>

        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="input-field code-editor"
          style={{ flex: 1, resize: 'none', background: 'var(--bg-input)', fontFamily: 'monospace', fontSize: '0.85rem' }}
        />

        <button onClick={executeEngine} disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', padding: '0.875rem' }}>
          <Play style={{ width: '1rem', height: '1rem' }} />
          {loading ? 'Executing Engine...' : 'Run Engine'}
        </button>
      </div>

      {/* Output Panel */}
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '620px' }}>
        <div className="flex-between" style={{ marginBottom: '1rem' }}>
          <div className="flex-align-center">
            <Info style={{ width: '1.25rem', height: '1.25rem', color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold' }}>Output JSON</h3>
          </div>

          {outputText && (
            <button
              onClick={copyToClipboard}
              className="btn btn-secondary"
              style={{ padding: '0.4rem', display: 'flex', border: 'none' }}
              title="Copy Output"
            >
              {copied ? <Check style={{ width: '1rem', height: '1rem', color: 'var(--success)' }} /> : <Copy style={{ width: '1rem', height: '1rem' }} />}
            </button>
          )}
        </div>

        {error ? (
          <div className="alert-box alert-danger" style={{ flex: 1, overflow: 'auto', fontFamily: 'monospace', margin: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <strong>Execution Error:</strong>
              <span>{error}</span>
            </div>
          </div>
        ) : outputText ? (
          <pre
            className="input-field"
            style={{ flex: 1, overflow: 'auto', background: 'var(--bg-input)', margin: 0, padding: '1rem', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '0.85rem' }}
          >
            <code>{outputText}</code>
          </pre>
        ) : (
          <div style={{ flex: 1, border: '2px dashed var(--border-color)', borderRadius: '0.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', background: 'rgba(0, 0, 0, 0.1)' }}>
            <Play style={{ width: '2rem', height: '2rem', color: 'var(--text-dark)', marginBottom: '1rem', opacity: 0.5 }} />
            <p style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-muted)' }}>Awaiting execution output...</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-dark)', maxWidth: '280px', marginTop: '0.25rem' }}>
              Configure your parameters on the left and click "Run Engine" to view the structured JSON evaluation response.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
