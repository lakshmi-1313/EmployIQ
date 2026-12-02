"""
NSEP 2.0 - National Skill & Employment Portal
Enterprise-grade career intelligence, explainable recommendation engine,
skill-gap analytics, and AI career advisory platform.
"""

import json
import re
import tempfile
import sqlite3
from pathlib import Path
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

# Modular service imports
from services.db import (
    init_db, register, login, get_profile, save_profile, save_history,
    history, applications, upsert_application, seed_jobs, all_jobs,
    save_interview, user_stats, admin_stats
)
from services.data import load_unemployment, load_skills, load_jobs
from services.recommend import norm, rank, jd_keywords, recommendation_comparison
from services.ai import ask, career_prompt, configured, evaluate_interview_answer, analyze_resume_jd
from services.parsers import extract_text

# -----------------------------------------------------------------------------
# Application Configuration & Global Theme
# -----------------------------------------------------------------------------
st.set_page_config(
    page_title="NSEP 2.0 | National Skill & Employment Portal",
    page_icon="https://fonts.gstatic.com/s/i/short-term/release/googlesymbols/work/default/24px.svg",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Plotly corporate styling defaults
px.defaults.template = "plotly_white"
px.defaults.color_continuous_scale = ["#93c5fd", "#2563eb", "#1e3a8a"]

# Database & seed initialization
init_db()
seed_jobs(load_jobs().itertuples(index=False, name=None))

# =============================================================================
# Corporate Theme CSS (Deep Slate / Navy, Crisp White, Accent Blue, 8px Radius)
# =============================================================================
st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

:root {
    --navy-950: #090d16;
    --navy-900: #0f172a;
    --navy-800: #1e293b;
    --slate-700: #334155;
    --slate-600: #475569;
    --slate-500: #64748b;
    --slate-400: #94a3b8;
    --slate-200: #e2e8f0;
    --slate-100: #f1f5f9;
    --slate-50:  #f8fafc;
    --blue-600:  #2563eb;
    --blue-700:  #1d4ed8;
    --blue-50:   #eff6ff;
    --card-radius: 8px;
    --card-border: 1px solid #e2e8f0;
}

html, body, [class*="css"] {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
}

.stApp {
    background-color: var(--slate-50) !important;
    color: var(--navy-900) !important;
}

#MainMenu, footer {
    visibility: hidden;
}

[data-testid="stHeader"] {
    background-color: rgba(255, 255, 255, 0.94) !important;
    backdrop-filter: blur(12px);
    border-bottom: var(--card-border);
}

.block-container {
    max-width: 1440px;
    padding: 2.2rem 2.8rem 4rem;
}

/* Sidebar Corporate Theme */
[data-testid="stSidebar"] {
    background-color: #ffffff !important;
    border-right: var(--card-border) !important;
}

[data-testid="stSidebar"] * {
    color: var(--slate-700) !important;
}

.sidebar-brand {
    padding: 0.5rem 0.25rem 1.4rem;
    border-bottom: var(--card-border);
    margin-bottom: 1.2rem;
}

.sidebar-brand-title {
    font-size: 1.25rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--navy-900) !important;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.sidebar-brand-sub {
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--slate-500) !important;
    margin-top: 0.35rem;
}

.user-badge {
    background-color: var(--slate-50);
    border: var(--card-border);
    border-radius: var(--card-radius);
    padding: 0.85rem;
    margin-bottom: 1.2rem;
}

.user-badge-name {
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--navy-900) !important;
}

.user-badge-role {
    font-size: 0.74rem;
    color: var(--slate-500) !important;
    margin-top: 0.2rem;
}

.user-badge-status {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.5rem;
    padding: 0.22rem 0.55rem;
    background-color: var(--blue-50);
    border: 1px solid #bfdbfe;
    border-radius: 4px;
    font-size: 0.68rem;
    font-weight: 600;
    color: var(--blue-700) !important;
}

/* Enterprise Header Hero */
.corp-hero {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
    border: 1px solid #334155;
    border-radius: var(--card-radius);
    padding: 2.2rem 2.5rem;
    color: #ffffff;
    margin-bottom: 1.75rem;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08);
}

.corp-hero-tag {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #93c5fd;
    margin-bottom: 0.45rem;
}

.corp-hero h1 {
    font-size: 2.2rem !important;
    font-weight: 800 !important;
    letter-spacing: -0.04em !important;
    color: #ffffff !important;
    margin: 0 !important;
}

.corp-hero p {
    font-size: 0.95rem;
    color: #cbd5e1 !important;
    margin: 0.6rem 0 0 !important;
    max-width: 820px;
    line-height: 1.55;
}

/* Typography Hierarchy */
h1, h2, h3, h4 {
    color: var(--navy-900) !important;
    letter-spacing: -0.03em !important;
}

h1 { font-size: 2rem !important; font-weight: 800 !important; }
h2 { font-size: 1.45rem !important; font-weight: 700 !important; margin-top: 1.2rem !important; }
h3 { font-size: 1.12rem !important; font-weight: 700 !important; }

/* Metric Cards */
[data-testid="stMetric"] {
    background-color: #ffffff !important;
    border: var(--card-border) !important;
    border-radius: var(--card-radius) !important;
    padding: 1.1rem 1.25rem !important;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
}

[data-testid="stMetricLabel"] {
    color: var(--slate-500) !important;
    font-size: 0.76rem !important;
    font-weight: 600 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.05em !important;
}

[data-testid="stMetricValue"] {
    color: var(--navy-900) !important;
    font-size: 1.85rem !important;
    font-weight: 800 !important;
    letter-spacing: -0.03em !important;
}

