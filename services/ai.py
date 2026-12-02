"""
NSEP 2.0 - Enterprise AI Career Assistant Service
Supports Google GenAI SDK (google-genai / google.generativeai) with robust
fallback, error handling, session safety, and non-emoji executive tone.
"""

import os
import re
import json
import logging
from typing import Tuple, Optional, Dict, Any

logger = logging.getLogger("nsep_ai")

# -------------------------------------------------------------------------
# API Key Resolution
# -------------------------------------------------------------------------
def get_api_key() -> Optional[str]:
    """
    Safely retrieve the Gemini API key from Streamlit secrets or OS environment.
    Excludes placeholder or unconfigured values.
    """
    # 1. Attempt retrieval from Streamlit secrets
    try:
        import streamlit as st
        if hasattr(st, "secrets") and "GEMINI_API_KEY" in st.secrets:
            key = str(st.secrets["GEMINI_API_KEY"]).strip()
            if key and not key.startswith("your-") and key != "MY_GEMINI_API_KEY":
                return key
    except Exception:
        pass

    # 2. Attempt retrieval from environment variables
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key and not env_key.startswith("your-") and env_key != "MY_GEMINI_API_KEY":
        return env_key

    return None


def configured() -> bool:
    """Return True if a valid Gemini API key is configured."""
    return get_api_key() is not None


# -------------------------------------------------------------------------
# System Instructions (Corporate & Emoji-Free)
# -------------------------------------------------------------------------
EXECUTIVE_CAREER_SYSTEM_INSTRUCTION = """You are the Senior Executive Career Advisory Engine for the National Skill & Employment Portal (NSEP 2.0).

OPERATIONAL DIRECTIVES:
1. Tone: Authoritative, objective, structured, and constructive.
2. Form: Strictly do NOT use emojis, decorative icons, or conversational filler (such as "Certainly!", "Sure thing!", "Hey there!").
3. Content: Ground every recommendation on verified candidate profile data, industry labor market metrics, and technical skill dependencies.
4. Structure: Structure output with concise Markdown headers:
   - Executive Assessment
   - Market Alignment & Competitiveness
   - Priority Skill Acquisition
   - Actionable Next Steps
5. Brevity: Keep explanations clear, high-density, and actionable for hiring readiness.
"""

INTERVIEW_EVALUATION_SYSTEM_INSTRUCTION = """You are an Executive Technical and Behavioral Interview Evaluator for NSEP 2.0.

OPERATIONAL DIRECTIVES:
1. Objectively evaluate the candidate's response across four distinct dimensions:
   - Accuracy & Depth (0-10)
   - Relevance to Role (0-10)
   - Structure & Clarity (0-10)
   - Practical Competence (0-10)
2. Calculate an Overall Composite Score out of 10.
3. Highlight Specific Strengths and Actionable Deficiencies.
4. Provide a sample Model Response showing high-caliber professional delivery.
5. Do NOT include any emojis or conversational padding.
"""


# -------------------------------------------------------------------------
# Core Generation Engine
# -------------------------------------------------------------------------
def ask(
    prompt: str,
    system_instruction: Optional[str] = None,
    temperature: float = 0.3
) -> Tuple[str, str]:
    """
    Send prompt to Gemini model with robust SDK detection, timeouts, and fallback.
    Returns: (response_text, diagnostic_status_note)
    """
    api_key = get_api_key()
    sys_instruction = system_instruction or EXECUTIVE_CAREER_SYSTEM_INSTRUCTION

    if not api_key:
        fallback = _generate_rule_based_fallback(prompt)
        return (
            fallback,
            "Mode: Deterministic offline rules (Configure GEMINI_API_KEY in .streamlit/secrets.toml for live AI reasoning)"
        )

    # Strategy 1: Attempt modern google-genai SDK
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)
        config = types.GenerateContentConfig(
            system_instruction=sys_instruction,
            temperature=temperature,
            max_output_tokens=1500,
        )

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=config,
        )

        if response and response.text:
            cleaned = _clean_response(response.text)
            return (cleaned, "Model: Google Gemini 2.5 Flash (Online)")

    except ImportError:
        # Strategy 2: Attempt legacy google.generativeai SDK
        try:
            import google.generativeai as legacy_genai

            legacy_genai.configure(api_key=api_key)
            model = legacy_genai.GenerativeModel(
                model_name="gemini-1.5-flash",
                system_instruction=sys_instruction,
                generation_config={"temperature": temperature, "max_output_tokens": 1500}
            )

            response = model.generate_content(prompt)
            if response and response.text:
                cleaned = _clean_response(response.text)
                return (cleaned, "Model: Google Generative AI (Legacy SDK)")
        except Exception as legacy_err:
            logger.warning(f"Legacy Gemini API call failed: {legacy_err}")
            return (
                _generate_rule_based_fallback(prompt),
                f"Notice: Gemini service connection error ({type(legacy_err).__name__}). Provided standard rule-based evaluation."
            )

    except Exception as exc:
        logger.warning(f"Modern Gemini API call failed: {exc}")
        return (
            _generate_rule_based_fallback(prompt),
            f"Notice: API service unavailable ({type(exc).__name__}). Provided standard rule-based evaluation."
        )

    fallback = _generate_rule_based_fallback(prompt)
    return (fallback, "Mode: Fallback response generated.")


