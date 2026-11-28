"use client";

import Link from "next/link";
import { use, useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { t, type Lang } from "@/lib/i18n";
import { getServices, getProjects, submitInquiry } from "@/lib/api";
import type { components } from "@/src/lib/api/schema";

type Service = components["schemas"]["Service"];
type ProjectSummary = components["schemas"]["ProjectSummary"];

export default function ViniPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const resolvedParams = use(params);
  const lang = resolvedParams.lang as Lang;

  // ===== API STATE (Services & Projects) =====
  const [services, setServices] = useState<Service[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ===== FORM STATE =====
  const FAKE_SERVICES = [
    { value: "production-video", label: lang === "fr" ? "Production Vidéo" : "إنتاج فيديو" },
    { value: "photographie", label: lang === "fr" ? "Photographie" : "تصوير" },
    { value: "marketing-digital", label: lang === "fr" ? "Marketing & Stratégie" : "تسويق واستراتيجية" },
  ];

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    service: "",
    message: "",
    website: "", // Honeypot field
  });

  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Generate UUID on mount
  useEffect(() => {
    setIdempotencyKey(uuidv4());
  }, []);

  // Handle input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      await submitInquiry(
        {
          name: formData.name,
          phone: formData.phone,
          email: formData.email || null,
          service_slug: formData.service || null,
          message: formData.message,
          lang: lang,
          website: formData.website,
        },
        idempotencyKey
      );
      
      setSuccess(true);
      // Reset form and generate new key
      setFormData({ name: "", phone: "", email: "", service: "", message: "", website: "" });
      setIdempotencyKey(uuidv4());
    } catch (err: any) {
      setFormError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Fetch Data
  useEffect(() => {
    async function load() {
      try {
        const [servicesRes, projectsRes] = await Promise.all([
          getServices(lang),
          getProjects(lang),
        ]);
        setServices(servicesRes.items);
        setProjects(projectsRes.items);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [lang]);

  if (loading) return <div style={{ padding: "10rem 5%", color: "#fff", textAlign: "center" }}>{t(lang, "loading")}</div>;
  if (error) return <div style={{ padding: "10rem 5%", color: "#fff", textAlign: "center" }}>{error}</div>;

  return (
    <div className="vini-page">
      
      {/* ===== VINI HERO ===== */}
      <section className="vini-hero">
        <div className="vini-hero-content">
          <span className="vini-kicker">{t(lang, "viniHeroKicker")}</span>
          <h1 className="vini-title">{t(lang, "viniHeroTitle")}</h1>
          <p className="vini-subtitle">{t(lang, "viniHeroSubtitle")}</p>
          <div className="vini-actions">
            <Link href="#inquiry" className="btn-primary">{t(lang, "viniHeroCta")} →</Link>
          </div>
        </div>
      </section>

      {/* ===== VINI SERVICES ===== */}
      <section className="vini-services">
        <div className="section-header">
          <span className="vini-kicker">{t(lang, "services")}</span>
          <h2 className="portfolio-title">{t(lang, "whatWeDo")}</h2>
        </div>
        <div className="services-grid">
          {services.map((service) => (
            <div key={service.slug} className="service-card-vini">
              <h3>{service.name}</h3>
              <p>{service.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== VINI PORTFOLIO ===== */}
      <section className="vini-portfolio">
        <div className="portfolio-header">
          <span className="vini-kicker">{t(lang, "portfolio")}</span>
          <h2 className="portfolio-title">{t(lang, "selectedWork")}</h2>
        </div>
        <div className="portfolio-grid">
          {projects.map((project) => (
            <Link href={`/${lang}/vini/projects/${project.slug}`} key={project.slug} className="portfolio-card">
              <div className="portfolio-image-wrapper">
                <img src={project.thumbnail.url} alt={project.thumbnail.alt} width={project.thumbnail.width} height={project.thumbnail.height} className="portfolio-image" />
                <div className="portfolio-overlay">
                  <h3 className="portfolio-item-title">{project.title}</h3>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== VINI INQUIRY FORM ===== */}
      <section id="inquiry" style={{ padding: "80px 5%", background: "#111", color: "#fff" }}>
        <div style={{ maxWidth: "600px", margin: "0 auto" }}>
          <h2 className="text-4xl font-bold text-center">{t(lang, "sendInquiry")}</h2>
          <p className="text-center text-gray-400 mt-4 mb-8">{t(lang, "formSubtitle")}</p>
          
          <form className="vini-form" onSubmit={handleSubmit}>
            
            {/* HONEYPOT - Hidden from humans, bots fill it */}
            <div style={{ display: "none" }} aria-hidden="true">
              <label>Website</label>
              <input type="text" name="website" value={formData.website} onChange={handleChange} tabIndex={-1} autoComplete="off" />
            </div>

            <div className="vini-form-row">
              <div className="vini-field">
                <label>{t(lang, "fullName")}</label>
                <input type="text" name="name" placeholder="John Doe" value={formData.name} onChange={handleChange} required disabled={submitting} />
              </div>
              <div className="vini-field">
                <label>{t(lang, "phone")}</label>
                <input type="tel" name="phone" placeholder="+216 12 345 678" value={formData.phone} onChange={handleChange} required disabled={submitting} />
              </div>
            </div>

            <div className="vini-form-row">
              <div className="vini-field">
                <label>{t(lang, "emailOptional")}</label>
                <input type="email" name="email" placeholder="john@example.com" value={formData.email} onChange={handleChange} disabled={submitting} />
              </div>
              <div className="vini-field">
                <label>{t(lang, "serviceInterest")}</label>
                <select name="service" value={formData.service} onChange={handleChange} required disabled={submitting}>
                  <option value="" disabled>{t(lang, "selectService")}</option>
                  {FAKE_SERVICES.map((service) => (
                    <option key={service.value} value={service.value}>{service.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="vini-field vini-field-full">
              <label>{t(lang, "message")}</label>
              <textarea name="message" rows={4} placeholder={t(lang, "messagePlaceholder")} value={formData.message} onChange={handleChange} required disabled={submitting} />
            </div>

            {formError && <p style={{ color: "#d40000", fontSize: "0.9rem", textAlign: "center" }}>{formError}</p>}

            {success ? (
              <div style={{ padding: "2rem", background: "rgba(212, 0, 0, 0.1)", border: "1px solid #d40000", borderRadius: "8px", textAlign: "center" }}>
                <h3 style={{ color: "#fff", marginBottom: "0.5rem" }}>
                  {lang === "fr" ? "Demande envoyée !" : "تم إرسال الطلب!"}
                </h3>
                <p style={{ color: "#aaa" }}>
                  {lang === "fr" ? "Nous vous contacterons bientôt." : "سنتصل بك قريباً."}
                </p>
                <button 
                  onClick={() => setSuccess(false)} 
                  className="btn-primary" 
                  style={{ 
                    background: "transparent", 
                    border: "1px solid rgba(255,255,255,0.3)", 
                    color: "#fff",
                    padding: "0.75rem 1.5rem",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontWeight: "bold",
                    transition: "all 0.3s ease"
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.borderColor = "#d40000")}
                  onMouseOut={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.3)")}
                >
                  {lang === "fr" ? "Envoyer une autre demande" : "إرسال طلب آخر"}
                </button>
              </div>
            ) : (
              <button type="submit" className="btn-primary" disabled={submitting} style={{ width: "100%", marginTop: "1rem", opacity: submitting ? 0.7 : 1 }}>
                {submitting ? (lang === "fr" ? "Envoi en cours..." : "جارٍ الإرسال...") : `${t(lang, "sendInquiry")} →`}
              </button>
            )}
          </form>
        </div>
      </section>

    </div>
  );
}