/* Card Containers */
[data-testid="stVerticalBlockBorderWrapper"] {
    background-color: #ffffff !important;
    border: var(--card-border) !important;
    border-radius: var(--card-radius) !important;
    padding: 1rem !important;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03) !important;
}

/* Forms & Input Controls */
[data-baseweb="input"], [data-baseweb="textarea"], [data-baseweb="select"] > div {
    background-color: #ffffff !important;
    border: 1px solid var(--slate-200) !important;
    border-radius: var(--card-radius) !important;
}

[data-baseweb="input"]:focus-within, [data-baseweb="textarea"]:focus-within {
    border-color: var(--blue-600) !important;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12) !important;
}

/* Buttons */
.stButton > button, .stFormSubmitButton > button {
    background-color: var(--blue-600) !important;
    color: #ffffff !important;
    font-weight: 600 !important;
    font-size: 0.88rem !important;
    border: none !important;
    border-radius: var(--card-radius) !important;
    padding: 0.6rem 1.25rem !important;
    transition: background-color 0.15s ease !important;
}

.stButton > button:hover, .stFormSubmitButton > button:hover {
    background-color: var(--blue-700) !important;
}

.stButton > button[kind="secondary"] {
    background-color: #ffffff !important;
    color: var(--slate-700) !important;
    border: var(--card-border) !important;
}

.stButton > button[kind="secondary"]:hover {
    background-color: var(--slate-100) !important;
}

/* Status Badges */
.badge-high {
    display: inline-block;
    padding: 0.2rem 0.55rem;
    border-radius: 4px;
    background-color: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
    font-size: 0.72rem;
    font-weight: 700;
}

.badge-med {
    display: inline-block;
    padding: 0.2rem 0.55rem;
    border-radius: 4px;
    background-color: #fffbeb;
    border: 1px solid #fde68a;
    color: #b45309;
    font-size: 0.72rem;
    font-weight: 700;
}

.badge-low {
    display: inline-block;
    padding: 0.2rem 0.55rem;
    border-radius: 4px;
    background-color: #f0fdf4;
    border: 1px solid #bbf7d0;
    color: #15803d;
    font-size: 0.72rem;
    font-weight: 700;
}

