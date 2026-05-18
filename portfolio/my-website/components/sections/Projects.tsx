"use client"

import { motion } from "framer-motion"
import { useInView } from "framer-motion"
import { useRef } from "react"
import { ExternalLink, Code2 } from "lucide-react"
import projectsData from "@/store/projects.json"

const thumbGradients: Record<string, string> = {
  "pt-1": "linear-gradient(135deg, #1e3a5f 0%, #0e162a 100%)",
  "pt-2": "linear-gradient(135deg, #1a3a2f 0%, #0e1a16 100%)",
  "pt-5": "linear-gradient(135deg, #2e1e3a 0%, #16111f 100%)",
}

export default function Projects() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: "-80px" })

  return (
    <section className="py-14 sm:py-24 relative z-[1]" id="projects" ref={ref}>
      <div className="wrap">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="flex justify-between items-end mb-12 flex-wrap gap-4"
        >
          <div>
            <div className="section-eyebrow">Selected Work</div>
            <h2 className="section-title">Recent Projects</h2>
          </div>
          {/* <a href="#contact" className="btn-ghost-sm">View All Projects →</a> */}
        </motion.div>

        {/* Project cards */}
        <div className="grid grid-cols-3 gap-3.5 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {projectsData.map((proj, i) => (
            <motion.div
              key={proj.id}
              initial={{ opacity: 0, y: 28 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1, ease: "easeOut" }}
              className="bg-card border border-border rounded-2xl overflow-hidden shadow-[var(--shadow-sm)] transition-[border-color,transform] duration-[220ms]"
              whileHover={{ y: -3, borderColor: "var(--primary-border)" }}
            >
              {/* Thumb — background is data-driven, must stay inline */}
              <div
                style={{ background: thumbGradients[proj.thumbVariant] ?? thumbGradients["pt-1"] }}
                className="h-40 flex items-center justify-center text-[3rem] relative"
              >
                {proj.emoji}
                <span className="absolute top-3 right-3 bg-black/40 backdrop-blur border border-white/15 rounded-full py-[3px] px-[10px] text-[0.68rem] font-bold text-white">
                  {proj.badge}
                </span>
              </div>

              {/* Body */}
              <div className="pt-[18px] px-[18px] pb-4">
                <div className="font-bold text-[0.97rem] mb-1.5 leading-[1.35] text-text">
                  {proj.title}
                </div>
                <div className="text-[0.8rem] text-text2 leading-[1.6] mb-3.5">
                  {proj.description}
                </div>

                {/* Footer */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex gap-[5px] flex-wrap">
                    {proj.techs.map((t) => (
                      <span
                        key={t}
                        className="py-[3px] px-2 bg-card2 border border-border rounded-[4px] text-[0.67rem] font-bold text-text2"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <a
                      href={proj.liveUrl}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-[7px] px-3 rounded-lg bg-card2 border border-border text-[0.73rem] font-bold text-text2 no-underline transition-colors duration-150 hover:text-text hover:border-primary-border"
                    >
                      <ExternalLink size={12} /> View Live
                    </a>
                    <a
                      href={proj.sourceUrl}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-[7px] px-3 rounded-lg bg-primary text-[0.73rem] font-bold text-white no-underline transition-opacity duration-150 hover:opacity-85"
                    >
                      <Code2 size={12} /> Source Code
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
