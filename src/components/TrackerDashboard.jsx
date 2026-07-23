import React, { useMemo, useState, useEffect } from 'react';
import {
  BriefcaseBusiness,
  CalendarClock,
  ClipboardList,
  FileText,
  Mail,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Trophy,
  UserRound,
  Search,
  Link2,
  ClipboardCopy,
} from 'lucide-react';
import { generateQuestions } from '../../fallbackEngine.js';

const starterApplications = [
  {
    company: 'Northstar Labs',
    role: 'Frontend Engineer',
    status: 'Interview',
    appliedDate: '2026-07-10',
    deadline: '2026-07-24',
    recruiter: 'Ava Chen',
    notes: 'Technical round scheduled for Friday.',
    linkedinUrl: 'https://www.linkedin.com/jobs/search/?keywords=Northstar+Labs+Frontend+Engineer',
  },
  {
    company: 'Helio AI',
    role: 'Product Analyst',
    status: 'Applied',
    appliedDate: '2026-07-08',
    deadline: '2026-07-26',
    recruiter: 'Noah Patel',
    notes: 'Awaiting recruiter response.',
    linkedinUrl: 'https://www.linkedin.com/jobs/search/?keywords=Helio+AI+Product+Analyst',
  },
  {
    company: 'BrightPath',
    role: 'Software Engineer Intern',
    status: 'Offer',
    appliedDate: '2026-06-22',
    deadline: '2026-07-20',
    recruiter: 'Mina Singh',
    notes: 'Offer packet shared and under review.',
    linkedinUrl: 'https://www.linkedin.com/jobs/search/?keywords=BrightPath+Software+Engineer+Intern',
  },
  {
    company: 'Orbit Works',
    role: 'Data Engineer',
    status: 'Rejected',
    appliedDate: '2026-06-15',
    deadline: '2026-07-17',
    recruiter: 'Liam Ortiz',
    notes: 'Feedback requested a stronger SQL portfolio.',
    linkedinUrl: 'https://www.linkedin.com/jobs/search/?keywords=Orbit+Works+Data+Engineer',
  },
];

const starterNotes = [
  {
    title: 'Interview reflection',
    content: 'Used the STAR method and emphasized measurable impact in the last project.',
  },
  {
    title: 'Resume improvement',
    content: 'Added one more metric-driven bullet around system reliability and API latency.',
  },
];