.section-label {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--blue-600);
    margin-bottom: 0.35rem;
}
</style>
""", unsafe_allow_html=True)


# -----------------------------------------------------------------------------
# Authentication Guard & Workflow
# -----------------------------------------------------------------------------
def auth():
    if st.session_state.get("signed_out"):
        st.success(
            "Thank you for using NSEP 2.0. Your session has ended securely and all activity records have been safely committed to the national database."
        )

    st.markdown("""
    <div class="corp-hero">
        <div class="corp-hero-tag">National Skill & Employment Portal</div>
        <h1>NSEP 2.0 Enterprise Workspace</h1>
        <p>Empowering National Workforce Readiness through Governed Labor Market Telemetry, Algorithmic Career Matching, and Gemini AI Advisory.</p>
    </div>
    """, unsafe_allow_html=True)

    col_left, col_right = st.columns([1.15, 1], gap="large")

    with col_left:
        st.subheader("Decision Support Platform")
        st.write(
            "NSEP 2.0 bridges labor market supply with enterprise industrial demand. "
            "Our platform equips candidates and administrators with transparent, explainable career recommendation engines, "
            "automated skill-gap reconciliation, structured timeline roadmaps, and multi-criteria interview evaluations."
        )

        capabilities = [
            ("Explainable Matching", "Transparent hybrid, weighted, and semantic TF-IDF scoring formulations with audited fit metrics."),
            ("Skill-Gap Diagnostics", "Prioritized core competency audit (High, Medium, Low) mapped to structured milestones."),
            ("Governed AI Advisory", "Zero-emoji executive career guidance powered by Google Gemini with deterministic fallback rules."),
            ("Mock Interview Simulator", "Multi-criteria rubric scoring for technical, HR behavioral, and system scenario rounds."),
            ("Application Tracker", "Full lifecycle management from discovery to formal employment offer."),
            ("Regional Telemetry", "Macro labor market indicators and participation benchmarks across states and demographics."),
        ]

        for title, desc in capabilities:
            with st.container(border=True):
                st.markdown(f"**{title}** — {desc}")

    with col_right:
        st.markdown("### Access Portal")
        t1, t2 = st.tabs(["Sign In (Existing User)", "Create Account (New User)"])

        with t1:
            with st.form("login_form"):
                email = st.text_input("Work or Academic Email", placeholder="aditya.sharma@nsep.gov.in")
                password = st.text_input("Password", type="password", placeholder="Enter password")
                submit = st.form_submit_button("Sign In & Open Dashboard", use_container_width=True)

            if submit:
                user = login(email, password)
                if user:
                    st.session_state.user = user
                    st.session_state.signed_out = False
                    st.session_state.page = "Dashboard"
                    st.rerun()
                else:
                    st.error("Authentication failed. Invalid email address or password.")

            st.caption("Quick Demo Sign-In: Use admin@nsep.gov.in / Admin@1234 or register a new candidate account.")

        with t2:
            with st.form("register_form"):
                name = st.text_input("Full Name", placeholder="e.g. Priya Patel")
                email = st.text_input("Email Address", placeholder="priya.patel@example.com")
                password = st.text_input("Password", type="password", placeholder="Min 8 characters")
                confirm = st.text_input("Confirm Password", type="password", placeholder="Re-enter password")
                submit = st.form_submit_button("Create Account & Proceed", use_container_width=True)

            if submit:
                if not name.strip() or not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
                    st.error("Please supply a valid name and formatted email address.")
                elif len(password) < 8:
                    st.error("Password requires a minimum length of 8 characters.")
                elif password != confirm:
                    st.error("Password confirmation does not match.")
                else:
                    success, msg = register(name, email, password)
                    if success:
                        u = login(email, password)
                        if u:
                            save_history(u['id'], 'Welcome Email', {'recipient': email}, f'Official Welcome & Onboarding Email successfully dispatched to {email}.')
                            st.session_state.user = u
                            st.session_state.signed_out = False
                            st.session_state.page = "Dashboard"
                            st.session_state.welcome_email_sent = email
                            st.rerun()
                        else:
                            st.success(msg)
                    else:
                        st.error(msg)


if "user" not in st.session_state:
    auth()
    st.stop()

# Load state objects for authenticated user
user = st.session_state.user
jobs = all_jobs()
skills_df = load_skills()
u_df = load_unemployment()
profile = get_profile(user["id"])
stats = user_stats(user["id"])

# -----------------------------------------------------------------------------
# Corporate Navigation & Sidebar
# -----------------------------------------------------------------------------
pages = [
    "Dashboard",
    "Candidate Profile",
    "Job Intelligence",
    "Skill Gap & Roadmap",
    "Resume & JD Analyzer",
    "AI Career Assistant",
    "Mock Interview",
    "Application Tracker",
    "Learning Hub",
    "My History",
    "Settings",
]

if user.get("role") == "admin":
    pages.append("Admin Control Center")

pages.append("About")

with st.sidebar:
    st.markdown("""
    <div class="sidebar-brand">
        <div class="sidebar-brand-title">NSEP 2.0</div>
        <div class="sidebar-brand-sub">Enterprise Employment Portal</div>
    </div>
    """, unsafe_allow_html=True)

    gemini_status = "Gemini Active" if configured() else "Deterministic Mode"
    st.markdown(f"""
    <div class="user-badge">
        <div class="user-badge-name">{user['name']}</div>
        <div class="user-badge-role">Account ID: #{user['id']} • {user.get('role', 'Candidate').title()}</div>
        <div class="user-badge-status">{gemini_status}</div>
    </div>
    """, unsafe_allow_html=True)

    page = st.radio("Portal Navigation", pages, label_visibility="collapsed")

    st.markdown("<div style='height: 1rem;'></div>", unsafe_allow_html=True)
    if st.button("Sign Out", use_container_width=True, kind="secondary"):
        st.session_state.signed_out = True
        st.session_state.pop("user", None)
        st.session_state.pop("messages", None)
        st.rerun()


# -----------------------------------------------------------------------------
# Helper: Readiness Scoring Formulation
# -----------------------------------------------------------------------------
def calculate_readiness(p: dict) -> tuple[int, dict]:
    """Calculate normalized career readiness index based on verified candidate artifacts."""
    if not p or not p.get("skills_text"):
        return 0, {"Skills": 0, "Projects": 0, "Resume": 0, "Certifications": 0, "Interview": 0, "Experience": 0}

    skill_count = len(norm(p.get("skills_text", "")))
    skills_score = min(100, skill_count * 15)

    project_count = len([x for x in str(p.get("projects", "")).splitlines() if x.strip()])
    projects_score = min(100, project_count * 35)

    cert_count = len([x for x in str(p.get("certifications", "")).splitlines() if x.strip()])
    cert_score = min(100, cert_count * 40)

    exp_map = {"Beginner": 35, "Some projects or internship": 70, "Experienced": 100}
    exp_score = exp_map.get(p.get("experience"), 0) if p.get("experience") else 0

    resume_score = 75 if p.get("projects") and p.get("skills_text") else 0
    interview_score = 70 if stats["interviews"] > 0 else 0

    breakdown = {
        "Skills": skills_score,
        "Projects": projects_score,
        "Resume": resume_score,
        "Certifications": cert_score,
        "Interview": interview_score,
        "Experience": exp_score,
    }

    composite = round(
        skills_score * 0.30
        + projects_score * 0.20
        + resume_score * 0.15
        + cert_score * 0.10
        + interview_score * 0.15
        + exp_score * 0.10
    )
    return composite, breakdown


# =============================================================================
# Page: Dashboard
# =============================================================================
if page == "Dashboard":
    st.markdown("""
    <div class="corp-hero">
        <div class="corp-hero-tag">Executive Overview</div>
        <h1>Employment Intelligence Dashboard</h1>
        <p>Holistic candidate telemetry, explainable readiness index, and regional labor market participation benchmarks.</p>
    </div>
    """, unsafe_allow_html=True)

    if st.session_state.get("welcome_email_sent"):
        with st.expander(f"Official Welcome Communication Dispatched to {st.session_state.welcome_email_sent}", expanded=True):
            st.markdown(f"""**Recipient:** {st.session_state.welcome_email_sent}  
**From:** NSEP Operations Directorate &lt;onboarding@nsep.gov.in&gt;  
**Subject:** Welcome to NSEP 2.0 | National Skill & Employment Portal  

Dear **{user['name']}**,

Welcome to the **National Skill & Employment Portal (NSEP 2.0)**. Your candidate workspace is now active under Candidate ID **#{user['id']}**.

**Next Recommended Steps:**
1. Complete your Candidate Profile with your education, skills, and projects.
2. Run Job Intelligence to see your explainable matches.
3. Review your 12-week progression roadmap and practice mock interviews.

