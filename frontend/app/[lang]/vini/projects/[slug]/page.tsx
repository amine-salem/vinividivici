"use client";

import Link from "next/link";
import { use, useState, useEffect } from "react";
import { t, type Lang } from "@/lib/i18n";
import { getProject } from "@/lib/api";
import type { components } from "@/src/lib/api/schema";

type ProjectDetail = components["schemas"]["ProjectDetail"];

export default function ProjectPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const resolvedParams = use(params);
  const lang = resolvedParams.lang as Lang;
  const slug = resolvedParams.slug;

  // ===== API STATE =====
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // ===== LIGHTBOX STATE =====
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // ===== FETCH REAL DATA =====
  useEffect(() => {
    async function load() {
      try {
        const data = await getProject(slug, lang);
        setProject(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug, lang]);

  // ===== LOADING & ERROR STATES =====
  if (loading) {
    return <div style={{ padding: "10rem 5%", color: "#fff", textAlign: "center" }}>{t(lang, "loading")}</div>;
  }

  if (error || !project) {
    return (
      <div className="project-not-found" style={{ minHeight: "60vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff" }}>
        <h1>Project not found</h1>
        <p style={{ color: "#666", marginTop: "1rem" }}>{error}</p>
        <Link href={`/${lang}/vini`} className="btn-outline" style={{ marginTop: "2rem" }}>
          ← {t(lang, "backToPortfolio")}
        </Link>
      </div>
    );
  }

  return (
    <div className="project-detail-page">
      
      {/* HERO (using thumbnail from API) */}
      <div className="project-hero" style={{ backgroundImage: `url(${project.thumbnail.url})` }}>
        <div className="project-hero-overlay">
          <h1 className="project-title">{project.title}</h1>
        </div>
      </div>

      <div className="project-content">
        
        {/* VIDEO PLAYER (using embed_url from API) */}
        {project.video && (
          <div className="project-video-wrapper" style={{ width: "100%" }}>
            <iframe
              src={project.video.embed_url}
              title={project.title}
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
            ></iframe>
          </div>
        )}

        {/* DESCRIPTION (using description from API) */}
        <div className="project-info" style={{ width: "100%" }}>
          <h2>{t(lang, "aboutProject")}</h2>
          <p>{project.description}</p>
        </div>

        {/* PHOTO GALLERY (using photos array from API) */}
        {project.photos && project.photos.length > 0 && (
          <div className="project-gallery" style={{ width: "100%" }}>
            <h3 className="gallery-title">{t(lang, "gallery")}</h3>
            <div className="gallery-grid">
              {project.photos.map((photo, index) => (
                <div 
                  key={index} 
                  className="gallery-item"
                  onClick={() => setSelectedImage(photo.url)}
                >
                  <img 
                    src={photo.url} 
                    alt={photo.alt} 
                    width={photo.width}
                    height={photo.height}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <Link href={`/${lang}/vini`} className="btn-outline">
            ← {t(lang, "backToPortfolio")}
          </Link>
        </div>
      </div>

      {/* ===== LIGHTBOX MODAL ===== */}
      {selectedImage && (
        <div className="lightbox-overlay" onClick={() => setSelectedImage(null)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close" onClick={() => setSelectedImage(null)}>✕</button>
            <img src={selectedImage} alt="Enlarged view" />
          </div>
        </div>
      )}

    </div>
  );
}