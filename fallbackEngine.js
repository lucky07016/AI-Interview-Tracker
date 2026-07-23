// Fallback / Offline Heuristic Engine for AI Interview Tracker
// This file provides realistic question generation and answer evaluation when the Gemini API is unavailable or an API key is not configured.

const PRESET_QUESTIONS = {
  technical: {
    "javascript": [
      {
        text: "What is a closure in JavaScript, and how is it used to emulate private methods?",
        ideal_answer_points: [
          "A closure is a function combined with its lexical environment.",
          "It allows an inner function to access variables from an outer function scope even after the outer function has executed.",
          "It emulates private methods by returning public functions that share access to private variables declared in the outer scope.",
          "This helps with encapsulation, data privacy, and module patterns."
        ],
        difficulty: "medium",
        topic: "javascript"
      },
      {
        text: "Explain the difference between double equals (==) and triple equals (===) in JavaScript.",
        ideal_answer_points: [
          "Double equals (==) performs type coercion before comparison.",
          "Triple equals (===) compares both value and type without coercion.",
          "Double equals can lead to unexpected results due to complex implicit conversion rules.",
          "Triple equals is generally preferred for predictability and strict type safety."
        ],
        difficulty: "easy",
        topic: "javascript"
      },
      {
        text: "How does the event loop work in JavaScript, and what is the difference between microtasks and macrotasks?",
        ideal_answer_points: [
          "JavaScript is single-threaded, using the event loop to execute non-blocking, asynchronous tasks.",
          "The call stack executes synchronous code, while asynchronous callbacks are placed in queues.",
          "Microtask queue handles promises, MutationObserver, and process.nextTick, and is processed completely before the next render or macrotask.",
          "Macrotask queue handles setTimeout, setInterval, and I/O operations, processing one task per loop iteration.",
          "The event loop constantly checks if the call stack is empty; if so, it processes the microtask queue first, then the next macrotask."
        ],
        difficulty: "hard",
        topic: "javascript"
      }
    ],
    "react": [
      {
        text: "What are React Hooks, and what are the two main rules of hooks you must follow?",
        ideal_answer_points: [
          "Hooks are functions that let you 'hook into' React state and lifecycle features from functional components.",
          "Rule 1: Only call hooks at the top level (not inside loops, conditions, or nested functions).",
          "Rule 2: Only call hooks from React function components or custom hooks.",
          "Hooks rely on the order of execution to maintain the correct state association between renders."
        ],
        difficulty: "easy",
        topic: "react"
      },
      {
        text: "Explain the virtual DOM and how React's reconciliation process works.",
        ideal_answer_points: [
          "The virtual DOM is a lightweight, in-memory representation of the real DOM.",
          "When state changes, a new virtual DOM tree is created.",
          "React uses a diffing algorithm to compare the new virtual DOM with the previous one.",
          "Reconciliation is the process of syncing the virtual DOM changes to the real DOM efficiently.",
          "It uses keys in lists and component types to optimize the DOM update operations."
        ],
        difficulty: "medium",
        topic: "react"
      },
      {
        text: "How would you optimize a slow React application with nested components?",
        ideal_answer_points: [
          "Use React.memo to prevent unnecessary re-renders of functional components.",
          "Apply useCallback and useMemo to memoize functions and values, preserving reference equality between renders.",
          "Implement code splitting and lazy loading using React.lazy and Suspense.",
          "Optimize state placement by lifting state down or using context/external state managers selectively to scope updates.",
          "Use windowing or virtualization libraries (like react-window) for rendering large lists."
        ],
        difficulty: "hard",
        topic: "react"
      }
    ],
    "python": [
      {
        text: "How is memory managed in Python, and what is the role of the Global Interpreter Lock (GIL)?",
        ideal_answer_points: [
          "Python memory management is handled by Python's private heap space, managed by the interpreter.",
          "It uses reference counting to track object references and automatically reclaim memory when reference counts reach zero.",
          "A cyclic garbage collector detects and cleans up reference cycles that reference counting misses.",
          "The Global Interpreter Lock (GIL) is a mutex that allows only one thread to execute Python bytecode at a time.",
          "The GIL prevents race conditions in memory management but limits multi-core CPU utilization in CPU-bound multi-threaded applications."
        ],
        difficulty: "hard",
        topic: "python"
      }
    ],
    "system design": [
      {
        text: "How would you design a highly scalable, real-time notification system?",
        ideal_answer_points: [
          "Use a publisher-subscriber model with a message broker like Kafka or RabbitMQ for decoupling.",
          "Implement WebSocket connections for real-time delivery, falling back to long polling if needed.",
          "Store notifications in a scalable database (e.g., Cassandra or MongoDB) with a Redis cache layer for unread counts.",
          "Employ a rate-limiting layer to prevent spamming and ensure fair queue distribution.",
          "Use push notification gateways (like FCM or APNs) for mobile devices with retry mechanisms."
        ],
        difficulty: "hard",
        topic: "system design"
      }
    ]
  },
  hr: {
    "behavioral": [
      {
        text: "Describe a time when you faced a conflict within a team. How did you resolve it, and what was the outcome?",
        ideal_answer_points: [
          "Clearly describe the context and the root cause of the conflict (Situation).",
          "Explain your specific responsibility and your objective in resolving it (Task).",
          "Detail the constructive actions you took, such as open communication, active listening, and proposing a compromise (Action).",
          "Outline the positive results, what the team achieved, and what you learned from the experience (Result).",
          "Demonstrate empathy, professionalism, and collaborative problem-solving skills throughout the response."
        ],
        difficulty: "medium",
        topic: "behavioral"
      },
      {
        text: "Tell me about a time you made a significant mistake at work. How did you handle it, and what did you learn?",
        ideal_answer_points: [
          "Take ownership of the mistake and outline the immediate context (Situation/Task).",
          "Describe your prompt actions to mitigate the damage and communicate with stakeholders honestly (Action).",
          "Explain the long-term solution or process change you put in place to prevent it from happening again (Action).",
          "Share the constructive outcomes, learnings, and how it helped your growth as a professional (Result)."
        ],
        difficulty: "medium",
        topic: "behavioral"
      }
    ],
    "situational": [
      {
        text: "If you were assigned a high-priority task with a deadline you knew you couldn't meet, what would you do?",
        ideal_answer_points: [
          "Proactively communicate with the manager or client as early as possible rather than waiting.",
          "Provide a clear, realistic estimation of when the work can be completed, backed by details.",
          "Propose alternative solutions, such as descoping/reducing features, or requesting temporary help.",
          "Maintain a positive, collaborative, and solution-oriented attitude under pressure."
        ],
        difficulty: "easy",
        topic: "situational"
      }
    ]
  }
};

