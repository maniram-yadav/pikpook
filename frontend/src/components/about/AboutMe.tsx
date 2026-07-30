'use client';

import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import {
  Terminal, Mail, Phone, Linkedin, Github, MapPin, Copy, Check,
  ExternalLink, Printer, Sparkles,
} from 'lucide-react';
import { NetworkDiagram } from './NetworkDiagram';
import { useToast } from '@/providers/ToastProvider';
import profile from '@/data/profile.json';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-primary-600">
      <span className="w-4 h-px bg-primary-500" />
      {children}
    </div>
  );
}

function CopyRow({
  icon: Icon,
  label,
  value,
  href,
  copyable,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  href?: string;
  copyable?: boolean;
}) {
  const { addToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      addToast(`${label} copied to clipboard`, 'success');
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 font-mono text-sm transition-all duration-300 hover:border-primary-300 hover:shadow-sm">
      <div className="flex items-center gap-3 min-w-0">
        <span className="shrink-0 p-2 rounded-lg bg-primary-50 text-primary-600 transition-transform duration-300 group-hover:scale-110">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">{label}</div>
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-slate-900 hover:text-primary-600 transition-colors truncate block">
              {value}
            </a>
          ) : (
            <div className="text-slate-900 truncate">{value}</div>
          )}
        </div>
      </div>
      {copyable && (
        <button
          onClick={handleCopy}
          aria-label={`Copy ${label}`}
          className={`shrink-0 rounded-md border px-2.5 py-1.5 text-xs transition-all duration-200 ${
            copied
              ? 'border-green-300 text-green-600 bg-green-50'
              : 'border-slate-200 text-slate-400 hover:border-primary-300 hover:text-primary-600'
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}

export default function AboutMe() {
  const reduceMotion = useReducedMotion();
  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 0.8', 'end 0.4'],
  });
  const railScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div className="bg-white text-slate-900">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-6 pt-20 pb-20 border-b border-slate-200">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-1/4 w-[400px] h-[300px] bg-primary-400/10 rounded-full blur-[100px] animate-float" />
        </div>
        <div className="relative max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-200 text-primary-700 text-xs font-mono px-3 py-1.5 rounded-full mb-6">
              <Terminal className="h-3.5 w-3.5" />
              whoami
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight tracking-tight text-slate-900">
              {profile.meta.name}
            </h1>
            <p className="mt-5 text-lg text-slate-600 max-w-xl leading-relaxed">{profile.meta.tagline}</p>

            <motion.div
              variants={stagger}
              initial={reduceMotion ? 'show' : 'hidden'}
              animate="show"
              className="mt-6 font-mono text-xs text-slate-500 space-y-1.5"
            >
              {profile.bootLines.map((line, i) => (
                <motion.div key={i} variants={fadeUp} className="flex gap-2">
                  <span className="text-primary-500">&gt;</span>
                  <span>{line}</span>
                </motion.div>
              ))}
            </motion.div>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#contact"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 text-white font-semibold px-6 py-3 rounded-xl text-sm transition-all duration-300 shadow-md shadow-primary-600/20 hover:shadow-lg hover:-translate-y-0.5"
              >
                Contact Me
              </a>
              <a
                href={profile.meta.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-900 font-semibold px-6 py-3 rounded-xl text-sm border border-slate-300 hover:border-primary-400 transition-all duration-300 hover:-translate-y-0.5"
              >
                LinkedIn <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={profile.meta.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-900 font-semibold px-6 py-3 rounded-xl text-sm border border-slate-300 hover:border-primary-400 transition-all duration-300 hover:-translate-y-0.5"
              >
                GitHub <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-900 font-semibold px-6 py-3 rounded-xl text-sm border border-slate-300 hover:border-primary-400 transition-all duration-300 hover:-translate-y-0.5"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </button>
            </div>

            <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-5">
              {profile.stats.map((s) => (
                <div key={s.label} className="border-t border-slate-200 pt-2.5">
                  <div className="font-mono text-2xl font-bold text-slate-900">{s.value}</div>
                  <div className="text-xs text-slate-500 uppercase tracking-wide">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="aspect-square rounded-2xl border border-slate-200 bg-slate-50/60 p-2">
              <NetworkDiagram nodes={profile.networkNodes} />
            </div>
            <div className="mt-3 text-center font-mono text-[11px] uppercase tracking-widest text-slate-400">
              live event-bus topology
            </div>
          </div>
        </div>
      </section>

      {/* ── Profile / Summary ────────────────────────────── */}
      <section id="profile" className="py-20 px-6 border-b border-slate-200 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <Eyebrow>profile.json</Eyebrow>
          <h2 className="mt-2 mb-6 text-3xl font-bold text-slate-900">Summary</h2>
          <motion.p
            initial={reduceMotion ? undefined : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
            className="text-lg text-slate-600 leading-relaxed max-w-3xl"
          >
            {profile.summary}
          </motion.p>
          <div className="mt-6 flex flex-wrap gap-2">
            {profile.highlights.map((h) => (
              <span
                key={h}
                className="text-xs font-mono px-3 py-1.5 rounded-full border border-black-50 bg-slate-50 text-slate-900"
              >
                {h}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Skills ───────────────────────────────────────── */}
      <section id="skills" className="py-20 px-6 border-b border-slate-200 bg-slate-50 scroll-mt-20">
        <div className="max-w-6xl mx-auto">
          <Eyebrow>skills.map</Eyebrow>
          <h2 className="mt-2 mb-10 text-3xl font-bold text-slate-900">Technical Skills</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {profile.skills.map((group) => (
              <div
                key={group.category}
                className="group bg-white rounded-2xl p-6 border border-slate-200 hover:border-primary-300 transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-lg hover:shadow-primary-900/5"
              >
                <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-primary-600 mb-4">
                  {group.category}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="text-xs font-mono px-2.5 py-1 rounded-md border border-blue-400 text-slate-600 transition-all duration-200 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 hover:-translate-y-0.5"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Experience ───────────────────────────────────── */}
      <section id="experience" className="py-20 px-6 border-b border-slate-200 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <Eyebrow>experience.log</Eyebrow>
          <h2 className="mt-2 mb-12 text-3xl font-bold text-slate-900">Work Experience</h2>

          <div ref={timelineRef} className="relative pl-8">
            <div className="absolute left-[5px] top-1.5 bottom-1.5 w-[2px] bg-slate-200" />
            <motion.div
              style={{ scaleY: railScale }}
              className="absolute left-[5px] top-1.5 bottom-1.5 w-[2px] bg-primary-500 origin-top"
            />

            {profile.experience.map((job) => (
              <div key={job.company} className="relative pb-12 last:pb-0">
                <div className="absolute -left-8 top-1 w-3 h-3 rounded-full bg-white border-2 border-primary-500 z-10" />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">{job.role}</h3>
                    <div className="text-sm font-mono text-primary-600">{job.company}</div>
                  </div>
                  <div className="text-xs font-mono text-slate-400 whitespace-nowrap">{job.period}</div>
                </div>

                {job.projects.map((p) => (
                  <div
                    key={p.name}
                    className="mt-4 bg-white border border-slate-200 rounded-xl p-5 transition-all duration-300 hover:border-primary-300 hover:translate-x-1"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-mono font-semibold text-sm text-slate-900">
                        {p.name} <span className="font-normal text-slate-400">— {p.context}</span>
                      </span>
                      <span className="font-mono text-xs text-slate-400">{p.period}</span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                      {p.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.stack.map((t) => (
                        <span key={t} className="text-[11px] font-mono px-2 py-0.5 rounded border border-blue-400 text-slate-500">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Projects ─────────────────────────────────────── */}
      <section id="projects" className="py-20 px-6 border-b border-slate-200 bg-slate-50 scroll-mt-20">
        <div className="max-w-6xl mx-auto">
          <Eyebrow>projects.build</Eyebrow>
          <h2 className="mt-2 mb-10 text-3xl font-bold text-slate-900">Selected Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {profile.projects.map((p) => (
              <div
                key={p.id}
                className="group relative bg-white rounded-2xl p-6 border border-slate-200 hover:border-primary-300 transition-all duration-300 hover:-translate-y-1.5 shadow-sm hover:shadow-xl hover:shadow-primary-900/10 overflow-hidden"
              >
                {/* corner brackets */}
                <span className="absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-primary-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <span className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-primary-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-slate-900">{p.name}

                     {p.link && (
                   <b> <a
                      href={p.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-blue-800 border-b border-primary-500 hover:text-blue-600 transition-colors"
                    >
                      Live site <ExternalLink className="h-3 w-3" />
                    </a>
                    </b>
                  )}
                  </h3>
                  <span className="text-[10px] font-mono text-primary-600 border border-slate-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                    {p.tag}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{p.tagline}</p>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{p.description}</p>

                <ul className="mt-4 space-y-1.5 text-[13px] text-slate-600 list-disc pl-4">
                  {p.features.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {p.tech.map((t) => (
                    <span key={t} className="text-[11px] font-mono px-2 py-0.5 rounded border border-slate-200 text-slate-500">
                      {t}
                    </span>
                  ))}
                </div>

                <div className="mt-5 flex gap-4 bg-green-50 max-w-fit rounded-lg pl-2  pr-2">
                  {p.link && (
                   <b> <a
                      href={p.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-blue-800 border-b border-primary-500 hover:text-blue-600 transition-colors"
                    >
                      Live site <ExternalLink className="h-3 w-3" />
                    </a>
                    </b>
                  )}
                  {p.repo && (
                    <b>
                    <a
                      href={p.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-blue-800 border-b border-primary-500 hover:text-blue-600 transition-colors"
                    >
                      Source <Github className="h-3 w-3" />
                    </a>
                    </b>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Education ────────────────────────────────────── */}
      <section id="education" className="py-16 px-6 border-b border-slate-200 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <Eyebrow>education.ref</Eyebrow>
          <h2 className="mt-2 mb-8 text-3xl font-bold text-slate-900">Education</h2>
          {profile.education.map((e) => (
            <div key={e.school} className="flex flex-wrap items-baseline justify-between gap-2 py-4 border-t border-slate-200 first:border-t-0">
              <h3 className="text-base font-semibold text-slate-900">{e.school}</h3>
              <span className="font-mono text-xs text-slate-400">{e.period}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Contact ──────────────────────────────────────── */}
      <section id="contact" className="py-20 px-6 scroll-mt-20">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 items-start">
          <div>
            <Eyebrow>contact.init</Eyebrow>
            <h2 className="mt-2 mb-4 text-3xl font-bold text-slate-900">Let&apos;s build something.</h2>
            <p className="text-slate-600 leading-relaxed max-w-md">
              I&apos;m currently open to Fullstack / Backend / and Gen AI roles. Reach out directly — I usually
              reply within a day.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 text-xs font-mono text-green-600 border border-green-200 bg-green-50 px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse-slow" />
              {profile.meta.status}
            </div>
            <div className="mt-8 inline-flex items-center gap-2 text-xs font-mono text-primary-600">
              <Sparkles className="h-3.5 w-3.5" /> Built with this very platform&apos;s MERN stack.
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <CopyRow icon={Mail} label="Email" value={profile.meta.email} copyable />
            <CopyRow icon={Phone} label="Phone" value={profile.meta.phone} copyable />
            <CopyRow icon={Linkedin} label="LinkedIn" value={profile.meta.linkedin.replace('https://', '')} href={profile.meta.linkedin} />
            <CopyRow icon={Github} label="GitHub" value={profile.meta.github.replace('https://', '')} href={profile.meta.github} />
            <CopyRow icon={MapPin} label="Location" value={profile.meta.location} />
          </div>
        </div>
      </section>
    </div>
  );
}
