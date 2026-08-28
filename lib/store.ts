import "server-only";

import { generateLatex } from "./latex";
import { generateEuropassCandidateXml } from "./europass-candidate";
import { generateSkillsPassportXml } from "./europass-skillspassport";
import type { CV } from "./cv-types";

export const CV_JSON_PATH = "content/cv.json";
export const CV_TEX_PATH = "main_reordered.tex";
/** Published Cedefop SkillsPassport schema (V3.0). */
export const CV_EUROPASS_XML_PATH = "europass.xml";
/** HR-XML Candidate — the only format europass.europa.eu imports. */
export const CV_EUROPASS_PROFILE_PATH = "europass-profile.xml";

export type PersistMode = "filesystem" | "github";

export interface PersistResult {
  mode: PersistMode;
  /** Human-readable note shown in the editor after a save. */
  detail: string;
}

function serialiseJson(cv: CV): string {
  return JSON.stringify(cv, null, 2) + "\n";
}

/**
 * Writes the CV back to wherever this deployment keeps it, regenerating
 * main_reordered.tex from the same data so the download a visitor gets can
 * never drift from the page they are looking at.
 *
 * Which backend runs is decided by environment, not by code changes:
 *   GITHUB_TOKEN + GITHUB_REPO set -> commit to the repo (works on Vercel)
 *   otherwise                      -> write to disk (local development)
 */
export async function persistCV(cv: CV): Promise<PersistResult> {
  const json = serialiseJson(cv);
  const tex = generateLatex(cv);
  const europassXml = generateSkillsPassportXml(cv);
  const europassProfile = generateEuropassCandidateXml(cv);

  if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPO) {
    return commitToGitHub(json, tex, europassXml, europassProfile);
  }
  return writeToDisk(json, tex, europassXml, europassProfile);
}

/** Regenerates a .tex without saving — used by the download routes. */
export function renderLatex(cv: CV): string {
  return generateLatex(cv);
}

export function renderEuropassXml(cv: CV): string {
  return generateSkillsPassportXml(cv);
}

export function renderEuropassProfileXml(cv: CV): string {
  return generateEuropassCandidateXml(cv);
}

async function writeToDisk(
  json: string,
  tex: string,
  europassXml: string,
  europassProfile: string
): Promise<PersistResult> {
  const { writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const root = process.cwd();

  try {
    await writeFile(join(root, CV_JSON_PATH), json, "utf8");
    await writeFile(join(root, CV_TEX_PATH), tex, "utf8");
    await writeFile(join(root, CV_EUROPASS_XML_PATH), europassXml, "utf8");
    await writeFile(join(root, CV_EUROPASS_PROFILE_PATH), europassProfile, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new Error(
        "This deployment has a read-only filesystem, so edits cannot be saved to disk. " +
          "Set GITHUB_TOKEN and GITHUB_REPO to save by committing to the repository instead."
      );
    }
    throw error;
  }

  // Best effort: keeps the downloadable PDFs in step with the edit when a local
  // TeX toolchain is present. Never fails the save.
  const { compilePdfs, PDF_TARGETS } = await import("./pdf");
  const pdf = await compilePdfs([{ tex, output: PDF_TARGETS.ats }]);

  return {
    mode: "filesystem",
    detail:
      `Wrote ${CV_JSON_PATH}, ${CV_TEX_PATH}, ${CV_EUROPASS_XML_PATH} and ` +
      `${CV_EUROPASS_PROFILE_PATH} — ${pdf.detail}. ` +
      "Commit them when you are ready.",
  };
}

const GITHUB_API = "https://api.github.com";

async function github<T>(
  path: string,
  init?: RequestInit & { body?: string }
): Promise<T> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `GitHub API ${init?.method ?? "GET"} ${path} failed (${response.status}). ${detail.slice(0, 300)}`
    );
  }
  return (await response.json()) as T;
}

/**
 * Commits both files in a single commit via the Git Data API. The simpler
 * Contents API can only write one file per call, which would leave the repo
 * momentarily holding a cv.json and a .tex that disagree.
 */
async function commitToGitHub(
  json: string,
  tex: string,
  europassXml: string,
  europassProfile: string
): Promise<PersistResult> {
  const repo = process.env.GITHUB_REPO!;
  const branch = process.env.GITHUB_BRANCH || "main";
  const base = `/repos/${repo}`;

  const ref = await github<{ object: { sha: string } }>(
    `${base}/git/ref/heads/${encodeURIComponent(branch)}`
  );
  const headSha = ref.object.sha;

  const headCommit = await github<{ tree: { sha: string } }>(
    `${base}/git/commits/${headSha}`
  );

  const tree = await github<{ sha: string }>(`${base}/git/trees`, {
    method: "POST",
    body: JSON.stringify({
      base_tree: headCommit.tree.sha,
      tree: [
        { path: CV_JSON_PATH, mode: "100644", type: "blob", content: json },
        { path: CV_TEX_PATH, mode: "100644", type: "blob", content: tex },
        {
          path: CV_EUROPASS_XML_PATH,
          mode: "100644",
          type: "blob",
          content: europassXml,
        },
        {
          path: CV_EUROPASS_PROFILE_PATH,
          mode: "100644",
          type: "blob",
          content: europassProfile,
        },
      ],
    }),
  });

  const commit = await github<{ sha: string }>(`${base}/git/commits`, {
    method: "POST",
    body: JSON.stringify({
      message: "Update CV from the web editor",
      tree: tree.sha,
      parents: [headSha],
    }),
  });

  await github(`${base}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha }),
  });

  return {
    mode: "github",
    detail:
      `Committed ${commit.sha.slice(0, 7)} to ${repo}@${branch}. ` +
      "The live site updates once the deployment finishes, usually under a minute.",
  };
}
