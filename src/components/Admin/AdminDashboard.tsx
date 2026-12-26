import { useState, useEffect } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { usePortfolio, Project, CareerItem, ExperienceItem, ResumeItem } from "../../context/PortfolioContext";
import "../styles/AdminDashboard.css";

type AdminDashboardProps = {
  show: boolean;
  onClose: () => void;
};

const AdminDashboard = ({ show, onClose }: AdminDashboardProps) => {
  const {
    name,
    phone,
    roles,
    aboutMe,
    githubUrl,
    linkedinUrl,
    instagramUrl,
    projects,
    career,
    achievements,
    skills,
    experiences,
    resumes,
    addResume,
    editResume,
    deleteResume,
    isAdmin,
    login,
    logout,
    updateGeneralInfo,
    updateSocialLinks,
    updateAboutMe,
    addProject,
    editProject,
    deleteProject,
    addCareerItem,
    editCareerItem,
    deleteCareerItem,
    addAchievement,
    editAchievement,
    deleteAchievement,
    updateSkills,
    addExperienceItem,
    editExperienceItem,
    deleteExperienceItem,
    messages,
    deleteMessage,
    reorderProjects,
    reorderCareer,
    reorderAchievements,
    reorderExperiences,
    resume1PageName,
    resume2PageName,
    updateResume1Page,
    updateResume2Page,
  } = usePortfolio();

  const handleClose = () => {
    onClose();
  };

  // Close and lock on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    if (show) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "auto";
    };
  }, [show]);

  // Tab State
  const [activeTab, setActiveTab] = useState<"general" | "about" | "experience" | "projects" | "career" | "achievements" | "skills" | "resume" | "messages">("general");
  const [resumeUploadMsg, setResumeUploadMsg] = useState("");

  // Login credentials state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showUsername, setShowUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Edit sub-states
  const [editName, setEditName] = useState(name);
  const [editPhone, setEditPhone] = useState(phone);
  const [editRoles, setEditRoles] = useState(roles.join(", "));
  const [editAbout, setEditAbout] = useState(aboutMe);
  const [editGithub, setEditGithub] = useState(githubUrl);
  const [editLinkedin, setEditLinkedin] = useState(linkedinUrl);
  const [editInstagram, setEditInstagram] = useState(instagramUrl);

  // Project Forms state
  const [editingProjectIdx, setEditingProjectIdx] = useState<number | null>(null);
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [projectTitle, setProjectTitle] = useState("");
  const [projectCategory, setProjectCategory] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectTools, setProjectTools] = useState("");
  const [projectVideoUrl, setProjectVideoUrl] = useState("");
  const [projectGithubUrl, setProjectGithubUrl] = useState("");
  const [projectDemoUrl, setProjectDemoUrl] = useState("");
  const [isFetchingGithub, setIsFetchingGithub] = useState(false);
  const [githubAutoFillMsg, setGithubAutoFillMsg] = useState("");

  // Career Forms state
  const [editingCareerIdx, setEditingCareerIdx] = useState<number | null>(null);
  const [isAddingCareer, setIsAddingCareer] = useState(false);
  const [careerTitle, setCareerTitle] = useState("");
  const [careerSubtitle, setCareerSubtitle] = useState("");
  const [careerDate, setCareerDate] = useState("");
  const [careerDescription, setCareerDescription] = useState("");

  // Achievements Form state
  const [editingAchievementIdx, setEditingAchievementIdx] = useState<number | null>(null);
  const [isAddingAchievement, setIsAddingAchievement] = useState(false);
  const [achievementText, setAchievementText] = useState("");
  const [achievementImagePreview, setAchievementImagePreview] = useState<string | null>(null);
  const [achievementAutoFillMsg, setAchievementAutoFillMsg] = useState("");

  // Auto-fill project fields from GitHub repository URL
  const handleAutoFillFromGithub = async () => {
    setGithubAutoFillMsg("");
    const match = projectGithubUrl.trim().match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
    if (!match) {
      setGithubAutoFillMsg("Please enter a valid GitHub repo URL (e.g. https://github.com/user/repo).");
      return;
    }
    const owner = match[1];
    const repo = match[2].replace(/\.git$/i, "");

    setIsFetchingGithub(true);
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
      if (!res.ok) {
        throw new Error(res.status === 404 ? "Repository not found (or it is private)." : `GitHub API error (${res.status}).`);
      }
      const data = await res.json();

      const formattedTitle = (data.name || repo)
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c: string) => c.toUpperCase());

      const topics: string[] = Array.isArray(data.topics) ? data.topics : [];

      // Fetch all languages used in the repo (not just the single primary language)
      let repoLanguages: string[] = [];
      try {
        const langRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/languages`);
        if (langRes.ok) {
          const langData = await langRes.json();
          repoLanguages = Object.entries(langData)
            .sort((a, b) => Number(b[1]) - Number(a[1]))
            .map(([lang]) => lang);
        }
      } catch {
        // Ignore language fetch failure
      }

      const shortDesc = (data.description || "").trim();
      let readmeSummary = "";
      let detectedTechFromReadme: string[] = [];

      try {
        const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
          headers: { Accept: "application/vnd.github.raw" },
        });
        if (readmeRes.ok) {
          const rawReadme = await readmeRes.text();

          const knownTech: Array<[RegExp, string]> = [
            [/\breact\b/i, "React"],
            [/\bnext\.?js\b/i, "Next.js"],
            [/\bvite\b/i, "Vite"],
            [/\btailwind\b/i, "Tailwind CSS"],
            [/\bbootstrap\b/i, "Bootstrap"],
            [/\bnode\.?js\b/i, "Node.js"],
            [/\bexpress(?:\.?js)?\b/i, "Express.js"],
            [/\bmongodb\b|\bmongoose\b/i, "MongoDB"],
            [/\bpostgres(?:ql)?\b/i, "PostgreSQL"],
            [/\bmysql\b/i, "MySQL"],
            [/\bsqlite\b/i, "SQLite"],
            [/\bfirebase\b/i, "Firebase"],
            [/\bsupabase\b/i, "Supabase"],
            [/\bdocker\b/i, "Docker"],
            [/\bflask\b/i, "Flask"],
            [/\bdjango\b/i, "Django"],
            [/\bfastapi\b/i, "FastAPI"],
            [/\bscikit-?learn\b|\bsklearn\b/i, "Scikit-learn"],
            [/\btensorflow\b/i, "TensorFlow"],
            [/\bpytorch\b/i, "PyTorch"],
            [/\bopencv\b/i, "OpenCV"],
            [/\bpandas\b/i, "Pandas"],
            [/\bnumpy\b/i, "NumPy"],
            [/\bthree\.?js\b/i, "Three.js"],
            [/\bgsap\b/i, "GSAP"],
            [/\bjwt\b/i, "JWT"],
            [/\bgraphql\b/i, "GraphQL"],
            [/\brest\s*api\b/i, "REST API"],
            [/\bwireshark\b/i, "Wireshark"],
            [/\bnmap\b/i, "Nmap"],
            [/\bburp\s*suite\b/i, "Burp Suite"],
            [/\bmetasploit\b/i, "Metasploit"],
            [/\bkali\b/i, "Kali Linux"],
            [/\bstreamlit\b/i, "Streamlit"],
            [/\bmatplotlib\b/i, "Matplotlib"],
            [/\bxgboost\b/i, "XGBoost"],
            [/\bselenium\b/i, "Selenium"],
            [/\bgit\b/i, "Git"],
          ];
          detectedTechFromReadme = knownTech
            .filter(([regex]) => regex.test(rawReadme))
            .map(([, label]) => label);

          const cleanText = (text: string) =>
            text
              .replace(/```[\s\S]*?```/g, "")
              .replace(/!\[.*?\]\(.*?\)/g, "")
              .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
              .replace(/<[^>]+>/g, "")
              .replace(/[`*_~]/g, "")
              .replace(/\r/g, "")
              .trim();

          // Split README into heading sections
          const sectionRegex = /^#{1,3}\s+(.+)$/gm;
          const sections: Array<{ heading: string; body: string }> = [];
          let lastIdx = 0;
          let lastHeading = "intro";
          let matchSec: RegExpExecArray | null;
          while ((matchSec = sectionRegex.exec(rawReadme)) !== null) {
            const body = rawReadme.slice(lastIdx, matchSec.index).trim();
            if (body) sections.push({ heading: lastHeading.toLowerCase(), body });
            lastHeading = matchSec[1].trim();
            lastIdx = sectionRegex.lastIndex;
          }
          const trailingBody = rawReadme.slice(lastIdx).trim();
          if (trailingBody) sections.push({ heading: lastHeading.toLowerCase(), body: trailingBody });

          const skipHeading = /install|setup|usage|getting started|run|clone|license|contribut|author|contact|acknowledg|table of contents|screenshot|demo|tech stack|built with|requirements|prerequisites/i;
          const overviewHeading = /overview|about|objective|purpose|introduction|summary|problem|background|what it does|description|intro/i;
          const featureHeading = /feature|capabilit|functionalit|highlight|key point|how it works/i;

          const extractParagraphs = (body: string) =>
            cleanText(body)
              .split(/\n\s*\n/)
              .map((p) => p.replace(/^[#>\-*+\d.]+\s+/gm, "").replace(/\s+/g, " ").trim())
              .filter(
                (p) =>
                  p.length > 35 &&
                  !p.toLowerCase().startsWith("http") &&
                  !p.toLowerCase().startsWith("npm ") &&
                  !p.toLowerCase().startsWith("pip ") &&
                  !p.toLowerCase().startsWith("git clone")
              );

          const extractBullets = (body: string) =>
            cleanText(body)
              .split("\n")
              .map((line) => line.trim())
              .filter((line) => /^[-*â€¢]\s+/.test(line))
              .map((line) => line.replace(/^[-*â€¢]\s+/, "").trim())
              .filter((line) => line.length > 15 && line.length < 160);

          const overviewParts: string[] = [];
          const featureBullets: string[] = [];

          for (const sec of sections) {
            if (skipHeading.test(sec.heading)) continue;
            if (overviewHeading.test(sec.heading)) {
              overviewParts.push(...extractParagraphs(sec.body).slice(0, 2));
            } else if (featureHeading.test(sec.heading)) {
              const bullets = extractBullets(sec.body);
              if (bullets.length > 0) {
                featureBullets.push(...bullets.slice(0, 4));
              } else {
                overviewParts.push(...extractParagraphs(sec.body).slice(0, 1));
              }
            }
          }

          if (overviewParts.length === 0) {
            for (const sec of sections) {
              if (skipHeading.test(sec.heading)) continue;
              overviewParts.push(...extractParagraphs(sec.body).slice(0, 2));
              if (overviewParts.length >= 2) break;
            }
          }

          const finalParts: string[] = [];
          if (overviewParts.length > 0) {
            finalParts.push(overviewParts.slice(0, 2).join(" "));
          }
          if (featureBullets.length > 0) {
            finalParts.push(`Key features: ${featureBullets.slice(0, 4).join("; ")}.`);
          }

          const combined = finalParts.join("\n\n").trim();
          if (combined) {
            readmeSummary = combined.length > 750 ? `${combined.slice(0, 750).trim()}...` : combined;
          }
        }
      } catch {
        // Ignore README fetch failure and fall back below
      }

      const seenTools = new Set<string>();
      const toolsList: string[] = [];
      for (const item of [
        ...repoLanguages,
        ...detectedTechFromReadme,
        ...topics.map((t: string) =>
          t.replace(/[-_]+/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())
        ),
        data.language,
      ]) {
        if (!item) continue;
        const key = item.toLowerCase();
        if (!seenTools.has(key)) {
          seenTools.add(key);
          toolsList.push(item);
        }
        if (toolsList.length >= 6) break;
      }

      const descriptionParts: string[] = [];
      if (shortDesc) descriptionParts.push(shortDesc);
      if (readmeSummary && (!shortDesc || !readmeSummary.toLowerCase().startsWith(shortDesc.toLowerCase().slice(0, 30)))) {
        descriptionParts.push(readmeSummary);
      }

      let descriptionText = descriptionParts.join("\n\n").trim();

      if (descriptionText.length < 80) {
        const stackNote =
          toolsList.length > 0
            ? `Built using ${toolsList.join(", ")}.`
            : data.language
              ? `Built primarily with ${data.language}.`
              : "";
        const extra = `${formattedTitle} is a ${data.language ? `${data.language} ` : ""
          }project designed to deliver practical, reliable functionality. ${stackNote}`.trim();
        descriptionText = descriptionText ? `${descriptionText}\n\n${extra}` : extra;
      }

      setProjectTitle(formattedTitle);
      setProjectCategory(
        topics[0]
          ? topics[0].replace(/[-_]+/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())
          : data.language || "Software Development"
      );
      setProjectDescription(descriptionText);
      if (toolsList.length > 0) setProjectTools(toolsList.join(", "));
      if (data.homepage) setProjectDemoUrl(data.homepage);

      setGithubAutoFillMsg("Auto-filled project fields from GitHub!");
    } catch (err: any) {
      setGithubAutoFillMsg(err?.message || "Failed to fetch repository details.");
    } finally {
      setIsFetchingGithub(false);
    }
  };

  // Auto-fill achievement text from uploaded image filename
  const handleAchievementImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAchievementImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);

    const baseName = file.name.replace(/\.[^/.]+$/, "");
    const cleaned = baseName
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());

    if (cleaned) {
      setAchievementText(cleaned);
      setAchievementAutoFillMsg(`Auto-filled from "${file.name}". You can edit the description below.`);
    }
  };

  // Skills input state
  const [newSkill, setNewSkill] = useState("");

  // Experience Forms state
  const [editingExperienceIdx, setEditingExperienceIdx] = useState<number | null>(null);
  const [isAddingExperience, setIsAddingExperience] = useState(false);
  const [expCompany, setExpCompany] = useState("");
  const [expRole, setExpRole] = useState("");
  const [expDate, setExpDate] = useState("");
  const [expDescription, setExpDescription] = useState("");
  const [expTechStack, setExpTechStack] = useState("");

  // Resume Forms state
  const [editingResumeIdx, setEditingResumeIdx] = useState<number | null>(null);
  const [isAddingResume, setIsAddingResume] = useState(false);
  const [resumeId, setResumeId] = useState("");
  const [resumeTitle, setResumeTitle] = useState("");
  const [resumeDescription, setResumeDescription] = useState("");
  const [resumeFileUrl, setResumeFileUrl] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(username, password)) {
      setLoginError("");
      setUsername("");
      setPassword("");
      // Sync local form states
      setEditName(name);
      setEditPhone(phone);
      setEditRoles(roles.join(", "));
      setEditAbout(aboutMe);
      setEditGithub(githubUrl);
      setEditLinkedin(linkedinUrl);
      setEditInstagram(instagramUrl);
    } else {
      setLoginError("Invalid username or password!");
    }
  };

  const handleSaveGeneral = () => {
    const rolesArray = editRoles.split(",").map((r) => r.trim()).filter((r) => r !== "");
    updateGeneralInfo(editName, editPhone, rolesArray);
    updateSocialLinks(editGithub, editLinkedin, editInstagram);
    alert("General settings saved successfully!");
  };

  const handleSaveAbout = () => {
    updateAboutMe(editAbout);
    alert("About settings saved successfully!");
  };

  // Projects CRUD handlers
  const handleStartAddProject = () => {
    setProjectTitle("");
    setProjectCategory("");
    setProjectDescription("");
    setProjectTools("");
    setProjectVideoUrl("");
    setProjectGithubUrl("");
    setProjectDemoUrl("");
    setIsAddingProject(true);
    setEditingProjectIdx(null);
  };

  const handleStartEditProject = (idx: number) => {
    const proj = projects[idx];
    setProjectTitle(proj.title);
    setProjectCategory(proj.category);
    setProjectDescription(proj.description);
    setProjectTools(proj.tools);
    setProjectVideoUrl(proj.videoUrl || "");
    setProjectGithubUrl(proj.githubUrl || "");
    setProjectDemoUrl(proj.demoUrl || "");
    setEditingProjectIdx(idx);
    setIsAddingProject(false);
  };

  const handleSaveProject = () => {
    if (!projectTitle.trim() || !projectCategory.trim() || !projectDescription.trim()) {
      alert("Please fill in all required fields!");
      return;
    }
    const projectData: Project = {
      title: projectTitle,
      category: projectCategory,
      description: projectDescription,
      tools: projectTools,
      videoUrl: projectVideoUrl.trim() || undefined,
      githubUrl: projectGithubUrl.trim() || undefined,
      demoUrl: projectDemoUrl.trim() || undefined,
    };

    if (editingProjectIdx !== null) {
      editProject(editingProjectIdx, projectData);
      setEditingProjectIdx(null);
    } else {
      addProject(projectData);
      setIsAddingProject(false);
    }
  };

  // Career/Education CRUD handlers
  const handleStartAddCareer = () => {
    setCareerTitle("");
    setCareerSubtitle("");
    setCareerDate("");
    setCareerDescription("");
    setIsAddingCareer(true);
    setEditingCareerIdx(null);
  };

  const handleStartEditCareer = (idx: number) => {
    const item = career[idx];
    setCareerTitle(item.title);
    setCareerSubtitle(item.subtitle);
    setCareerDate(item.date);
    setCareerDescription(item.description);
    setEditingCareerIdx(idx);
    setIsAddingCareer(false);
  };

  const handleSaveCareer = () => {
    if (!careerTitle.trim() || !careerSubtitle.trim() || !careerDate.trim()) {
      alert("Please fill in all required fields!");
      return;
    }
    const itemData: CareerItem = {
      title: careerTitle,
      subtitle: careerSubtitle,
      date: careerDate,
      description: careerDescription,
    };

    if (editingCareerIdx !== null) {
      editCareerItem(editingCareerIdx, itemData);
      setEditingCareerIdx(null);
    } else {
      addCareerItem(itemData);
      setIsAddingCareer(false);
    }
  };

  // Achievements CRUD handlers
  const handleStartAddAchievement = () => {
    setAchievementText("");
    setIsAddingAchievement(true);
    setEditingAchievementIdx(null);
  };

  const handleStartEditAchievement = (idx: number) => {
    setAchievementText(achievements[idx]);
    setEditingAchievementIdx(idx);
    setIsAddingAchievement(false);
  };

  const handleSaveAchievement = () => {
    if (!achievementText.trim()) {
      alert("Please enter the achievement text!");
      return;
    }

    if (editingAchievementIdx !== null) {
      editAchievement(editingAchievementIdx, achievementText);
      setEditingAchievementIdx(null);
    } else {
      addAchievement(achievementText);
      setIsAddingAchievement(false);
    }
  };

  // Skills handlers
  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      const updated = [...skills, newSkill.trim()];
      updateSkills(updated);
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    const updated = skills.filter((s) => s !== skillToRemove);
    updateSkills(updated);
  };

  // Experience CRUD handlers
  const handleStartAddExperience = () => {
    setExpCompany("");
    setExpRole("");
    setExpDate("");
    setExpDescription("");
    setExpTechStack("");
    setIsAddingExperience(true);
    setEditingExperienceIdx(null);
  };

  const handleStartEditExperience = (idx: number) => {
    const exp = experiences[idx];
    setExpCompany(exp.company);
    setExpRole(exp.role);
    setExpDate(exp.date);
    setExpDescription(exp.description);
    setExpTechStack(exp.techStack);
    setEditingExperienceIdx(idx);
    setIsAddingExperience(false);
  };

  const handleSaveExperience = () => {
    if (!expCompany.trim() || !expRole.trim() || !expDate.trim() || !expDescription.trim()) {
      alert("Please fill in all required fields!");
      return;
    }
    const itemData: ExperienceItem = {
      company: expCompany,
      role: expRole,
      date: expDate,
      description: expDescription,
      techStack: expTechStack,
    };

    if (editingExperienceIdx !== null) {
      editExperienceItem(editingExperienceIdx, itemData);
      setEditingExperienceIdx(null);
    } else {
      addExperienceItem(itemData);
      setIsAddingExperience(false);
    }
  };

  // Resumes CRUD handlers
  const handleStartAddResume = () => {
    setResumeId("");
    setResumeTitle("");
    setResumeDescription("");
    setResumeFileUrl("");
    setResumeFileName("");
    setIsAddingResume(true);
    setEditingResumeIdx(null);
  };

  const handleStartEditResume = (idx: number) => {
    const r = resumes[idx];
    setResumeId(r.id);
    setResumeTitle(r.title);
    setResumeDescription(r.description);
    setResumeFileUrl(r.fileUrl);
    setResumeFileName(r.fileName);
    setEditingResumeIdx(idx);
    setIsAddingResume(false);
  };

  const handleSaveResume = () => {
    if (!resumeId.trim() || !resumeTitle.trim() || !resumeFileUrl.trim() || !resumeFileName.trim()) {
      alert("Please fill in all required fields (ID, Title, File URL, File Name)!");
      return;
    }
    const itemData: ResumeItem = {
      id: resumeId,
      title: resumeTitle,
      description: resumeDescription,
      fileUrl: resumeFileUrl,
      fileName: resumeFileName,
    };

    if (editingResumeIdx !== null) {
      editResume(editingResumeIdx, itemData);
      setEditingResumeIdx(null);
    } else {
      addResume(itemData);
      setIsAddingResume(false);
    }
  };

  if (!show) return null;

  return (
    <div
      className={`admin-modal-overlay ${show ? "show" : ""}`}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="admin-modal-container">
        <div className="admin-modal-header">
          <h2>Portfolio Administration</h2>
          <button className="admin-close-btn" onClick={handleClose}>
            &times;
          </button>
        </div>

        {!isAdmin ? (
          /* Login Form */
          <form onSubmit={handleLogin} className="admin-login-body">
            <h3>Login to Admin Dashboard</h3>
            <p style={{ opacity: 0.6, fontSize: "13px", marginBottom: "25px" }}>
              Log in to dynamically edit text, add/delete projects, education, and skills.
            </p>
            {loginError && <div className="admin-error-msg">{loginError}</div>}
            <div className="admin-form-group">
              <label>Username</label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <input
                  type={showUsername ? "text" : "password"}
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{ width: "100%", paddingRight: "40px" }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowUsername((prev) => !prev)}
                  aria-label={showUsername ? "Hide username" : "Show username"}
                  style={{
                    position: "absolute",
                    right: "10px",
                    background: "none",
                    border: "none",
                    color: "inherit",
                    opacity: 0.7,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    padding: "4px",
                  }}
                >
                  {showUsername ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
            <div className="admin-form-group">
              <label>Password</label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ width: "100%", paddingRight: "40px" }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: "10px",
                    background: "none",
                    border: "none",
                    color: "inherit",
                    opacity: 0.7,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    padding: "4px",
                  }}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>
            <button type="submit" className="admin-btn">
              Authenticate
            </button>
          </form>
        ) : (
          /* Logged In Dashboard Layout */
          <div className="admin-dashboard-layout">
            <div className="admin-sidebar">
              <button
                className={`admin-sidebar-tab ${activeTab === "general" ? "active" : ""}`}
                onClick={() => setActiveTab("general")}
              >
                General Info
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "about" ? "active" : ""}`}
                onClick={() => setActiveTab("about")}
              >
                About Me
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "experience" ? "active" : ""}`}
                onClick={() => setActiveTab("experience")}
              >
                Experience
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "projects" ? "active" : ""}`}
                onClick={() => setActiveTab("projects")}
              >
                Work & Projects
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "career" ? "active" : ""}`}
                onClick={() => setActiveTab("career")}
              >
                Education
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "achievements" ? "active" : ""}`}
                onClick={() => setActiveTab("achievements")}
              >
                Achievements
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "skills" ? "active" : ""}`}
                onClick={() => setActiveTab("skills")}
              >
                Tech Skills
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "resume" ? "active" : ""}`}
                onClick={() => setActiveTab("resume")}
              >
                Resume & CV
              </button>
              <button
                className={`admin-sidebar-tab ${activeTab === "messages" ? "active" : ""}`}
                onClick={() => setActiveTab("messages")}
                style={{ borderLeft: "2px solid var(--accentColor)" }}
              >
                Messages ({messages ? messages.length : 0})
              </button>
              <button
                style={{ marginTop: "auto", color: "#ff5f5f" }}
                className="admin-sidebar-tab"
                onClick={logout}
              >
                Logout Admin
              </button>
            </div>

            <div className="admin-content-area">
              {/* Tab 1: General Settings */}
              {activeTab === "general" && (
                <div>
                  <h3>General Profile Details</h3>
                  <div className="admin-form-group">
                    <label>Full Display Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Contact Phone Number</label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Expertise Roles (comma separated)</label>
                    <input
                      type="text"
                      value={editRoles}
                      onChange={(e) => setEditRoles(e.target.value)}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>GitHub URL</label>
                    <input
                      type="text"
                      value={editGithub}
                      onChange={(e) => setEditGithub(e.target.value)}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>LinkedIn URL</label>
                    <input
                      type="text"
                      value={editLinkedin}
                      onChange={(e) => setEditLinkedin(e.target.value)}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Instagram URL</label>
                    <input
                      type="text"
                      value={editInstagram}
                      onChange={(e) => setEditInstagram(e.target.value)}
                    />
                  </div>
                  <button onClick={handleSaveGeneral} className="admin-btn">
                    Save General Settings
                  </button>
                </div>
              )}

              {/* Tab 2: About settings */}
              {activeTab === "about" && (
                <div>
                  <h3>Edit 'About Me' Summary</h3>
                  <div className="admin-form-group">
                    <label>About Paragraph Text</label>
                    <textarea
                      rows={8}
                      value={editAbout}
                      onChange={(e) => setEditAbout(e.target.value)}
                    />
                  </div>
                  <button onClick={handleSaveAbout} className="admin-btn">
                    Save About Info
                  </button>
                </div>
              )}

              {/* Tab 7: Experience settings */}
              {activeTab === "experience" && (
                <div>
                  {isAddingExperience || editingExperienceIdx !== null ? (
                    // Add/Edit Experience Form
                    <div className="admin-form-container">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <h3 style={{ margin: 0 }}>
                          {editingExperienceIdx !== null ? "Edit Experience Item" : "Add Experience Item"}
                        </h3>
                        <button
                          onClick={() => {
                            setIsAddingExperience(false);
                            setEditingExperienceIdx(null);
                          }}
                          className="admin-btn-secondary"
                          style={{ padding: "6px 12px", fontSize: "13px" }}
                        >
                          â† Go Back
                        </button>
                      </div>
                      <div className="admin-form-group">
                        <label>Company / Organization</label>
                        <input
                          type="text"
                          value={expCompany}
                          onChange={(e) => setExpCompany(e.target.value)}
                          placeholder="e.g. Zephyr Technologies"
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Job Role / Title</label>
                        <input
                          type="text"
                          value={expRole}
                          onChange={(e) => setExpRole(e.target.value)}
                          placeholder="e.g. Full Stack Web Developer Intern"
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Dates / Duration</label>
                        <input
                          type="text"
                          value={expDate}
                          onChange={(e) => setExpDate(e.target.value)}
                          placeholder="e.g. 29 June 2026 â€“ 29 July 2026"
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Role Details (bullet points separated by newlines)</label>
                        <textarea
                          rows={6}
                          value={expDescription}
                          onChange={(e) => setExpDescription(e.target.value)}
                          placeholder="Developed responsive web applications...&#10;Built multiple PHP applications..."
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Tech Stack Used (comma-separated or list)</label>
                        <input
                          type="text"
                          value={expTechStack}
                          onChange={(e) => setExpTechStack(e.target.value)}
                          placeholder="React, Node.js, PHP"
                        />
                      </div>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button onClick={handleSaveExperience} className="admin-btn">
                          Confirm Save
                        </button>
                        <button
                          onClick={() => {
                            setIsAddingExperience(false);
                            setEditingExperienceIdx(null);
                          }}
                          className="admin-btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Experience List View
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "20px",
                        }}
                      >
                        <h3 style={{ margin: 0 }}>Manage Work Experience</h3>
                        <button
                          onClick={handleStartAddExperience}
                          className="admin-btn"
                          style={{ padding: "8px 16px" }}
                        >
                          + Add Experience
                        </button>
                      </div>
                      {experiences.map((exp, idx) => (
                        <div className="admin-item-row" key={idx}>
                          <div className="admin-item-title">
                            <h5>{exp.role}</h5>
                            <p>
                              {exp.company} | <span style={{ opacity: 0.6 }}>{exp.date}</span>
                            </p>
                          </div>
                          <div className="admin-action-btns">
                            <button
                              onClick={() => reorderExperiences(idx, idx - 1)}
                              disabled={idx === 0}
                              className="admin-mini-btn edit"
                              title="Move Up"
                            >
                              â†‘
                            </button>
                            <button
                              onClick={() => reorderExperiences(idx, idx + 1)}
                              disabled={idx === experiences.length - 1}
                              className="admin-mini-btn edit"
                              title="Move Down"
                            >
                              â†“
                            </button>
                            <button
                              onClick={() => handleStartEditExperience(idx)}
                              className="admin-mini-btn edit"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteExperienceItem(idx)}
                              className="admin-mini-btn delete"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Projects settings */}
              {activeTab === "projects" && (
                <div>
                  {isAddingProject || editingProjectIdx !== null ? (
                    // Add/Edit Project Form
                    <div className="admin-form-container">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <h3 style={{ margin: 0 }}>{editingProjectIdx !== null ? "Edit Project Details" : "Add New Project"}</h3>
                        <button
                          onClick={() => {
                            setIsAddingProject(false);
                            setEditingProjectIdx(null);
                          }}
                          className="admin-btn-secondary"
                          style={{ padding: "6px 12px", fontSize: "13px" }}
                        >
                          â† Go Back
                        </button>
                      </div>
                      <div className="admin-form-group">
                        <label>GitHub Repository URL (Auto-fill)</label>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <input
                            type="text"
                            placeholder="e.g. https://github.com/username/project"
                            value={projectGithubUrl}
                            onChange={(e) => setProjectGithubUrl(e.target.value)}
                            style={{ flex: 1 }}
                          />
                          <button
                            type="button"
                            onClick={handleAutoFillFromGithub}
                            disabled={isFetchingGithub}
                            className="admin-btn-secondary"
                            style={{ padding: "8px 14px", whiteSpace: "nowrap", fontSize: "13px" }}
                          >
                            {isFetchingGithub ? "Fetching..." : "Auto-fill"}
                          </button>
                        </div>
                        {githubAutoFillMsg && (
                          <span style={{ fontSize: "12px", opacity: 0.85, marginTop: "6px", display: "block", color: "var(--accentColor)" }}>
                            {githubAutoFillMsg}
                          </span>
                        )}
                      </div>
                      <div className="admin-form-group">
                        <label>Project Title</label>
                        <input
                          type="text"
                          value={projectTitle}
                          onChange={(e) => setProjectTitle(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Category Label</label>
                        <input
                          type="text"
                          placeholder="e.g. Frontend Development"
                          value={projectCategory}
                          onChange={(e) => setProjectCategory(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Project Description</label>
                        <textarea
                          rows={4}
                          value={projectDescription}
                          onChange={(e) => setProjectDescription(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Tools & Tech Stack Used</label>
                        <input
                          type="text"
                          placeholder="e.g. Python, Scikit-learn, React"
                          value={projectTools}
                          onChange={(e) => setProjectTools(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Project Video Path or URL (Place MP4s in /public/videos/ first)</label>
                        <input
                          type="text"
                          placeholder="e.g. /videos/my-video.mp4"
                          value={projectVideoUrl}
                          onChange={(e) => setProjectVideoUrl(e.target.value)}
                        />
                        <span style={{ fontSize: "11px", opacity: 0.5, marginTop: "4px", display: "block" }}>
                          Place your video files inside the <code>public/videos/</code> folder of your project, then enter the path above (e.g. <code>/videos/netsentinel.mp4</code>).
                        </span>
                      </div>
                      <div className="admin-form-group">
                        <label>Live Demo / Deployment URL</label>
                        <input
                          type="text"
                          placeholder="e.g. https://my-project-demo.com"
                          value={projectDemoUrl}
                          onChange={(e) => setProjectDemoUrl(e.target.value)}
                        />
                      </div>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button onClick={handleSaveProject} className="admin-btn">
                          Confirm Save
                        </button>
                        <button
                          onClick={() => {
                            setIsAddingProject(false);
                            setEditingProjectIdx(null);
                          }}
                          className="admin-btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Projects List View
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "20px",
                        }}
                      >
                        <h3 style={{ margin: 0 }}>Manage Work Projects</h3>
                        <button onClick={handleStartAddProject} className="admin-btn" style={{ padding: "8px 16px" }}>
                          + Add Project
                        </button>
                      </div>
                      {projects.map((proj, idx) => (
                        <div className="admin-item-row" key={idx}>
                          <div className="admin-item-title">
                            <h5>{proj.title}</h5>
                            <p>{proj.category}</p>
                          </div>
                          <div className="admin-action-btns">
                            <button
                              onClick={() => reorderProjects(idx, idx - 1)}
                              disabled={idx === 0}
                              className="admin-mini-btn edit"
                              title="Move Up"
                            >
                              â†‘
                            </button>
                            <button
                              onClick={() => reorderProjects(idx, idx + 1)}
                              disabled={idx === projects.length - 1}
                              className="admin-mini-btn edit"
                              title="Move Down"
                            >
                              â†“
                            </button>
                            <button onClick={() => handleStartEditProject(idx)} className="admin-mini-btn edit">
                              Edit
                            </button>
                            <button onClick={() => deleteProject(idx)} className="admin-mini-btn delete">
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 4: Career settings */}
              {activeTab === "career" && (
                <div>
                  {isAddingCareer || editingCareerIdx !== null ? (
                    // Add/Edit Career Form
                    <div className="admin-form-container">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <h3 style={{ margin: 0 }}>{editingCareerIdx !== null ? "Edit Education Entry" : "Add Education Entry"}</h3>
                        <button
                          onClick={() => {
                            setIsAddingCareer(false);
                            setEditingCareerIdx(null);
                          }}
                          className="admin-btn-secondary"
                          style={{ padding: "6px 12px", fontSize: "13px" }}
                        >
                          â† Go Back
                        </button>
                      </div>
                      <div className="admin-form-group">
                        <label>Degree / Title</label>
                        <input
                          type="text"
                          value={careerTitle}
                          onChange={(e) => setCareerTitle(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>School / Institution</label>
                        <input
                          type="text"
                          value={careerSubtitle}
                          onChange={(e) => setCareerSubtitle(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Date Range / Completion Year</label>
                        <input
                          type="text"
                          placeholder="e.g. 2020 - 2024"
                          value={careerDate}
                          onChange={(e) => setCareerDate(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Academic Description / GPA Info</label>
                        <textarea
                          rows={4}
                          value={careerDescription}
                          onChange={(e) => setCareerDescription(e.target.value)}
                        />
                      </div>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button onClick={handleSaveCareer} className="admin-btn">
                          Confirm Save
                        </button>
                        <button
                          onClick={() => {
                            setIsAddingCareer(false);
                            setEditingCareerIdx(null);
                          }}
                          className="admin-btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Career List View
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "20px",
                        }}
                      >
                        <h3 style={{ margin: 0 }}>Education Settings</h3>
                        <button onClick={handleStartAddCareer} className="admin-btn" style={{ padding: "8px 16px" }}>
                          + Add Education
                        </button>
                      </div>
                      {career.map((item, idx) => (
                        <div className="admin-item-row" key={idx}>
                          <div className="admin-item-title">
                            <h5>{item.title}</h5>
                            <p>{item.subtitle} | {item.date}</p>
                          </div>
                          <div className="admin-action-btns">
                            <button
                              onClick={() => reorderCareer(idx, idx - 1)}
                              disabled={idx === 0}
                              className="admin-mini-btn edit"
                              title="Move Up"
                            >
                              â†‘
                            </button>
                            <button
                              onClick={() => reorderCareer(idx, idx + 1)}
                              disabled={idx === career.length - 1}
                              className="admin-mini-btn edit"
                              title="Move Down"
                            >
                              â†“
                            </button>
                            <button onClick={() => handleStartEditCareer(idx)} className="admin-mini-btn edit">
                              Edit
                            </button>
                            <button onClick={() => deleteCareerItem(idx)} className="admin-mini-btn delete">
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 5: Achievements settings */}
              {activeTab === "achievements" && (
                <div>
                  {isAddingAchievement || editingAchievementIdx !== null ? (
                    // Add/Edit Achievement Form
                    <div className="admin-form-container">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <h3 style={{ margin: 0 }}>{editingAchievementIdx !== null ? "Edit Key Achievement" : "Add Achievement Item"}</h3>
                        <button
                          onClick={() => {
                            setIsAddingAchievement(false);
                            setEditingAchievementIdx(null);
                          }}
                          className="admin-btn-secondary"
                          style={{ padding: "6px 12px", fontSize: "13px" }}
                        >
                          â† Go Back
                        </button>
                      </div>
                      <div className="admin-form-group">
                        <label>Upload Achievement Image (Auto-fill)</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAchievementImageUpload}
                        />
                        {achievementAutoFillMsg && (
                          <span style={{ fontSize: "12px", opacity: 0.85, marginTop: "6px", display: "block", color: "var(--accentColor)" }}>
                            {achievementAutoFillMsg}
                          </span>
                        )}
                        {achievementImagePreview && (
                          <img
                            src={achievementImagePreview}
                            alt="Achievement preview"
                            style={{
                              marginTop: "10px",
                              maxHeight: "140px",
                              maxWidth: "100%",
                              borderRadius: "8px",
                              objectFit: "contain",
                              border: "1px solid rgba(194, 164, 255, 0.2)",
                            }}
                          />
                        )}
                      </div>
                      <div className="admin-form-group">
                        <label>Achievement Description</label>
                        <textarea
                          rows={4}
                          value={achievementText}
                          onChange={(e) => setAchievementText(e.target.value)}
                          placeholder="e.g. Secured 3rd Place in Cybersiege 2026..."
                        />
                      </div>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button onClick={handleSaveAchievement} className="admin-btn">
                          Confirm Save
                        </button>
                        <button
                          onClick={() => {
                            setIsAddingAchievement(false);
                            setEditingAchievementIdx(null);
                          }}
                          className="admin-btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Achievements List View
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "20px",
                        }}
                      >
                        <h3 style={{ margin: 0 }}>Key Achievements</h3>
                        <button onClick={handleStartAddAchievement} className="admin-btn" style={{ padding: "8px 16px" }}>
                          + Add Achievement
                        </button>
                      </div>
                      {achievements.map((item, idx) => (
                        <div className="admin-item-row" key={idx}>
                          <div className="admin-item-title" style={{ maxWidth: "75%" }}>
                            <p style={{ color: "#fff", fontSize: "14px", lineHeight: "1.5" }}>{item}</p>
                          </div>
                          <div className="admin-action-btns">
                            <button
                              onClick={() => reorderAchievements(idx, idx - 1)}
                              disabled={idx === 0}
                              className="admin-mini-btn edit"
                              title="Move Up"
                            >
                              â†‘
                            </button>
                            <button
                              onClick={() => reorderAchievements(idx, idx + 1)}
                              disabled={idx === achievements.length - 1}
                              className="admin-mini-btn edit"
                              title="Move Down"
                            >
                              â†“
                            </button>
                            <button onClick={() => handleStartEditAchievement(idx)} className="admin-mini-btn edit">
                              Edit
                            </button>
                            <button onClick={() => deleteAchievement(idx)} className="admin-mini-btn delete">
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 6: Skills settings */}
              {activeTab === "skills" && (
                <div>
                  <h3>Interactive Skills Balls</h3>
                  <p style={{ opacity: 0.6, fontSize: "13px", marginBottom: "20px" }}>
                    Add or remove skills. The 3D bouncing balls in the viewport will dynamically sync with these values in real-time.
                  </p>
                  <div className="admin-skills-edit-container">
                    {skills.map((skill, idx) => (
                      <div className="admin-skill-pill-editable" key={idx}>
                        <span>{skill}</span>
                        <button className="admin-remove-skill-btn" onClick={() => handleRemoveSkill(skill)}>
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddSkill} className="admin-add-skill-form">
                    <input
                      type="text"
                      placeholder="Add a skill name..."
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                    />
                    <button type="submit" className="admin-btn" style={{ padding: "8px 16px" }}>
                      Add
                    </button>
                  </form>
                </div>
              )}

              {/* Tab 9: Resumes settings */}
              {activeTab === "resume" && (
                <div>
                  {isAddingResume || editingResumeIdx !== null ? (
                    <div className="admin-form-container">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                        <h3 style={{ margin: 0 }}>{editingResumeIdx !== null ? "Edit Resume" : "Add Resume"}</h3>
                        <button
                          onClick={() => {
                            setIsAddingResume(false);
                            setEditingResumeIdx(null);
                          }}
                          className="admin-btn-secondary"
                          style={{ padding: "6px 12px", fontSize: "13px" }}
                        >
                          â† Go Back
                        </button>
                      </div>
                      <div className="admin-form-group">
                        <label>ID (e.g. 1Page)</label>
                        <input
                          type="text"
                          value={resumeId}
                          onChange={(e) => setResumeId(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Title</label>
                        <input
                          type="text"
                          value={resumeTitle}
                          onChange={(e) => setResumeTitle(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>Description</label>
                        <textarea
                          rows={3}
                          value={resumeDescription}
                          onChange={(e) => setResumeDescription(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>File URL (e.g. /Nageshwar_Resume_1Page.pdf)</label>
                        <input
                          type="text"
                          value={resumeFileUrl}
                          onChange={(e) => setResumeFileUrl(e.target.value)}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label>File Name for Download (e.g. Nageshwar_Resume_1Page.pdf)</label>
                        <input
                          type="text"
                          value={resumeFileName}
                          onChange={(e) => setResumeFileName(e.target.value)}
                        />
                      </div>
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button onClick={handleSaveResume} className="admin-btn">
                          Confirm Save
                        </button>
                        <button
                          onClick={() => {
                            setIsAddingResume(false);
                            setEditingResumeIdx(null);
                          }}
                          className="admin-btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "20px",
                        }}
                      >
                        <h3 style={{ margin: 0 }}>Manage Resumes</h3>
                        <button onClick={handleStartAddResume} className="admin-btn" style={{ padding: "8px 16px" }}>
                          + Add Resume
                        </button>
                      </div>
                      {resumes.map((resume, idx) => (
                        <div className="admin-item-row" key={idx}>
                          <div className="admin-item-title">
                            <h5>{resume.title}</h5>
                            <p>{resume.fileName}</p>
                          </div>
                          <div className="admin-action-btns">
                            <button onClick={() => handleStartEditResume(idx)} className="admin-mini-btn edit">
                              Edit
                            </button>
                            <button onClick={() => deleteResume(idx)} className="admin-mini-btn delete">
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 8: Messages settings */}
              {activeTab === "resume" && (
                <div>
                  <h3 style={{ marginTop: 0 }}>Manage Resume & CV</h3>
                  <p style={{ opacity: 0.65, fontSize: "13px", marginBottom: "20px" }}>
                    Upload PDF files from your laptop. Changes update the Resume section on your website immediately.
                  </p>
                  {resumeUploadMsg && (
                    <div style={{ color: "var(--accentColor)", fontSize: "13px", marginBottom: "15px" }}>
                      {resumeUploadMsg}
                    </div>
                  )}

                  <div className="admin-form-group" style={{ maxWidth: "100%", marginBottom: "25px" }}>
                    <label>1-Page Resume (PDF)</label>
                    <p style={{ fontSize: "12px", opacity: 0.7, margin: "0 0 8px 0" }}>
                      Current file: <strong>{resume1PageName}</strong>
                    </p>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              updateResume1Page(reader.result, file.name);
                              setResumeUploadMsg(`Updated 1-Page Resume to "${file.name}"!`);
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                      <button
                        type="button"
                        className="admin-btn-secondary"
                        style={{ padding: "8px 14px", fontSize: "12px" }}
                        onClick={() => {
                          updateResume1Page("/Nageshwar_Resume_1Page.pdf", "Nageshwar_Resume_1Page.pdf");
                          setResumeUploadMsg("Reset 1-Page Resume to default.");
                        }}
                      >
                        Reset Default
                      </button>
                    </div>
                  </div>

                  <div className="admin-form-group" style={{ maxWidth: "100%" }}>
                    <label>2-Page Resume / CV (PDF)</label>
                    <p style={{ fontSize: "12px", opacity: 0.7, margin: "0 0 8px 0" }}>
                      Current file: <strong>{resume2PageName}</strong>
                    </p>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              updateResume2Page(reader.result, file.name);
                              setResumeUploadMsg(`Updated CV / 2-Page Resume to "${file.name}"!`);
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                      <button
                        type="button"
                        className="admin-btn-secondary"
                        style={{ padding: "8px 14px", fontSize: "12px" }}
                        onClick={() => {
                          updateResume2Page("/Nageshwar_Resume_2Page.pdf", "Nageshwar_Resume_2Page.pdf");
                          setResumeUploadMsg("Reset CV / 2-Page Resume to default.");
                        }}
                      >
                        Reset Default
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "messages" && (
                <div>
                  <h3>Messages Received ({messages ? messages.length : 0})</h3>
                  <p style={{ opacity: 0.6, fontSize: "13px", marginBottom: "20px" }}>
                    Queries submitted by visitors through the contact form.
                  </p>

                  {!messages || messages.length === 0 ? (
                    <div style={{ padding: "40px 0", textAlign: "center", opacity: 0.5, border: "1px dashed rgba(255, 255, 255, 0.15)", borderRadius: "12px" }}>
                      No messages received yet.
                    </div>
                  ) : (
                    <div className="admin-messages-list" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                      {messages.map((msg, idx) => (
                        <div className="admin-message-card" key={idx} style={{ background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(194, 164, 255, 0.12)", borderRadius: "12px", padding: "18px" }}>
                          <div className="admin-message-header" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", borderBottom: "1px solid rgba(255, 255, 255, 0.05)", paddingBottom: "10px", marginBottom: "12px" }}>
                            <div>
                              <strong style={{ color: "#fff", fontSize: "15px" }}>{msg.name}</strong>
                              <span style={{ margin: "0 8px", opacity: 0.4 }}>|</span>
                              <a href={`mailto:${msg.email}`} style={{ color: "var(--accentColor)", textDecoration: "none", fontSize: "14px" }}>
                                {msg.email}
                              </a>
                            </div>
                            <span style={{ opacity: 0.5, fontSize: "12px" }}>{msg.timestamp}</span>
                          </div>
                          <p style={{ color: "#eae5ec", fontSize: "14px", lineHeight: "1.6", margin: 0, whiteSpace: "pre-wrap" }}>
                            {msg.query}
                          </p>
                          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "12px" }}>
                            <button
                              onClick={() => {
                                if (window.confirm("Are you sure you want to delete this message?")) {
                                  deleteMessage(idx);
                                }
                              }}
                              className="admin-mini-btn delete"
                              style={{ padding: "6px 12px", fontSize: "12px" }}
                            >
                              Delete Message
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