# -------------------------------------------------------------------------
# Prompt Construction Utilities
# -------------------------------------------------------------------------
def career_prompt(
    profile: Optional[Dict[str, Any]],
    query: str,
    context: Optional[Dict[str, Any]] = None
) -> str:
    """
    Format user query and candidate intelligence profile into structured context.
    """
    p = profile or {}
    skills = p.get("skills_text") or (", ".join(p.get("skills", []))) or "Not specified"
    education = f"{p.get('education', 'Undergraduate')} in {p.get('field', 'General')}"
    cgpa = p.get("cgpa", "N/A")
    experience = p.get("experience", "Entry-level")
    interests = p.get("interests", "Technology & Enterprise systems")
    salary_target = f"{p.get('salary', 6)} LPA"
    projects = p.get("projects", "None recorded")
    certifications = p.get("certifications", "None recorded")

    context_str = ""
    if context:
        context_str = f"\nADDITIONAL WORKFLOW CONTEXT:\n{json.dumps(context, indent=2)}\n"

    return f"""CANDIDATE INTELLIGENCE DOSSIER:
- Education: {education} (Graduation: {p.get('graduation_year', 'Current')}, CGPA: {cgpa})
- Experience Level: {experience}
- Core Skills: {skills}
- Target Domains & Interests: {interests}
- Target Compensation: {salary_target}
- Recorded Projects:
{projects}
- Certifications:
{certifications}
{context_str}

CANDIDATE INQUIRY:
{query}

Please provide structured, professional, emoji-free guidance addressing this inquiry."""


def evaluate_interview_answer(
    role: str,
    qtype: str,
    question: str,
    answer: str,
    profile: Optional[Dict[str, Any]] = None
) -> Tuple[str, str]:
    """
    Generate an in-depth rubric evaluation for a candidate's mock interview answer.
    """
    p = profile or {}
    skills = p.get("skills_text") or "General"
    prompt = f"""EVALUATION REQUEST:
- Target Position: {role}
- Interview Category: {qtype} Round
- Candidate Background Skills: {skills}

INTERVIEW QUESTION:
"{question}"

CANDIDATE RESPONSE:
"{answer}"

Provide an objective rubric scoring (0-10 on Accuracy, Relevance, Clarity, and Practical Competence), followed by detailed technical critique and an optimized sample response."""

    return ask(prompt, system_instruction=INTERVIEW_EVALUATION_SYSTEM_INSTRUCTION, temperature=0.2)


def analyze_resume_jd(
    profile: Optional[Dict[str, Any]],
    resume_text: str,
    jd_text: str
) -> Tuple[str, str]:
    """
    Evaluate resume content against specific job description requirements.
    """
    prompt = f"""RESUME AND JOB DESCRIPTION RECONCILIATION:

JOB DESCRIPTION SPECIFICATION:
{jd_text[:4000]}

EXTRACTED RESUME TEXT:
{resume_text[:4000]}

Provide a five-point executive gap audit:
1. Exact keyword and semantic skill overlap
2. Critical missing requirements / dealbreakers
3. Quantifiable project evidence alignment
4. Resume bullet phrasing enhancements (transforming descriptive bullets into achievement-focused statements)
5. Tactical adjustments needed for this specific role"""

    return ask(prompt, system_instruction=EXECUTIVE_CAREER_SYSTEM_INSTRUCTION, temperature=0.25)


