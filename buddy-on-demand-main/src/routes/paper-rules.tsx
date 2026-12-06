import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { useEffect } from 'react';

export const Route = createFileRoute('/paper-rules')({
  component: PaperRulesPage,
});

const rules = [
  'The paper should contain 10-15 pages only.',
  'Participants should take 5-8 minutes for the explanation of their PPT.',
  'The paper should be submitted on or before 03/01/2027.',
  'If two members are participating, both should be able to explain their topics.',
  'Marks will be awarded for the paper, explanation, and so on.',
];

const topics = [
  {
    number: '1',
    title: 'AGI',
    description: 'Self-Improving, Autonomous Learning and Recursive Intelligence',
    theme: 'gold',
  },
  {
    number: '2',
    title: 'RAG',
    description: 'Retrieval-Augmented Generation: Making LLMs Accurate with Your Own Data',
    theme: 'cyan',
  },
  {
    number: '3',
    title: 'Quantum and Cyber Security',
    theme: 'pink',
  },
  {
    number: '4',
    title: 'Digital Wellbeing',
    description: 'Social Media and Mental Health: Impact on Youth Behaviour and Productivity',
    theme: 'green',
  },
  {
    number: '5',
    title: 'Impact of AI on Human Employment',
    theme: 'orange',
  },
] as const;

const topicStyles = {
  gold: {
    border: 'border-amber-300',
    accent: 'bg-amber-300',
    badge: 'border-amber-300 bg-amber-300/20 text-amber-300',
    title: 'text-amber-300',
  },
  cyan: {
    border: 'border-cyan-400',
    accent: 'bg-cyan-400',
    badge: 'border-cyan-400 bg-cyan-400/20 text-cyan-300',
    title: 'text-cyan-300',
  },
  pink: {
    border: 'border-pink-400',
    accent: 'bg-pink-400',
    badge: 'border-pink-400 bg-pink-400/20 text-pink-300',
    title: 'text-pink-300',
  },
  green: {
    border: 'border-emerald-400',
    accent: 'bg-emerald-400',
    badge: 'border-emerald-400 bg-emerald-400/20 text-emerald-300',
    title: 'text-emerald-300',
  },
  orange: {
    border: 'border-orange-400',
    accent: 'bg-orange-400',
    badge: 'border-orange-400 bg-orange-400/20 text-orange-300',
    title: 'text-orange-300',
  },
};

function PaperRulesPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <article className="relative overflow-hidden rounded-[2rem] border border-violet-500/80 bg-[#090510] p-5 shadow-[0_0_40px_rgba(147,51,234,0.18)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_12%,rgba(126,34,206,0.25),transparent_35%),radial-gradient(ellipse_at_85%_82%,rgba(217,70,239,0.16),transparent_38%)]"
        />
        <div className="relative z-10">
          <Link
            to="/events"
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/10 px-4 py-2 text-sm font-semibold text-violet-200 transition hover:border-violet-300 hover:bg-violet-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to events
          </Link>

          <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-violet-500/70 pb-5">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/50 bg-violet-500/15 text-violet-300">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">
                  Paper presentation
                </p>
                <h1 className="mt-1 text-3xl font-black uppercase tracking-wide text-amber-300 sm:text-4xl">
                  SLIDECRAFT
                </h1>
              </div>
            </div>
            <span className="rounded-full border border-amber-300/50 bg-amber-300/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-200">
              Technical
            </span>
          </header>

          <section aria-labelledby="paper-rules-heading">
            <h2
              id="paper-rules-heading"
              className="flex items-center gap-3 text-sm font-extrabold uppercase tracking-[0.24em] text-amber-300 sm:text-base"
            >
              Rules &amp; Regulations
              <span className="h-px flex-1 bg-violet-500/70" />
            </h2>
            <ul className="mt-4 space-y-3">
              {rules.map((rule) => (
                <li
                  key={rule}
                  className="flex gap-3 text-sm leading-6 text-foreground sm:text-[15px]"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 h-2 w-2 shrink-0 rotate-45 bg-amber-300"
                  />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-8" aria-labelledby="paper-topics-heading">
            <h2
              id="paper-topics-heading"
              className="flex items-center gap-3 text-sm font-extrabold uppercase tracking-[0.24em] text-amber-300 sm:text-base"
            >
              Topics You Can Choose
              <span className="h-px flex-1 bg-violet-500/70" />
            </h2>
            <ol className="mt-4 space-y-3">
              {topics.map((topic) => {
                const style = topicStyles[topic.theme];
                return (
                  <li
                    key={topic.number}
                    className={`relative flex gap-3 overflow-hidden rounded-2xl border ${style.border} bg-white/[0.04] p-4 sm:gap-4 sm:p-5`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${style.accent}`}
                    />
                    <span
                      className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-black ${style.badge}`}
                    >
                      {topic.number}
                    </span>
                    <div className="min-w-0">
                      <h3 className={`font-extrabold ${style.title}`}>{topic.title}</h3>
                      {topic.description && (
                        <p className="mt-1 text-sm leading-6 text-foreground/90">
                          {topic.description}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <Link
            to="/register"
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Register
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </div>
  );
}
