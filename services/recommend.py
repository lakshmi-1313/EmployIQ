"""
NSEP 2.0 - Recommendation Engine Service
Implements weighted profile matching, TF-IDF semantic similarity,
and explainable hybrid career ranking algorithms.
"""

import re
import math
from typing import List, Dict, Any, Set
import pandas as pd


def norm(skills_input: Any) -> List[str]:
    """
    Normalize comma, newline, or whitespace separated skills into canonical lowercased tokens.
    """
    if not skills_input:
        return []
    if isinstance(skills_input, list):
        items = skills_input
    else:
        # Split on commas, semicolons, pipe, or newlines
        items = re.split(r"[,;\n|]+", str(skills_input))

    result = []
    for item in items:
        cleaned = item.strip().lower()
        if cleaned:
            # Strip excessive punctuation but keep tech chars like node.js, ci/cd
            cleaned = re.sub(r"^[^\w\.\+#/]+|[^\w\.\+#/]+$", "", cleaned)
            if cleaned and cleaned not in result:
                result.append(cleaned)
    return result


def jd_keywords(text: str, skills_df: pd.DataFrame) -> List[str]:
    """
    Extract recognized skills from arbitrary text (resume or job description)
    using boundary-safe regex matching against the skills catalog.
    """
    if not text:
        return []
    text_lower = text.lower()
    detected = []

    for _, row in skills_df.iterrows():
        canonical = str(row["skill"]).strip().lower()
        aliases = [canonical]
        if "alias" in row and pd.notna(row["alias"]):
            aliases.extend([a.strip().lower() for a in str(row["alias"]).split(",") if a.strip()])

        for term in aliases:
            # Word boundary regex escape
            pattern = r"(?:\b|_)" + re.escape(term) + r"(?:\b|_)"
            if re.search(pattern, text_lower):
                if canonical not in detected:
                    detected.append(canonical)
                break

    return detected


def _tfidf_similarity(text_a: str, text_b: str) -> float:
    """
    Compute cosine similarity of term frequency vectors between two texts.
    """
    def tokenize(t):
        return re.findall(r"\b[a-zA-Z0-9_\.+#/-]{2,}\b", t.lower())

    tokens_a = tokenize(text_a)
    tokens_b = tokenize(text_b)

    if not tokens_a or not tokens_b:
        return 0.0

    vocab = set(tokens_a) | set(tokens_b)
    vec_a = {word: tokens_a.count(word) for word in vocab}
    vec_b = {word: tokens_b.count(word) for word in vocab}

    dot_product = sum(vec_a[w] * vec_b[w] for w in vocab)
    mag_a = math.sqrt(sum(v * v for v in vec_a.values()))
    mag_b = math.sqrt(sum(v * v for v in vec_b.values()))

    if mag_a == 0 or mag_b == 0:
        return 0.0

    return round((dot_product / (mag_a * mag_b)) * 100, 1)


def rank(profile: Dict[str, Any], jobs: List[Dict[str, Any]], method: str = "hybrid") -> List[Dict[str, Any]]:
    """
    Score and rank jobs based on candidate profile attributes:
    - weighted: 60% required skills + 20% preferred skills + 10% experience + 10% domain
    - semantic: TF-IDF vector similarity of profile narrative to job description
    - hybrid: 65% weighted + 35% semantic
    """
    cand_skills: Set[str] = set(norm(profile.get("skills_text", "") or profile.get("skills", [])))
    cand_interests = str(profile.get("interests", "")).lower()
    cand_exp = profile.get("experience", "Beginner")

    exp_multipliers = {
        "Beginner": 0.85,
        "Some projects or internship": 0.95,
        "Experienced": 1.0,
    }
    exp_factor = exp_multipliers.get(cand_exp, 0.85)

    profile_text = f"{profile.get('field', '')} {cand_interests} {' '.join(cand_skills)} {profile.get('projects', '')}"

    scored_jobs = []

    for j in jobs:
        req_skills = set(norm(j.get("required_skills", "")))
        pref_skills = set(norm(j.get("preferred_skills", "")))

        matched_req = sorted(cand_skills & req_skills)
        missing_req = sorted(req_skills - cand_skills)
        matched_pref = sorted(cand_skills & pref_skills)

        # 1. Weighted score
        req_score = (len(matched_req) / max(1, len(req_skills))) * 60.0
        pref_score = (len(matched_pref) / max(1, len(pref_skills))) * 20.0
        domain_score = 10.0 if any(term in j.get("domain", "").lower() for term in cand_interests.split()) else 4.0
        exp_score = 10.0 * exp_factor

        weighted = round(min(100.0, req_score + pref_score + domain_score + exp_score))

        # 2. Semantic score
        job_corpus = f"{j.get('role', '')} {j.get('domain', '')} {j.get('description', '')} {j.get('required_skills', '')} {j.get('preferred_skills', '')}"
        semantic = _tfidf_similarity(profile_text, job_corpus)
        semantic = min(100.0, max(15.0, round(semantic * 1.35)))  # Scale into readable range

        # 3. Hybrid score
        hybrid = round(weighted * 0.65 + semantic * 0.35)

        scored_jobs.append({
            "job_id": j["job_id"],
            "role": j["role"],
            "company": j["company"],
            "domain": j["domain"],
            "location": j["location"],
            "work_mode": j["work_mode"],
            "salary_min_lpa": float(j["salary_min_lpa"]),
            "salary_max_lpa": float(j["salary_max_lpa"]),
            "description": j["description"],
            "matched": matched_req,
            "missing": missing_req,
            "preferred_matched": matched_pref,
            "match": weighted,
            "semantic_score": semantic,
            "hybrid_match": hybrid,
        })

    sort_key = "hybrid_match" if method == "hybrid" else ("match" if method == "weighted" else "semantic_score")
    scored_jobs.sort(key=lambda x: x[sort_key], reverse=True)
    return scored_jobs


def recommendation_comparison(profile: Dict[str, Any], jobs: List[Dict[str, Any]]) -> pd.DataFrame:
    """Compare top recommendation rankings across methods for auditability."""
    hybrid_res = rank(profile, jobs, method="hybrid")[:5]
    weighted_res = rank(profile, jobs, method="weighted")[:5]
    semantic_res = rank(profile, jobs, method="semantic")[:5]

    data = []
    for i in range(min(5, len(hybrid_res))):
        data.append({
            "Rank": f"#{i+1}",
            "Hybrid (Recommended)": f"{hybrid_res[i]['role']} ({hybrid_res[i]['hybrid_match']}%)",
            "Weighted Profile": f"{weighted_res[i]['role']} ({weighted_res[i]['match']}%)",
            "Semantic TF-IDF": f"{semantic_res[i]['role']} ({semantic_res[i]['semantic_score']}%)",
        })
    return pd.DataFrame(data)