/**
 * Normalizes text for keyword matching by lowercasing, stripping punctuation, and filtering common stop words.
 */
function tokenize(text) {
  if (!text) return [];
  const stopwords = new Set([
    "the", "and", "a", "an", "of", "to", "in", "is", "that", "it", "for", "on", "with", "as", 
    "this", "by", "at", "are", "be", "from", "or", "have", "you", "your", "i", "we", "they", "he", "she"
  ]);
  
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopwords.has(word));
}

/**
 * Check if the candidate's answer covers an ideal answer point using token-matching heuristics.
 */
function checkPointCovered(idealPoint, candidateAnswerTokens, candidateAnswerRaw) {
  const idealTokens = tokenize(idealPoint);
  if (idealTokens.length === 0) return true;

  // Exact substring check of the lowercase raw text (for key phrases)
  const candidateLower = candidateAnswerRaw.toLowerCase();
  const idealLower = idealPoint.toLowerCase();
  
  // Look for key phrases or high overlap
  let matchCount = 0;
  for (const token of idealTokens) {
    if (candidateAnswerTokens.includes(token) || candidateLower.includes(token)) {
      matchCount++;
    }
  }

  const matchRatio = matchCount / idealTokens.length;

  // Let's also check for sub-phrases of 2-3 words
  let phraseMatch = false;
  const idealWords = idealLower.replace(/[^\w\s]/g, "").split(/\s+/).filter(w => w.length > 2);
  for (let i = 0; i < idealWords.length - 1; i++) {
    const bigram = `${idealWords[i]} ${idealWords[i+1]}`;
    if (candidateLower.includes(bigram)) {
      phraseMatch = true;
      break;
    }
  }

  // Cover point if keyword overlap is high (> 45%) OR a significant phrase matched
  return matchRatio >= 0.45 || phraseMatch;
}

/**
 * Evaluates nonsensical or empty answers.
 */
function handleNonsensical(ideal_answer_points, feedbackText = "The candidate's response was empty, extremely brief, or completely unrelated to the question.") {
  return {
    scores: {
      correctness: 0,
      communication: 0,
      depth: 0,
      composite: 0
    },
    matched_points: [],
    missed_points: [...ideal_answer_points],
    feedback: feedbackText,
    suggested_next_difficulty: "easy"
  };
}

/**
 * Entry point for generation task in fallback mode.
 */