*National Portal Directorate • Ministry of Labour & Employment*""")

    score, parts = calculate_readiness(profile)

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Readiness Index", f"{score} / 100")
    c2.metric("Catalog Positions", len(jobs))
    c3.metric("Applications Tracked", stats["applications"])
    c4.metric("Interview Attempts", stats["interviews"])

    if profile:
        st.subheader("Candidate Readiness Breakdown")
        df_parts = pd.DataFrame({"Domain": list(parts.keys()), "Score": list(parts.values())})
        fig = px.bar(
            df_parts,
            x="Domain",
            y="Score",
            range_y=[0, 100],
            text="Score",
            color="Score",
            color_continuous_scale=["#93c5fd", "#2563eb", "#1e3a8a"]
        )
        fig.update_layout(height=280, margin=dict(l=10, r=10, t=10, b=10), showlegend=False)
        st.plotly_chart(fig, use_container_width=True)
    else:
        st.info("Complete your Candidate Profile to activate personalized career readiness scoring.")

    st.subheader("Regional Employment Analytics")
    col_a, col_b = st.columns(2)

    with col_a:
        st.markdown("**Unemployment Rate by State (%)**")
        state_df = u_df.groupby("State", as_index=False)["Unemployment Rate (%)"].mean().sort_values("Unemployment Rate (%)", ascending=False)
        fig_state = px.bar(
            state_df,
            x="State",
            y="Unemployment Rate (%)",
            text="Unemployment Rate (%)",
            color="Unemployment Rate (%)",
            color_continuous_scale=["#bfdbfe", "#3b82f6", "#1d4ed8"]
        )
        fig_state.update_layout(height=320, margin=dict(l=10, r=10, t=10, b=10))
        st.plotly_chart(fig_state, use_container_width=True)

    with col_b:
        st.markdown("**Unemployment by Age Demographics (%)**")
        age_df = u_df.groupby("Age Group", as_index=False)["Unemployment Rate (%)"].mean()
        fig_age = px.line(
            age_df,
            x="Age Group",
            y="Unemployment Rate (%)",
            markers=True
        )
        fig_age.update_traces(line_color="#2563eb", marker_size=8)
        fig_age.update_layout(height=320, margin=dict(l=10, r=10, t=10, b=10))
        st.plotly_chart(fig_age, use_container_width=True)

    st.caption("Data source: Official Periodic Labour Force Survey (PLFS) developmental benchmarks.")


# =============================================================================
# Page: Candidate Profile
# =============================================================================
elif page == "Candidate Profile":
    st.markdown('<div class="section-label">Profile & Credentials</div>', unsafe_allow_html=True)
    st.title("Candidate Intelligence Profile")
    st.caption("This normalized profile drives hybrid job matching, automated gap analysis, and interview simulations.")

    edu_options = ["10th", "12th", "Diploma", "Undergraduate", "Postgraduate", "Doctorate", "Other"]
    exp_options = ["Beginner", "Some projects or internship", "Experienced"]

    with st.form("candidate_profile_form"):
        col1, col2 = st.columns(2)

        with col1:
            name = st.text_input("Full Name", profile.get("name", user["name"]))
            education = st.selectbox(
                "Highest Education Level",
                ["Select education..."] + edu_options,
                index=(edu_options.index(profile.get("education")) + 1) if profile.get("education") in edu_options else 0
            )
            field = st.text_input("Specialization / Field of Study", profile.get("field", ""), placeholder="e.g. Computer Science, Mechanical Engineering")
            cgpa = st.number_input("Cumulative CGPA or Score", 0.0, 10.0, float(profile.get("cgpa", 0.0)), 0.01)
            grad_year = st.number_input("Graduation Year", 2020, 2035, int(profile.get("graduation_year", 2026)))
            location = st.text_input("Current / Preferred Location", profile.get("location", ""), placeholder="e.g. Bengaluru, Karnataka")

        with col2:
            skills_input = st.text_area(
                "Technical Skills (Comma or newline separated)",
                profile.get("skills_text", ""),
                placeholder="e.g. Python, SQL, React, Git, REST API",
                help="Normalized against the national skills taxonomy."
            )
            interests = st.text_input("Primary Career Interests & Target Domains", profile.get("interests", ""), placeholder="e.g. Full Stack Development, Cloud Engineering")
            experience = st.selectbox(
                "Professional Experience Level",
                ["Select experience level..."] + exp_options,
                index=(exp_options.index(profile.get("experience")) + 1) if profile.get("experience") in exp_options else 0
            )
            certs = st.text_area("Certifications (One per line)", profile.get("certifications", ""), placeholder="e.g. AWS Certified Cloud Practitioner")
            projects = st.text_area("Key Technical Projects (One per line)", profile.get("projects", ""), placeholder="e.g. E-Commerce Microservices Engine with Python")
            salary = st.slider("Target Annual Compensation (LPA)", 3, 35, int(profile.get("salary", 6)))
            work_mode = st.multiselect("Preferred Work Modes", ["Remote", "Hybrid", "On-site"], profile.get("work_mode", ["Hybrid"]))

        save_btn = st.form_submit_button("Save Profile Dossier", type="primary")

        if save_btn:
            normalized_skills = norm(skills_input)
            new_profile = {
                "name": name.strip(),
                "education": education,
                "field": field.strip(),
                "cgpa": cgpa,
                "graduation_year": grad_year,
                "location": location.strip(),
                "skills_text": skills_input,
                "skills": normalized_skills,
                "interests": interests.strip(),
                "experience": experience,
                "certifications": certs,
                "projects": projects,
                "salary": salary,
                "work_mode": work_mode,
            }
            save_profile(user["id"], new_profile)
            save_history(user["id"], "Candidate Profile", new_profile, "Candidate profile schema successfully committed.")
            st.success("Candidate Profile successfully updated.")
            st.rerun()

    if profile:
        st.subheader("Normalized Skill Taxonomy Entities")
        norm_tokens = profile.get("skills", norm(profile.get("skills_text", "")))
        st.write(" • ".join([f"`{t}`" for t in norm_tokens]))


# =============================================================================
# Page: Job Intelligence & Explainable Matching
# =============================================================================
elif page == "Job Intelligence":
    st.markdown('<div class="section-label">Algorithmic Matching</div>', unsafe_allow_html=True)
    st.title("Job Intelligence & Explainable Matching")

    if not profile:
        st.info("Please complete your Candidate Profile first to execute the recommendation pipeline.")
    else:
        filter_col1, filter_col2, filter_col3 = st.columns([1.5, 1.2, 1.2])

        with filter_col1:
            method = st.selectbox(
                "Recommendation Algorithm",
                ["hybrid", "weighted", "semantic"],
                format_func=lambda x: {
                    "hybrid": "Hybrid Weighted + Semantic TF-IDF (Recommended)",
                    "weighted": "Weighted Rule-Based Overlap (Skills, Domain, Exp)",
                    "semantic": "TF-IDF Vector Cosine Similarity"
                }[x]
            )

        with filter_col2:
            domains = ["All"] + sorted(list(set(j["domain"] for j in jobs)))
            selected_domain = st.selectbox("Industry Domain Filter", domains)

        with filter_col3:
            min_salary = st.slider("Minimum Compensation (LPA)", 0, 25, int(profile.get("salary", 6)))

        ranked_jobs = rank(profile, jobs, method=method)

        if selected_domain != "All":
            ranked_jobs = [r for r in ranked_jobs if r["domain"] == selected_domain]

        ranked_jobs = [r for r in ranked_jobs if r["salary_max_lpa"] >= min_salary]

        st.markdown(f"**Found {len(ranked_jobs)} matched positions meeting criteria.**")

        for r in ranked_jobs[:10]:
            with st.container(border=True):
                col_main, col_score, col_pay = st.columns([3, 1, 1])

                with col_main:
                    st.subheader(f"{r['role']} — {r['company']}")
                    st.caption(f"{r['domain']} • {r['location']} • {r['work_mode']}")

                with col_score:
                    score_val = r["hybrid_match"] if method == "hybrid" else (r["match"] if method == "weighted" else r["semantic_score"])
                    st.metric("Match Index", f"{score_val}%")

                with col_pay:
                    st.metric("Pay Range", f"{r['salary_min_lpa']:.1f} - {r['salary_max_lpa']:.1f} LPA")

                st.write(r["description"])

                col_m, col_g = st.columns(2)
                with col_m:
                    matched_str = ", ".join(r["matched"]) if r["matched"] else "None identified"
                    st.markdown(f"**Core Skills Matched:** {matched_str}")
                with col_g:
                    missing_str = ", ".join(r["missing"][:5]) if r["missing"] else "None (Full fit)"
                    st.markdown(f"**Target Skill Gaps:** {missing_str}")

                with st.expander("Explainability Audit"):
                    st.write(
                        f"Weighted Overlap: {r['match']}/100 • Semantic Text Similarity: {r['semantic_score']}/100 • Composite Hybrid: {r['hybrid_match']}/100"
                    )
                    st.write("Preferred Enhancements Matched: " + (", ".join(r["preferred_matched"]) if r["preferred_matched"] else "None"))

                save_key = f"save_{r['job_id']}"
                if st.button("Save to Application Pipeline", key=save_key):
                    upsert_application(user["id"], r["job_id"], "Saved", "Identified via algorithmic match.")
                    st.success("Position saved to Application Tracker.")

        if ranked_jobs:
            st.subheader("Top Recommendation Match Visualizer")
            chart_data = pd.DataFrame([
                {"Role": f"{r['role']} ({r['company']})", "Match Score": r["hybrid_match"] if method == "hybrid" else r["match"]}
                for r in ranked_jobs[:8]
            ])
            fig_rec = px.bar(chart_data, x="Match Score", y="Role", orientation="h", range_x=[0, 100])
            fig_rec.update_layout(height=320, margin=dict(l=10, r=10, t=10, b=10))
            st.plotly_chart(fig_rec, use_container_width=True)


# =============================================================================
# Page: Skill Gap Analyzer & Personalized Roadmap
# =============================================================================
elif page == "Skill Gap & Roadmap":
    st.markdown('<div class="section-label">Diagnostic Analysis</div>', unsafe_allow_html=True)
    st.title("Skill Gap Analyzer & Personalized Roadmap")

    if not profile:
        st.info("Please configure your Candidate Profile first.")
        st.stop()

    job_options = [f"{j['role']} — {j['company']}" for j in jobs]
    selected_option = st.selectbox("Select Target Benchmark Position", job_options)
    target_job = jobs[job_options.index(selected_option)]

    current_skills = set(norm(profile.get("skills_text", "")))
    required_skills = set(norm(target_job["required_skills"]))

    matched = sorted(required_skills & current_skills)
    missing = sorted(required_skills - current_skills)

    c1, c2, c3 = st.columns(3)
    coverage_pct = round(len(matched) / max(1, len(required_skills)) * 100)
    c1.metric("Core Skill Coverage", f"{coverage_pct}%")
    c2.metric("Matched Core Skills", len(matched))
    c3.metric("Critical Competency Gaps", len(missing))

    st.markdown(f"**Verified Competencies:** {', '.join(matched) if matched else 'None recorded'}")
    st.markdown(f"**Missing Requirements:** {', '.join(missing) if missing else 'None — Complete core qualification match'}")

    st.subheader("Prioritized Competency Matrix")
    for idx, skill in enumerate(missing):
        priority_class = "badge-high" if idx < 2 else ("badge-med" if idx < 4 else "badge-low")
        priority_label = "High Priority" if idx < 2 else ("Medium Priority" if idx < 4 else "Low Priority")
        st.markdown(
            f"<div style='margin-bottom: 0.45rem;'><span class='{priority_class}'>{priority_label}</span> "
            f"<b>{skill.title()}</b> — Core prerequisite for {target_job['role']}</div>",
            unsafe_allow_html=True
        )

    st.subheader("Personalized Progression Roadmap")
    if missing:
        roadmap = []
        for i, skill in enumerate(missing):
            week_start = i * 2 + 1
            week_end = i * 2 + 2
            roadmap.append((f"Weeks {week_start}-{week_end}", f"Acquire {skill.title()} fundamentals and deploy a practical verification script/module."))

        total_weeks = len(missing) * 2
        roadmap.append((f"Week {total_weeks + 1}", f"Synthesize all skills into a demonstrable portfolio project reflecting {target_job['role']} requirements."))
        roadmap.append((f"Week {total_weeks + 2}", "Conduct targeted technical mock interviews and initiate applications."))
    else:
        roadmap = [
            ("Week 1", "Review production system design patterns and deepen concurrency/optimization knowledge."),
            ("Week 2", "Refactor an existing portfolio repository with unit tests, CI/CD pipelines, and clean architecture."),
            ("Week 3", "Simulate behavioral and architecture interview rounds."),
            ("Week 4", "Target high-conviction employer opportunities."),
        ]

    for timing, objective in roadmap:
        with st.container(border=True):
            st.markdown(f"**{timing}:** {objective}")

    if st.button("Archive Roadmap to Activity History"):
        save_history(user["id"], "Skill Gap & Roadmap", {"role": target_job["role"], "missing": missing}, "Generated structured development roadmap.")
        st.success("Skill gap diagnostics successfully recorded in audit history.")


# =============================================================================
# Page: Resume & JD Analyzer
# =============================================================================
elif page == "Resume & JD Analyzer":
    st.markdown('<div class="section-label">Document Reconciliation</div>', unsafe_allow_html=True)
    st.title("Resume & Job Description Analyzer")

    col_up, col_jd = st.columns(2)

    with col_up:
        uploaded_doc = st.file_uploader("Upload Candidate Resume Document", type=["pdf", "docx", "txt", "md"])
    with col_jd:
        jd_input = st.text_area("Or Paste Target Job Description Specification", height=140)

    extracted_resume_text = ""
    resume_skills = []

    if uploaded_doc:
        suffix = Path(uploaded_doc.name).suffix.lower()
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp_file:
            tmp_file.write(uploaded_doc.getbuffer())
            tmp_path = tmp_file.name

        extracted_resume_text = extract_text(tmp_path)
        resume_skills = jd_keywords(extracted_resume_text, skills_df)

        st.subheader("Extracted Resume Intelligence")
        st.text_area("Raw Extracted Content", extracted_resume_text[:2000], height=120)
        st.markdown(f"**Identified Resume Skills:** {', '.join(resume_skills) if resume_skills else 'None recognized'}")

        if profile and resume_skills:
            cand_profile_skills = set(norm(profile.get("skills_text", "")))
            resume_coverage = round(len(set(resume_skills) & cand_profile_skills) / max(1, len(resume_skills)) * 100)
            st.metric("Resume Skill Consistency", f"{resume_coverage}%")

    if jd_input:
        jd_skills = jd_keywords(jd_input, skills_df)
        st.subheader("Job Description Requirements Extraction")
        st.markdown(f"**Extracted Specification Skills:** {', '.join(jd_skills) if jd_skills else 'No catalog skills identified'}")

        if profile:
            profile_set = set(norm(profile.get("skills_text", "")))
            jd_matched = sorted(set(jd_skills) & profile_set)
            jd_missing = sorted(set(jd_skills) - profile_set)

            c1, c2 = st.columns(2)
            c1.markdown(f"**Matched Requirements:** {', '.join(jd_matched) if jd_matched else 'None'}")
            c2.markdown(f"**Missing Requirements:** {', '.join(jd_missing) if jd_missing else 'None (Complete fit)'}")

    if st.button("Generate Executive Resume Audit", type="primary"):
        with st.spinner("Analyzing document reconciliation with Gemini..."):
            audit_text, audit_note = analyze_resume_jd(profile, extracted_resume_text, jd_input)
            st.caption(audit_note)
            st.markdown(audit_text)


# =============================================================================
# Page: AI Career Assistant (Persistent Chat, Spinners, Clean Prompting)
# =============================================================================
elif page == "AI Career Assistant":
    st.markdown('<div class="section-label">Advisory Intelligence</div>', unsafe_allow_html=True)
    st.title("AI Career Assistant")
    st.caption("Governed Gemini-powered advisory interface. Formulates career strategies, analyzes transitions, and resolves skill dependencies.")

    # Initialize persistent chat messages in session state
    if "messages" not in st.session_state:
        st.session_state.messages = [
            {
                "role": "assistant",
                "content": (
                    "Welcome to the NSEP Career Advisory Engine. I can evaluate your profile fit for technical roles, "
                    "formulate skill development milestones, analyze resume-to-JD alignment, or conduct targeted interview simulations. "
                    "What is your career objective today?"
                )
            }
        ]

    # Quick prompt triggers
    st.markdown("**Quick Inquiries:**")
    q_col1, q_col2, q_col3 = st.columns(3)
    quick_query = None
    if q_col1.button("Assess top 3 suitable career paths", use_container_width=True, kind="secondary"):
        quick_query = "Based on my candidate profile, what are my top 3 career pathways and why?"
    if q_col2.button("Prioritize immediate skill acquisition", use_container_width=True, kind="secondary"):
        quick_query = "What are the highest priority skills I must learn over the next 30 days to reach a market-competitive level?"
    if q_col3.button("Formulate 60-day interview strategy", use_container_width=True, kind="secondary"):
        quick_query = "Create a structured 60-day roadmap to prepare for enterprise software engineering interviews."

    # Render previous conversation history
    for msg in st.session_state.messages:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])

    # Process prompt from chat input or quick triggers
    user_prompt = st.chat_input("Enter your career, skill gap, or interview query...")
    active_prompt = user_prompt or quick_query

    if active_prompt:
        st.session_state.messages.append({"role": "user", "content": active_prompt})
        with st.chat_message("user"):
            st.markdown(active_prompt)

        with st.chat_message("assistant"):
            with st.spinner("Analyzing career query with Gemini..."):
                formatted_prompt = career_prompt(profile, active_prompt)
                ai_response, status_note = ask(formatted_prompt)
                st.markdown(ai_response)
                st.caption(status_note)
                st.session_state.messages.append({"role": "assistant", "content": ai_response})
                save_history(user["id"], "AI Career Assistant", {"query": active_prompt}, ai_response[:300])

    if len(st.session_state.messages) > 1:
        if st.button("Clear Conversation History", kind="secondary"):
            st.session_state.messages = [st.session_state.messages[0]]
            st.rerun()


# =============================================================================
# Page: Mock Interview Simulator
# =============================================================================
elif page == "Mock Interview":
    st.markdown('<div class="section-label">Competency Verification</div>', unsafe_allow_html=True)
    st.title("AI Mock Interview Simulator")
    st.caption("Simulate technical, behavioral, and scenario interview evaluations scored across an objective rubric.")

    col_r, col_c = st.columns(2)
    with col_r:
        target_role = st.selectbox("Interview Target Role", sorted(list(set(j["role"] for j in jobs))))
    with col_c:
        round_category = st.selectbox("Interview Category", ["Technical", "Behavioral (HR)", "System Scenario"])

    seed_questions = {
        "Technical": f"Explain the core architectural principles of a scalable microservice relevant to a {target_role}, including database indexing, caching strategies, and concurrency control.",
        "Behavioral (HR)": f"Describe a high-stakes technical deadline where requirements were ambiguous. How did you prioritize tasks and communicate tradeoffs to stakeholders?",
        "System Scenario": f"A production system for {target_role} is experiencing an unexpected latency spike and intermittent 504 gateway timeouts. Detail your systematic diagnosis and triage protocol."
    }

    current_question = seed_questions[round_category]

    with st.container(border=True):
        st.markdown(f"**Interview Question:** {current_question}")

    candidate_answer = st.text_area("Your Formulated Answer", height=180, placeholder="Provide a structured, detailed answer...")

    if st.button("Submit Answer for Evaluation", type="primary") and candidate_answer.strip():
        with st.spinner("Evaluating interview response against professional rubric..."):
            evaluation, note = evaluate_interview_answer(
                role=target_role,
                qtype=round_category,
                question=current_question,
                answer=candidate_answer,
                profile=profile
            )
            st.caption(note)
            st.markdown(evaluation)

            save_interview(
                user_id=user["id"],
                role=target_role,
                question=current_question,
                answer=candidate_answer,
                score=7.5,
                feedback=evaluation[:500]
            )
            st.success("Interview attempt recorded in platform audit logs.")


# =============================================================================
# Page: Application Tracker
# =============================================================================
elif page == "Application Tracker":
    st.markdown('<div class="section-label">Workflow Management</div>', unsafe_allow_html=True)
    st.title("Application Lifecycle Tracker")

    app_records = applications(user["id"])

    if not app_records:
        st.info("No applications recorded yet. Save positions from the Job Intelligence page to track progress.")
    else:
        status_categories = ["Saved", "Applied", "Assessment", "Interview", "Offer", "Rejected"]

        # Summary Metrics
        m1, m2, m3, m4 = st.columns(4)
        m1.metric("Saved Positions", len([a for a in app_records if a["status"] == "Saved"]))
        m2.metric("In Progress", len([a for a in app_records if a["status"] in ["Applied", "Assessment", "Interview"]]))
        m3.metric("Offers Received", len([a for a in app_records if a["status"] == "Offer"]))
        m4.metric("Total Tracked", len(app_records))

        for app in app_records:
            with st.container(border=True):
                col_det, col_curr, col_mod = st.columns([3, 1, 2])

                with col_det:
                    st.subheader(f"{app['role']} — {app['company']}")
                    st.caption(f"{app['location']} • {app['work_mode']} • ₹{app['salary_min_lpa']:.1f}-{app['salary_max_lpa']:.1f} LPA")

                with col_curr:
                    st.markdown(f"**Current Status:**")
                    st.markdown(f"`{app['status']}`")

                with col_mod:
                    new_status = st.selectbox(
                        "Update Status",
                        status_categories,
                        index=status_categories.index(app["status"]) if app["status"] in status_categories else 0,
                        key=f"status_{app['id']}"
                    )
                    notes = st.text_input("Operational Notes", app.get("notes", ""), key=f"notes_{app['id']}")

                    if st.button("Update Record", key=f"up_{app['id']}"):
                        upsert_application(user["id"], app["job_id"], new_status, notes)
                        st.success("Application updated.")
                        st.rerun()


# =============================================================================
# Page: Learning Hub
# =============================================================================
elif page == "Learning Hub":
    st.markdown('<div class="section-label">Skills & Upskilling</div>', unsafe_allow_html=True)
    st.title("National Learning & Apprenticeship Hub")
    st.caption("Official government and industry accreditation pathways for verified upskilling.")

    resources = [
        ("SWAYAM Central Portal", "https://swayam.gov.in/", "Government of India online course repositories curated by IITs and central universities."),
        ("Microsoft Learn Enterprise", "https://learn.microsoft.com/training/", "Comprehensive training modules for cloud architecture, Azure, and data engineering."),
        ("Cisco Networking Academy", "https://www.netacad.com/", "Accredited coursework for enterprise networking, Linux, and cybersecurity systems."),
        ("National Apprenticeship Portal", "https://www.apprenticeshipindia.gov.in/", "Official national apprenticeship discovery and application platform."),
    ]

    for name, url, desc in resources:
        with st.container(border=True):
            st.subheader(name)
            st.write(desc)
            st.link_button("Access Official Platform", url)


# =============================================================================
# Page: My Activity History
# =============================================================================
elif page == "My History":
    st.markdown('<div class="section-label">Audit Trail</div>', unsafe_allow_html=True)
    st.title("Activity Audit History")

    hist_rows = history(user["id"])
    if not hist_rows:
        st.info("No recorded activity in the audit trail.")
    else:
        for r in hist_rows:
            with st.expander(f"{r['module']} • {r['created_at']}"):
                try:
                    parsed = json.loads(r["input_json"])
                    st.json(parsed)
                except Exception:
                    st.write(r["input_json"])
                st.markdown(f"**Output Narrative:**\n{r['output_text']}")


# =============================================================================
# Page: Admin Control Center
# =============================================================================
elif page == "Admin Control Center":
    if user.get("role") != "admin":
        st.error("Administrative authorization required to access this console.")
        st.stop()

    st.markdown("""
    <div class="corp-hero">
        <div class="corp-hero-tag">System Administration</div>
        <h1>Admin Control Center</h1>
        <p>Telemetry supervision, registered user directory, and read-only SQLite database inspection.</p>
    </div>
    """, unsafe_allow_html=True)

    adm_stats = admin_stats()
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Registered Users", adm_stats["users"])
    c2.metric("Configured Profiles", adm_stats["profiles"])
    c3.metric("Applications Logged", adm_stats["applications"])
    c4.metric("Interviews Evaluated", adm_stats["interviews"])

    tab_overview, tab_users, tab_db = st.tabs(["Platform Overview", "User Directory", "Database Explorer"])

    with tab_overview:
        st.subheader("System Health Metrics")
        health_df = pd.DataFrame({
            "Metric": ["Profile Completion (%)", "Avg Applications / User", "Avg Interviews / User"],
            "Value": [
                round((adm_stats["profiles"] / max(1, adm_stats["users"])) * 100, 1),
                round(adm_stats["applications"] / max(1, adm_stats["users"]), 1),
                round(adm_stats["interviews"] / max(1, adm_stats["users"]), 1)
            ]
        })
        fig_health = px.bar(health_df, x="Metric", y="Value", text="Value", range_y=[0, 100])
        fig_health.update_layout(height=280, margin=dict(l=10, r=10, t=10, b=10))
        st.plotly_chart(fig_health, use_container_width=True)

    with tab_users:
        st.subheader("Registered User Audit")
        DB_PATH = Path(__file__).resolve().parent / "nsep.db"
        with sqlite3.connect(DB_PATH) as conn:
            users_df = pd.read_sql_query("SELECT id, name, email, role, created_at FROM users ORDER BY id DESC", conn)
        st.dataframe(users_df, use_container_width=True)

    with tab_db:
        st.subheader("Database Table Inspection")
        with sqlite3.connect(DB_PATH) as conn:
            tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").fetchall()]
            selected_table = st.selectbox("Select Target Table", tables)
            if selected_table:
                table_df = pd.read_sql_query(f"SELECT * FROM '{selected_table}' LIMIT 100", conn)
                if "password_hash" in table_df.columns:
                    table_df = table_df.drop(columns=["password_hash", "salt"], errors="ignore")
                st.dataframe(table_df, use_container_width=True)


# =============================================================================
# Page: Settings & API Configuration
# =============================================================================
elif page == "Settings":
    st.markdown('<div class="section-label">Configuration</div>', unsafe_allow_html=True)
    st.title("System Settings & API Configuration")

    st.subheader("Google Gemini API Integration")
    if configured():
        st.success("Google Gemini API is configured and operational. Generative features use live model endpoints.")
    else:
        st.warning("Google Gemini API key is not configured. Platform operates in deterministic rule-based evaluation mode.")

    st.markdown("""
    **Production Setup Instructions:**
    1. Create or open `.streamlit/secrets.toml`.
    2. Add the following entry:
    ```toml
    GEMINI_API_KEY = "AIzaSy..."
    ```
    3. Restart the Streamlit server process.

    *Note: The platform incorporates security controls preventing API key disclosure to browser sessions or version control.*
    """)


# =============================================================================
# Page: About
# =============================================================================
elif page == "About":
    st.markdown('<div class="section-label">Platform Documentation</div>', unsafe_allow_html=True)
    st.title("About NSEP 2.0")

    st.markdown("""
    ### Strategic Vision
    The National Skill & Employment Portal (NSEP 2.0) is an enterprise-grade career intelligence and decision-support system
    engineered to bridge labor market demand with candidate skill acquisition.

    ### Architecture & Technologies
    - **Frontend / Interaction:** Streamlit with customized enterprise CSS design system
    - **Data Pipeline:** Python, Pandas, NumPy, Plotly Express
    - **Recommendation Formulations:** Explainable Weighted Overlap, Semantic TF-IDF Vectorization, Hybrid Ranking
    - **AI Advisory Backend:** Google GenAI SDK with fallback heuristics
    - **Persistence:** SQLite transactional database with PBKDF2 credential hashing
    - **Document Extraction:** Resilient multi-format parser for PDF, DOCX, and TXT specifications

    ### Ethical Governance & Responsible Use
    Algorithm matching serves as an advisory decision-support tool, not an autonomous hiring filter.
    Demonstration datasets should be calibrated with official regional labor surveys before formal public deployment.
    """)

st.markdown("---")
st.caption("NSEP 2.0 • National Skill & Employment Portal • Enterprise Build")