const interviewEvents = [
  { title: 'Northstar Labs - Technical Round', time: 'Fri • 4:00 PM', type: 'Reminder' },
  { title: 'Helio AI - Recruiter Screen', time: 'Mon • 11:30 AM', type: 'Scheduled' },
];

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export default function TrackerDashboard() {
  const [applications, setApplications] = useState(starterApplications);
  const [resumeText, setResumeText] = useState(
    'Built React dashboards with reusable components, optimized API requests, and improved onboarding conversion by 18%. Worked with Node.js services and PostgreSQL analytics pipelines.'
  );
  const [jobDescription, setJobDescription] = useState(
    'Seeking a frontend engineer with React, TypeScript, API integration, and strong collaboration experience. Bonus points for SQL and performance tuning.' 
  );
  const [analysis, setAnalysis] = useState(null);
  const [emailType, setEmailType] = useState('follow-up');
  const [selectedCompany, setSelectedCompany] = useState('Northstar Labs');
  const [selectedRole, setSelectedRole] = useState('Frontend Engineer');
  const [contactName, setContactName] = useState('Hiring Team');
  const [assistantDraft, setAssistantDraft] = useState('');
  const [prepQuestions, setPrepQuestions] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newStatus, setNewStatus] = useState('Applied');
  const [newLinkedIn, setNewLinkedIn] = useState('');
  const [applicationError, setApplicationError] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);

  useEffect(() => {
    const result = generateQuestions({
      mode: 'generate',
      role: 'Software Engineer',
      round_type: 'technical',
      topic: 'React',
      difficulty: 'medium',
      count: 3,
    });
    setPrepQuestions(result.questions || []);
  }, []);

  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const normalized = `${application.company} ${application.role}`.toLowerCase();
      return normalized.includes(searchQuery.toLowerCase());
    });
  }, [applications, searchQuery]);

  const handleAddApplication = (e) => {
    e.preventDefault();
    if (!newCompany.trim() || !newRole.trim()) {
      setApplicationError('Company and role are required to add a real application.');
      return;
    }

    const link = newLinkedIn.trim()
      || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(`${newCompany} ${newRole}`)}`;

    const nextApplication = {
      company: newCompany.trim(),
      role: newRole.trim(),
      status: newStatus,
      appliedDate: new Date().toISOString().slice(0, 10),
      deadline: '',
      recruiter: contactName,
      notes: 'Added from the live application tracker.',
      linkedinUrl: link,
    };

    setApplications((prev) => [nextApplication, ...prev]);
    setNewCompany('');
    setNewRole('');
    setNewLinkedIn('');
    setNewStatus('Applied');
    setApplicationError('');
  };

  const openLinkedIn = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyDraft = () => {
    if (!assistantDraft) return;
    navigator.clipboard.writeText(assistantDraft);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 1800);
  };

  const stats = useMemo(() => {
    const total = applications.length;
    const interviews = applications.filter((item) => item.status === 'Interview').length;
    const offers = applications.filter((item) => item.status === 'Offer').length;
    const rejections = applications.filter((item) => item.status === 'Rejected').length;
    const liveApplications = applications.filter((item) => item.status === 'Applied' || item.status === 'Interview').length;
    const conversionRate = total ? Math.round((interviews / total) * 100) : 0;
    const offerRate = total ? Math.round((offers / total) * 100) : 0;

    return {
      total,
      interviews,
      offers,
      rejections,
      inProgress: liveApplications,
      conversionRate,
      offerRate,
      liveApplications,
    };
  }, [applications]);

  const handleAnalyzeResume = (e) => {
    e.preventDefault();
    const resumeTokens = new Set(tokenize(resumeText));
    const jobTokens = tokenize(jobDescription);
    const matched = jobTokens.filter((token) => resumeTokens.has(token));
    const missing = jobTokens.filter((token) => !resumeTokens.has(token)).slice(0, 6);
    const overlapRatio = jobTokens.length ? matched.length / jobTokens.length : 0;
    const score = Math.round(overlapRatio * 100);

    setAnalysis({
      score: Math.min(100, score + 10),
      matchedSkills: matched.slice(0, 6),
      missingSkills: missing,
      summary: 'Your resume aligns well with the role. Strengthen the missing keywords with measurable outcomes and tool-specific examples.',
    });
  };

  const handleGenerateEmail = (e) => {
    e.preventDefault();
    const templates = {
      'follow-up': `Hi ${selectedCompany} team,\n\nI wanted to follow up on my application for the ${selectedRole} role. I remain very interested in the opportunity and would be grateful for any update on the hiring timeline.\n\nBest,\n[Your Name]`,
      'thank-you': `Hi ${selectedCompany} team,\n\nThank you for taking the time to speak with me about the ${selectedRole} position. I appreciated the chance to discuss my background and the team’s goals.\n\nBest regards,\n[Your Name]`,
      'cover-letter': `Dear Hiring Team at ${selectedCompany},\n\nI am excited to apply for the ${selectedRole} position. My experience building user-focused products and collaborating across teams makes me a strong fit for your mission.\n\nSincerely,\n[Your Name]`,
    };

    setAssistantDraft(templates[emailType] || templates['follow-up']);
  };

  return (
    <div className="dashboard-shell animate-fadeIn">
      <section className="glass-card dashboard-hero">
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <p className="section-label">Career readiness</p>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>AI Interview Tracker</h2>
            <p className="section-subtitle">
              Organize applications, review resumes, prepare for interviews, and draft follow-ups from one workspace.
            </p>
          </div>
          <div className="badge badge-primary">Live planner</div>
        </div>

        <div className="stats-grid">
          <div className="metric-card">
            <div className="metric-icon"><BriefcaseBusiness size={18} /></div>
            <div>
              <p className="metric-label">Applications</p>
              <p className="metric-value">{stats.total}</p>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><CalendarClock size={18} /></div>
            <div>
              <p className="metric-label">Interviews</p>
              <p className="metric-value">{stats.interviews}</p>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><Trophy size={18} /></div>
            <div>
              <p className="metric-label">Offers</p>
              <p className="metric-value">{stats.offers}</p>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><TrendingUp size={18} /></div>
            <div>
              <p className="metric-label">Conversion</p>
              <p className="metric-value">{stats.conversionRate}%</p>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><ClipboardList size={18} /></div>
            <div>
              <p className="metric-label">In progress</p>
              <p className="metric-value">{stats.inProgress}</p>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-icon"><MessageSquare size={18} /></div>
            <div>
              <p className="metric-label">Rejections</p>
              <p className="metric-value">{stats.rejections}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="glass-card">
          <div className="section-header">
            <div>
              <p className="section-label">Application tracker</p>
              <h3>Real applications by name</h3>
            </div>
            <div className="badge badge-success">Live applications only</div>
          </div>

          <div className="stack-form" style={{ marginBottom: '1rem' }}>
            <div className="input-row">
              <label className="form-label">Search company or role</label>
              <div className="input-with-icon">
                <Search size={16} />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type a company or job title"
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <div className="stack-form" style={{ marginBottom: '1rem', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1rem' }}>
            <h4 style={{ marginBottom: '0.85rem' }}>Add a tracked application</h4>
            <div className="input-row">
              <label className="form-label">Company</label>
              <input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} className="input-field" />
            </div>
            <div className="input-row">
              <label className="form-label">Role</label>
              <input value={newRole} onChange={(e) => setNewRole(e.target.value)} className="input-field" />
            </div>
            <div style={{ display: 'grid', gap: '0.75rem', gridTemplateColumns: '1fr 1fr' }}>
              <div className="input-row">
                <label className="form-label">Status</label>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input-field">
                  <option value="Applied">Applied</option>
                  <option value="Interview">Interview</option>
                  <option value="Offer">Offer</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div className="input-row">
                <label className="form-label">LinkedIn URL (optional)</label>
                <input value={newLinkedIn} onChange={(e) => setNewLinkedIn(e.target.value)} className="input-field" placeholder="Paste a LinkedIn job URL" />
              </div>
            </div>
            {applicationError && <div className="alert-box alert-warning">{applicationError}</div>}
            <button type="button" className="btn btn-primary" onClick={handleAddApplication}>Add Application</button>
          </div>

          <div className="stack-list">
            {filteredApplications.map((application) => (
              <div key={`${application.company}-${application.role}`} className="list-card">
                <div className="flex-between" style={{ marginBottom: '0.4rem' }}>
                  <strong>{application.company}</strong>
                  <span className={`status-pill status-${application.status.toLowerCase()}`}>{application.status}</span>
                </div>
                <p className="muted-text">{application.role}</p>
                <div className="meta-row">
                  <span>Applied {application.appliedDate}</span>
                  <span>{application.deadline ? `Deadline ${application.deadline}` : 'No deadline set'}</span>
                </div>
                <p className="muted-text">Recruiter: {application.recruiter || 'Not available'}</p>
                <p className="muted-text">{application.notes}</p>
                <button type="button" className="btn btn-secondary" onClick={() => openLinkedIn(application.linkedinUrl)} style={{ marginTop: '0.75rem' }}>
                  <Link2 size={14} /> Apply on LinkedIn
                </button>
              </div>
            ))}
            {filteredApplications.length === 0 && (
              <div className="analysis-card">
                <p className="muted-text">No applications match that search. Add your first live application by company and role.</p>
              </div>
            )}
          </div>
        </section>

        <section className="glass-card">
          <div className="section-header">
            <div>
              <p className="section-label">Resume analyzer</p>
              <h3>ATS alignment check</h3>
            </div>
            <span className="badge badge-warning">AI-assisted</span>
          </div>

          <form onSubmit={handleAnalyzeResume} className="stack-form">
            <label className="form-label">Paste your resume summary</label>
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="input-field"
              rows={5}
            />
            <label className="form-label">Paste the job description</label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="input-field"
              rows={5}
            />
            <button type="submit" className="btn btn-primary">Analyze match</button>
          </form>

          {analysis ? (
            <div className="analysis-card">
              <div className="score-pill">{analysis.score}% match</div>
              <p className="muted-text">{analysis.summary}</p>
              <div className="chip-row">
                <span className="chip">Matched: {analysis.matchedSkills.join(', ')}</span>
              </div>
              <div className="chip-row">
                <span className="chip warning">Missing focus: {analysis.missingSkills.join(', ')}</span>
              </div>
            </div>
          ) : (
            <div className="analysis-card">
              <p className="muted-text">Add your resume and target role details to receive a quick ATS-style match score and suggested improvements.</p>
            </div>
          )}
        </section>

        <section className="glass-card">
          <div className="section-header">
            <div>
              <p className="section-label">Interview prep</p>
              <h3>Role-based practice questions</h3>
            </div>
            <span className="badge badge-primary">From your engine</span>
          </div>
          <div className="stack-list">
            {prepQuestions.map((question, index) => (
              <div key={`${question.text}-${index}`} className="list-card">
                <div className="flex-align-center" style={{ gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <Sparkles size={15} color="var(--primary)" />
                  <strong>Q{index + 1}</strong>
                </div>
                <p className="muted-text">{question.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card">
          <div className="section-header">
            <div>
              <p className="section-label">Career assistant</p>
              <h3>Recruiter outreach & LinkedIn follow-up</h3>
            </div>
            <span className="badge badge-success">Works with LinkedIn</span>
          </div>

          <form onSubmit={handleGenerateEmail} className="stack-form">
            <div className="input-row">
              <label className="form-label">Contact name</label>
              <input className="input-field" value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </div>
            <div className="input-row">
              <label className="form-label">Company</label>
              <input className="input-field" value={selectedCompany} onChange={(e) => setSelectedCompany(e.target.value)} />
            </div>
            <div className="input-row">
              <label className="form-label">Role</label>
              <input className="input-field" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} />
            </div>
            <div className="input-row">
              <label className="form-label">Message type</label>
              <select className="input-field" value={emailType} onChange={(e) => setEmailType(e.target.value)}>
                <option value="follow-up">Follow-up message</option>
                <option value="thank-you">Thank-you message</option>
                <option value="cover-letter">Cover letter draft</option>
              </select>
            </div>
            <button type="submit" className="btn btn-secondary">Build outreach</button>
          </form>

          {assistantDraft ? (
            <div className="analysis-card">
              <div className="flex-align-center" style={{ gap: '0.5rem', marginBottom: '0.75rem' }}>
                <Mail size={16} color="var(--primary)" />
                <strong>Draft preview</strong>
              </div>
              <pre className="assistant-output">{assistantDraft}</pre>
              <div className="flex-between" style={{ marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <button type="button" className="btn btn-secondary" onClick={handleCopyDraft}>
                  <ClipboardCopy size={14} /> {copiedDraft ? 'Copied' : 'Copy message'}
                </button>
                <button type="button" className="btn btn-primary" onClick={() => openLinkedIn(`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(`${selectedCompany} ${selectedRole}`)}`)}>
                  <Link2 size={14} /> Open LinkedIn job search
                </button>
              </div>
            </div>
          ) : (
            <div className="analysis-card">
              <p className="muted-text">Build a real outreach message for LinkedIn or email using the company and role details you enter.</p>
            </div>
          )}
        </section>

        <section className="glass-card">
          <div className="section-header">
            <div>
              <p className="section-label">Interview management</p>
              <h3>Upcoming conversations</h3>
            </div>
            <span className="badge badge-primary">2 reminders</span>
          </div>
          <div className="stack-list">
            {interviewEvents.map((event) => (
              <div key={event.title} className="list-card">
                <div className="flex-align-center" style={{ gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <CalendarClock size={15} color="var(--success)" />
                  <strong>{event.title}</strong>
                </div>
                <p className="muted-text">{event.time}</p>
                <div className="badge badge-warning" style={{ marginTop: '0.5rem' }}>{event.type}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card">
          <div className="section-header">
            <div>
              <p className="section-label">Interview notes</p>
              <h3>Reflection log</h3>
            </div>
          </div>
          <div className="stack-list">
            {starterNotes.map((note) => (
              <div key={note.title} className="list-card">
                <div className="flex-align-center" style={{ gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <UserRound size={15} color="var(--primary)" />
                  <strong>{note.title}</strong>
                </div>
                <p className="muted-text">{note.content}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