function generateQuestions(input) {
  const { role = "Software Engineer", round_type = "technical", topic = "general", difficulty = "medium", count = 3 } = input;
  
  const typeKey = round_type === "hr" ? "hr" : "technical";
  const topicLower = topic.toLowerCase();
  
  let pool = [];
  
  // Look in the specific round type pool
  if (PRESET_QUESTIONS[typeKey]) {
    // Try to find matching topic
    for (const key of Object.keys(PRESET_QUESTIONS[typeKey])) {
      if (key.includes(topicLower) || topicLower.includes(key)) {
        pool = pool.concat(PRESET_QUESTIONS[typeKey][key]);
      }
    }
    
    // If no topic matches, grab all questions for the round type
    if (pool.length === 0) {
      Object.values(PRESET_QUESTIONS[typeKey]).forEach(qs => {
        pool = pool.concat(qs);
      });
    }
  }
  
  // Filter by difficulty if possible, otherwise keep all
  let filtered = pool.filter(q => q.difficulty === difficulty);
  if (filtered.length === 0) {
    filtered = pool; // Fallback to all if difficulty doesn't exist
  }
  
  // Slice to the requested count
  let questions = filtered.slice(0, count);
  
  // If we still need more questions, generate some using templates
  while (questions.length < count) {
    const index = questions.length + 1;
    const generatedTopic = topic.charAt(0).toUpperCase() + topic.slice(1);
    const text = typeKey === "technical" 
      ? `Explain the core principles of ${generatedTopic} in a ${role} workflow, focusing on architectural design, edge cases, and common performance bottlenecks.`
      : `Describe a scenario in your career as a ${role} where you had to manage stakeholders or apply ${generatedTopic} principles. What challenges did you face and how did you overcome them?`;
      
    const ideal_answer_points = typeKey === "technical"
      ? [
          `Clearly explain the concept of ${generatedTopic} and its primary use case in development.`,
          `Highlight key architectural structures or components within ${generatedTopic}.`,
          `Discuss performance optimization, scalability, and handling of edge cases.`,
          `Explain potential trade-offs and alternative approaches to solving similar problems.`
        ]
      : [
          `Describe the context clearly, indicating the specific stakeholders or ${generatedTopic} constraints (Situation).`,
          `Explain your explicit responsibility and what you set out to achieve (Task).`,
          `Detail the actions you took to communicate, resolve differences, or apply methods (Action).`,
          `Describe the final outcomes, improvements made, and core learnings (Result).`
        ];
        
    questions.push({
      text,
      ideal_answer_points,
      difficulty,
      topic
    });
  }
  
  return { questions };
}

/**
 * Entry point for evaluation task in fallback mode.
 */