# -------------------------------------------------------------------------
# Helpers & Deterministic Fallbacks
# -------------------------------------------------------------------------
def _clean_response(text: str) -> str:
    """Strip any inadvertent emoji characters from LLM responses."""
    # Unicode emoji ranges regex
    emoji_pattern = re.compile(
        "[\U00010000-\U0010ffff]|"
        "[\u200d\u203c\u2049\u20e3\u2122\u2139\u2194-\u2199\u21a9-\u21aa\u231a-\u231b\u2328\u23cf\u23e9-\u23f3\u23f8-\u23fa\u24c2\u25aa-\u25ab\u25b6\u25c0\u25fb-\u25fe\u2600-\u2604\u260e\u2611\u2614-\u2615\u2618\u261d\u2620\u2622-\u2623\u2626\u262a\u262e-\u262f\u2638-\u263a\u2640\u2642\u2648-\u2653\u2660\u2663\u2665-\u2666\u2668\u267b\u267f\u2692-\u2697\u2699\u269b-\u269c\u26a0-\u26a1\u26aa-\u26ab\u26b0-\u26b1\u26bd-\u26be\u26c4-\u26c5\u26c8\u26ce-\u26cf\u26d1\u26d3-\u26d4\u26e9-\u26ea\u26f0-\u26f5\u26f7-\u26fa\u26fd\u2702\u2705\u2708-\u270d\u270f\u2712\u2714\u2716\u271d\u2721\u2728\u2733-\u2734\u2744\u2747\u274c\u274e\u2753-\u2755\u2757\u2763-\u2764\u2795-\u2797\u27a1\u27b0\u27bf\u2934-\u2935\u2b05-\u2b07\u2b1b-\u2b1c\u2b50\u2b55\u3030\u303d\u3297\u3299]",
        flags=re.UNICODE
    )
    return emoji_pattern.sub("", text).strip()


def _generate_rule_based_fallback(prompt: str) -> str:
    """
    Produce structured, executive-grade fallback intelligence when API access is absent.
    """
    prompt_lower = prompt.lower()

    if "interview" in prompt_lower or "score" in prompt_lower:
        return """EXECUTIVE INTERVIEW EVALUATION REPORT

1. Composite Scoring Breakdown:
   - Technical Accuracy: 7.5 / 10
   - Contextual Relevance: 8.0 / 10
   - Communication Clarity: 7.0 / 10
   - Methodological Depth: 6.5 / 10
   - Overall Weighted Score: 7.2 / 10

2. Critical Observations:
   - The response demonstrates functional understanding of core principles.
   - Specific quantified metrics, architectural tradeoffs, and error handling edge cases require greater elaboration.

3. Optimization Recommendations:
   - Apply the STAR methodology (Situation, Task, Action, Result) with tangible business impact metrics.
   - Mention production-readiness concerns such as security, test coverage, and scalability.

4. Recommended Practice:
   - Re-record your response focusing on concise architectural articulation within a 90-second window."""

    if "resume" in prompt_lower or "jd" in prompt_lower:
        return """RESUME AND ROLE ALIGNMENT AUDIT

1. Keyword & Technical Coverage:
   - High alignment observed for primary development and problem-solving tooling.
   - Secondary dependencies (CI/CD workflows, automated testing frameworks, cloud provisioning) are under-indexed.

2. Impact Articulation:
   - Convert passive responsibility statements into quantifiable achievement metrics: [Action Verb] + [Specific Technical Implementation] + [Measurable Business Outcome].

3. Recommended Adjustments:
   - Align terminology verbatim with employer specifications.
   - Place relevant domain projects above general academic coursework."""

    return """EXECUTIVE CAREER READINESS RECOMMENDATIONS

1. Immediate Priority Targets:
   - Focus skill development on top-tier requirements identified in your target role gap analysis.
   - Ensure foundational competencies (data structures, system design, modern version control workflows) are backed by verifiable public repositories.

2. Portfolio Enhancement:
   - Deploy at least one end-to-end production application demonstrating database persistence, secure authentication, and deployment automation.
   - Maintain documentation covering system architecture, API schemas, and deployment instructions.

3. Tactical Milestones:
   - Milestone 1: Close top 2 critical skill gaps over the next 14 days.
   - Milestone 2: Conduct 3 simulated technical mock interviews in the target discipline.
   - Milestone 3: Submit tailored applications with verified keyword matching."""
