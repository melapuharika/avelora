import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FileSearch, MessageSquare, Target, Upload } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  analyzeResumeText,
  compareResumeWithJobDescription,
  evaluatePracticeAnswer,
  getInterviewQuestions,
  profileToPlainText,
  type JobMatchResult,
  type ResumeAnalysisReport,
} from '@/lib/careerAnalysis';
import { createEmptyProfile } from '@/data/templates';
import type { UserProfileData } from '@shared/types';

async function extractTextFromPdfFile(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pages.push(strings.join(' '));
  }
  return pages.join('\n');
}

export const CareerToolsPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'analyzer' | 'job-match' | 'interview') || 'analyzer';
  const [tab, setTab] = useState<'analyzer' | 'job-match' | 'interview'>(initialTab);

  const [profile, setProfile] = useState<UserProfileData>(() => createEmptyProfile());
  const [analysisReport, setAnalysisReport] = useState<ResumeAnalysisReport | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [jobDesc, setJobDesc] = useState('');
  const [matchResult, setMatchResult] = useState<JobMatchResult | null>(null);

  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('');
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [practiceFeedback, setPracticeFeedback] = useState<{
    wordCount: number;
    feedback: string[];
  } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.profile.get();
        setProfile(res.profile);
        setAnalysisReport(analyzeResumeText(profileToPlainText(res.profile), res.profile));
      } catch {
        // ignore
      }
    })();
  }, []);

  const switchTab = (next: 'analyzer' | 'job-match' | 'interview') => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handlePdfUpload = async (file: File) => {
    setUploadError(null);
    if (file.type !== 'application/pdf') {
      setUploadError('Please upload a PDF file.');
      return;
    }
    try {
      const text = await extractTextFromPdfFile(file);
      if (!text.trim()) {
        setUploadError('No selectable text found in this PDF (it may be a scanned image).');
        return;
      }
      setUploadedFileName(file.name);
      setAnalysisReport(analyzeResumeText(text));
    } catch {
      setUploadError('Could not read PDF file. Ensure it is a valid, unencrypted PDF.');
    }
  };

  const questions = getInterviewQuestions(profile.industry, profile.careerStage);
  const activeQuestion =
    questions.find((q) => q.id === selectedQuestionId) ?? questions[0];

  return (
    <div className="min-h-screen bg-ivory-50 dark:bg-navy-950">
      <Navbar user={user} onLogout={logout} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="font-display text-2xl font-bold">Career Readiness Tools</h1>
        <p className="mt-1 text-sm text-charcoal-600 dark:text-beige-200/80">
          Deterministic resume checks, honest job-description comparison, and structured interview
          practice.
        </p>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['analyzer', 'Resume Analyzer', FileSearch],
              ['job-match', 'Job Match Assistant', Target],
              ['interview', 'Interview Coach', MessageSquare],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                tab === id
                  ? 'bg-navy-900 text-ivory-50 dark:bg-ivory-50 dark:text-navy-900'
                  : 'border border-beige-200 bg-white text-charcoal-600 hover:bg-ivory-100 dark:border-navy-700 dark:bg-navy-900 dark:text-beige-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: Resume Analyzer */}
        {tab === 'analyzer' && (
          <section className="mt-6 space-y-5">
            <div className="avelora-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <h2 className="font-display text-base font-semibold">
                  {uploadedFileName
                    ? `Analyzing Uploaded PDF: ${uploadedFileName}`
                    : 'Analyzing Your Avelora Profile Resume'}
                </h2>
                <p className="mt-0.5 text-xs text-charcoal-600 dark:text-beige-300">
                  Deterministic heuristic checks (not an AI score or ATS guarantee).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {uploadedFileName && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedFileName(null);
                      setAnalysisReport(analyzeResumeText(profileToPlainText(profile), profile));
                    }}
                    className="avelora-btn-secondary px-3 py-2 text-xs"
                  >
                    Analyze Avelora Profile Instead
                  </button>
                )}
                <label className="avelora-btn-primary cursor-pointer px-4 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  Upload PDF Resume
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handlePdfUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>

            {uploadError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {uploadError}
              </div>
            )}

            {analysisReport && (
              <div className="grid gap-3 sm:grid-cols-2">
                {analysisReport.checks.map((c) => (
                  <div key={c.category} className="avelora-card p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold">{c.category}</span>
                      {c.status === 'pass' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-amber-600" />
                      )}
                    </div>
                    <p className="mt-2 text-xs font-medium">{c.finding}</p>
                    <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-300">
                      {c.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: Job Match */}
        {tab === 'job-match' && (
          <section className="mt-6 space-y-5">
            <div className="avelora-card p-6">
              <label htmlFor="jd-input" className="block font-display text-sm font-semibold">
                Paste Target Job Description
              </label>
              <textarea
                id="jd-input"
                rows={5}
                value={jobDesc}
                onChange={(e) => setJobDesc(e.target.value)}
                placeholder="Paste the job responsibilities and required skills here..."
                className="avelora-input mt-2"
              />
              <button
                type="button"
                disabled={!jobDesc.trim()}
                onClick={() => setMatchResult(compareResumeWithJobDescription(profile, jobDesc))}
                className="avelora-btn-primary mt-3 text-xs"
              >
                Compare With My Profile
              </button>
            </div>

            {matchResult && (
              <div className="space-y-4">
                <div className="rounded-xl border border-lavender-200 bg-lavender-100/50 p-4 text-xs text-navy-900 dark:border-lavender-600/30 dark:bg-lavender-600/15 dark:text-ivory-50">
                  {matchResult.guidanceNote}
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="avelora-card p-5">
                    <h3 className="font-display text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      Matched Skills ({matchResult.matchedSkills.length})
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {matchResult.matchedSkills.length > 0 ? (
                        matchResult.matchedSkills.map((s) => (
                          <span
                            key={s}
                            className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          >
                            {s}
                          </span>
                        ))
                      ) : (
                        <p className="text-xs text-charcoal-500">No direct keyword matches found.</p>
                      )}
                    </div>
                  </div>

                  <div className="avelora-card p-5">
                    <h3 className="font-display text-sm font-semibold text-amber-700 dark:text-amber-400">
                      Unmentioned JD Keywords ({matchResult.unmentionedJdKeywords.length})
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {matchResult.unmentionedJdKeywords.length > 0 ? (
                        matchResult.unmentionedJdKeywords.map((s) => (
                          <span
                            key={s}
                            className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
                          >
                            {s}
                          </span>
                        ))
                      ) : (
                        <p className="text-xs text-charcoal-500">All detected JD keywords appear in your profile.</p>
                      )}
                    </div>
                  </div>

                  <div className="avelora-card p-5">
                    <h3 className="font-display text-sm font-semibold">
                      Relevant Projects ({matchResult.relevantProjects.length})
                    </h3>
                    <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-charcoal-600 dark:text-beige-200">
                      {matchResult.relevantProjects.length > 0 ? (
                        matchResult.relevantProjects.map((title) => <li key={title}>{title}</li>)
                      ) : (
                        <li className="list-none pl-0 text-charcoal-500">
                          No projects matched JD keywords yet.
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: Interview Coach */}
        {tab === 'interview' && (
          <section className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="avelora-card space-y-2 p-4 lg:col-span-5">
              <h2 className="font-display text-sm font-semibold">Practice Questions</h2>
              {questions.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuestionId(q.id);
                    setPracticeFeedback(null);
                  }}
                  className={`w-full rounded-xl border p-3 text-left text-xs transition-colors ${
                    activeQuestion.id === q.id
                      ? 'border-lavender-500 bg-lavender-100/50 dark:bg-lavender-600/20'
                      : 'border-beige-200 hover:bg-ivory-100 dark:border-navy-700 dark:hover:bg-navy-800'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-lavender-600 dark:text-lavender-400">
                    {q.type}
                  </span>
                  <p className="mt-1 font-medium">{q.question}</p>
                </button>
              ))}
            </div>

            <div className="avelora-card p-6 lg:col-span-7">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-lavender-600 dark:text-lavender-400">
                {activeQuestion.type}
              </span>
              <h2 className="mt-1 font-display text-lg font-semibold">{activeQuestion.question}</h2>
              <p className="mt-2 rounded-xl bg-ivory-100 p-3 text-xs text-charcoal-700 dark:bg-navy-800 dark:text-beige-200">
                <strong>Suggested Structure:</strong> {activeQuestion.structureHint}
              </p>

              <label htmlFor="practice-answer" className="mt-4 block text-xs font-medium">
                Your Practice Answer
              </label>
              <textarea
                id="practice-answer"
                rows={5}
                value={practiceAnswer}
                onChange={(e) => setPracticeAnswer(e.target.value)}
                placeholder="Draft your spoken response here..."
                className="avelora-input mt-1.5"
              />
              <button
                type="button"
                disabled={!practiceAnswer.trim()}
                onClick={() => setPracticeFeedback(evaluatePracticeAnswer(practiceAnswer))}
                className="avelora-btn-primary mt-3 text-xs"
              >
                Check Clarity & Structure
              </button>

              {practiceFeedback && (
                <div className="mt-4 rounded-xl border border-beige-200 p-4 text-xs dark:border-navy-700">
                  <p className="font-semibold">
                    Practice Feedback ({practiceFeedback.wordCount} words)
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-charcoal-600 dark:text-beige-200">
                    {practiceFeedback.feedback.map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] text-charcoal-500">
                    Note: Structured feedback helps clarity and pacing; it does not guarantee
                    interview outcomes.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