function evaluateAnswer(input) {
  const { question, ideal_answer_points, candidate_answer, round_type, code_test_results } = input;
  
  // 1. Check for empty/nonsensical answers
  if (!candidate_answer || candidate_answer.trim().length < 10) {
    return handleNonsensical(ideal_answer_points, "The candidate's response was empty or too brief to evaluate. Please provide a more detailed, structured answer.");
  }
  
  // Simple check for gibberish (e.g. standard random character patterns, repeating the same word, etc.)
  const normalizedAnswer = candidate_answer.trim();
  const wordCount = normalizedAnswer.split(/\s+/).length;
  const uniqueWords = new Set(normalizedAnswer.toLowerCase().split(/\s+/)).size;
  const vocabDiversity = uniqueWords / wordCount;
  
  if (wordCount > 5 && vocabDiversity < 0.25) {
    return handleNonsensical(ideal_answer_points, "The response appears to contain repetitive words or automated text. Please answer the question in a clear, conversational manner.");
  }
  
  // Check for absolute gibberish like long string of letters with no spaces
  if (normalizedAnswer.replace(/\s+/g, "").length > 20 && wordCount === 1) {
    return handleNonsensical(ideal_answer_points, "The response could not be parsed as valid speech. Please check for spelling, formatting, and completeness.");
  }

  // 2. Perform point matching
  const candidateTokens = tokenize(candidate_answer);
  const matched_points = [];
  const missed_points = [];
  
  for (const point of ideal_answer_points) {
    if (checkPointCovered(point, candidateTokens, candidate_answer)) {
      matched_points.push(point);
    } else {
      missed_points.push(point);
    }
  }
  
  // 3. Compute scores
  const coverageRatio = ideal_answer_points.length > 0 ? matched_points.length / ideal_answer_points.length : 1.0;
  
  let correctness = Math.round(coverageRatio * 100);
  let communication = 50; // base score
  let depth = 50; // base score
  
  // Refine Communication
  // A good communication score checks for sentence structure and length
  const sentences = candidate_answer.split(/[.!?]+/).filter(s => s.trim().length > 5);
  if (sentences.length >= 3) communication += 15;
  if (sentences.length >= 5) communication += 10;
  
  // Check for structure transitional words
  const transitionWords = ["firstly", "secondly", "however", "therefore", "for instance", "for example", "specifically", "finally", "consequently", "furthermore"];
  const answerLower = candidate_answer.toLowerCase();
  let transitionsFound = 0;
  transitionWords.forEach(word => {
    if (answerLower.includes(word)) transitionsFound++;
  });
  communication += Math.min(transitionsFound * 8, 25);
  
  // For HR rounds, structure is heavily weighted (STAR method indicators)
  const isHR = round_type === "hr";
  if (isHR) {
    const starKeywords = ["situation", "task", "action", "result", "because of", "resolved", "outcome", "team", "learned"];
    let starMatches = 0;
    starKeywords.forEach(kw => {
      if (answerLower.includes(kw)) starMatches++;
    });
    // Boost communication for using STAR format keywords
    communication += Math.min(starMatches * 8, 20);
  }
  
  communication = Math.min(communication, 100);
  
  // Refine Depth
  // Depth depends on word count and detailed explanation (keyword density and coverage)
  const lengthScore = Math.min(Math.floor(wordCount / 4), 30); // max 30 pts for 120+ words
  depth = 40 + lengthScore + Math.round(coverageRatio * 30);
  
  // Technical depth checks: looking for numbers, codes, specific configurations, or code-like symbols
  if (!isHR) {
    const technicalTerms = ["performance", "complexity", "optimization", "scalability", "memory", "database", "api", "function", "class", "design pattern"];
    let techTermCount = 0;
    technicalTerms.forEach(term => {
      if (answerLower.includes(term)) techTermCount++;
    });
    depth += Math.min(techTermCount * 5, 15);
  }
  depth = Math.min(depth, 100);
  
  // For Technical round with code_test_results
  if (!isHR && code_test_results) {
    const { passed, total } = code_test_results;
    if (total > 0) {
      const passRate = passed / total;
      // Correctness heavily relies on tests passed (70% tests, 30% coverage of conceptual points)
      correctness = Math.round((passRate * 70) + (coverageRatio * 30));
    }
  }
  
  // Ensure correctness is within limits
  correctness = Math.min(Math.max(correctness, 0), 100);
  
  // Calculate Composite Score based on round type
  let composite = 0;
  if (isHR) {
    // HR weights: Communication 45%, Depth 35%, Correctness 20%
    composite = Math.round((communication * 0.45) + (depth * 0.35) + (correctness * 0.20));
  } else {
    // Technical weights:
    if (code_test_results) {
      // With code tests: Correctness 50%, Depth 30%, Communication 20%
      composite = Math.round((correctness * 0.50) + (depth * 0.30) + (communication * 0.20));
    } else {
      // Without code tests: Correctness 40%, Depth 40%, Communication 20%
      composite = Math.round((correctness * 0.40) + (depth * 0.40) + (communication * 0.20));
    }
  }
  
  // 4. Generate constructive feedback (2-3 sentences)
  let feedback = "";
  if (composite >= 85) {
    feedback = `Excellent answer. You covered ${matched_points.length} out of ${ideal_answer_points.length} key requirements with clear, structured explanations. Your answer displays high depth of knowledge and strong communication skills.`;
  } else if (missed_points.length === 0) {
    feedback = `A solid explanation covering all ${matched_points.length} key requirements. To achieve a higher score, try to provide more detailed examples, explain the underlying architecture, and refine the logical transitions in your delivery.`;
  } else if (composite >= 60) {
    feedback = `A solid explanation, but there is room for improvement. You successfully addressed ${matched_points.length} main points, but missed detailing ${missed_points.slice(0, 2).map(p => `'${p.split(' ')[0]}...'`).join(', ')}. Try to expand further on these aspects in future responses.`;
  } else {
    feedback = `The response was incomplete or lacked structured depth, addressing only ${matched_points.length} requirements. To improve, structure your answer around the key definitions and make sure to detail the architectural trade-offs or use cases.`;
  }
  
  // 5. Suggest next difficulty
  let suggested_next_difficulty = "medium";
  if (composite >= 80) {
    suggested_next_difficulty = "hard";
  } else if (composite < 50) {
    suggested_next_difficulty = "easy";
  }
  
  return {
    scores: {
      correctness,
      communication,
      depth,
      composite
    },
    matched_points,
    missed_points,
    feedback,
    suggested_next_difficulty
  };
}

export {
  generateQuestions,
  evaluateAnswer
};
