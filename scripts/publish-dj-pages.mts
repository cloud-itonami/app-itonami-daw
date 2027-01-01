/**
 * Typed GitHub Pages publisher for KAMI DJ (ui-dj/dist at `/` + legacy CLJS DAW at `/daw/`).
 *
 * Commits the built static site onto `refs/heads/gh-pages` using a throwaway git index,
 * preserving the previous `gh-pages` commit as parent (rollback anchor) and never touching
 * the working branch. Zero .sh / .mjs scripts.
 *
 * Usage:
 *   Dry-run (default): node scripts/publish-dj-pages.mts --dry-run [--allow-unmerged-dry-run]
 *   Publish merged:    node scripts/publish-dj-pages.mts --publish [--source-ref origin/main]
 */

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const BRANCH = "gh-pages";

function readArgValue(argv: readonly string[], flag: string): string | undefined {
  const idx = argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= argv.length) return undefined;
  return argv[idx + 1];
}

function runGit(args: readonly string[], opts: { readonly cwd?: string; readonly env?: NodeJS.ProcessEnv } = {}): string {
  return execFileSync("git", [...args], {
    cwd: opts.cwd,
    env: opts.env,
    encoding: "utf8",
  }).trim();
}

function tryGit(args: readonly string[], opts: { readonly cwd?: string; readonly env?: NodeJS.ProcessEnv } = {}): string | null {
  try {
    return execFileSync("git", [...args], {
      cwd: opts.cwd,
      env: opts.env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

function countFiles(dir: string): number {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) count += countFiles(full);
    else if (entry.isFile()) count += 1;
  }
  return count;
}

function main(): void {
  const argv = process.argv.slice(2);
  const publish = argv.includes("--publish");
  const allowUnmergedDryRun = !publish && argv.includes("--allow-unmerged-dry-run");
  const sourceRef = readArgValue(argv, "--source-ref") ?? (publish ? "origin/main" : "HEAD");

  const repoRoot = runGit(["rev-parse", "--show-toplevel"]);
  const gitDir = runGit(["rev-parse", "--absolute-git-dir"]);
  const distDir = resolve(readArgValue(argv, "--dist-dir") ?? join(repoRoot, "ui-dj", "dist"));

  if (!existsSync(join(distDir, "index.html"))) {
    throw new Error(`Missing built ui-dj/dist/index.html at ${distDir}. Run pnpm --dir ui-dj run build first.`);
  }

  const indexHtml = readFileSync(join(distDir, "index.html"), "utf8");
  if (/(?:src|href)=["']\/assets\//.test(indexHtml)) {
    throw new Error("Refusing publish: index.html contains root-absolute /assets/ URL (must be relative ./assets/)");
  }

  runGit(["fetch", "origin", "main", BRANCH, "--quiet"]);
  const sourceCommit = runGit(["rev-parse", sourceRef]);
  const originMain = runGit(["rev-parse", "origin/main"]);
  const rollbackSha = tryGit(["rev-parse", `origin/${BRANCH}`]);

  if (!allowUnmergedDryRun) {
    const okAncestor = tryGit(["merge-base", "--is-ancestor", originMain, sourceCommit]);
    if (okAncestor === null) {
      throw new Error(
        `Refusing publish: source ${sourceRef} (${sourceCommit.slice(0, 12)}) does not contain origin/main (${originMain.slice(0, 12)}).`,
      );
    }
  }

  const stageDir = mkdtempSync(join(tmpdir(), "kami-dj-pages-stage-"));
  const indexFile = join(tmpdir(), `kami-dj-pages-${Date.now()}.index`);

  try {
    // 1. Copy built KAMI DJ Console (ui-dj/dist) at root /
    cpSync(distDir, stageDir, { recursive: true });
    writeFileSync(join(stageDir, ".nojekyll"), "", "utf8");
    cpSync(join(stageDir, "index.html"), join(stageDir, "404.html"));

    // 2. Preserve legacy CLJS DAW under /daw/ from existing origin/gh-pages
    if (rollbackSha) {
      const dawStage = join(stageDir, "daw");
      mkdirSync(dawStage, { recursive: true });
      const hasNestedDaw = tryGit(["cat-file", "-e", `origin/${BRANCH}:daw/js/main.js`]) !== null;
      if (hasNestedDaw) {
        const tarBuf = execFileSync("git", ["archive", "--format=tar", `origin/${BRANCH}`, "daw"], {
          maxBuffer: 64 * 1024 * 1024,
        });
        execFileSync("tar", ["-xf", "-", "-C", stageDir], { input: tarBuf });
      } else {
        const legacyFiles = ["index.html", "404.html", "js/main.js", "js/manifest.edn"];
        for (const rel of legacyFiles) {
          const exists = tryGit(["cat-file", "-e", `origin/${BRANCH}:${rel}`]) !== null;
          if (!exists) continue;
          const outPath = join(dawStage, rel);
          mkdirSync(resolve(outPath, ".."), { recursive: true });
          const bytes = execFileSync("git", ["show", `origin/${BRANCH}:${rel}`], {
            maxBuffer: 64 * 1024 * 1024,
          });
          writeFileSync(outPath, bytes);
        }
      }
    }

    // 3. Assert required output layout (including PWA manifest & icons)
    for (const required of [
      "index.html",
      "404.html",
      ".nojekyll",
      "manifest.webmanifest",
      "icons/icon-192.svg",
      "icons/icon-512.svg",
      "daw/index.html",
      "daw/js/main.js",
    ]) {
      if (!existsSync(join(stageDir, required))) {
        throw new Error(`Staged Pages artifact missing required file: ${required}`);
      }
    }
    const assetsDir = join(stageDir, "assets");
    if (!existsSync(assetsDir) || !readdirSync(assetsDir).some((f) => f.endsWith(".js"))) {
      throw new Error("Staged Pages artifact missing assets/*.js bundle");
    }

    // 4. Build tree & commit using throwaway index (never mutates current branch/index)
    const gitEnv: NodeJS.ProcessEnv = { ...process.env, GIT_INDEX_FILE: indexFile };
    runGit(["--git-dir", gitDir, "--work-tree", stageDir, "add", "-A", "-f", "."], { cwd: stageDir, env: gitEnv });
    const treeSha = runGit(["--git-dir", gitDir, "--work-tree", stageDir, "write-tree"], { cwd: stageDir, env: gitEnv });

    const commitMsg = [
      `pages: publish KAMI DJ v2 ${sourceCommit.slice(0, 12)} (AWAI-5129)`,
      "",
      "Root / serves KAMI DJ v2 (ui-dj/dist with relative ./assets/ paths + PWA manifest/icons).",
      "Legacy CLJS DAW preserved under /daw/.",
      `Rollback anchor: ${rollbackSha ?? "(none)"}.`,
    ].join("\n");

    const commitArgs = ["--git-dir", gitDir, "commit-tree", treeSha];
    if (rollbackSha) commitArgs.push("-p", rollbackSha);
    commitArgs.push("-m", commitMsg);
    const commitSha = runGit(commitArgs);
    const stagedFileCount = countFiles(stageDir);

    if (publish) {
      runGit(["push", "origin", `${commitSha}:refs/heads/${BRANCH}`]);
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: publish ? "published" : "dry-run",
          sourceRef,
          sourceCommit,
          originMain,
          rollbackSha,
          publishedSha: commitSha,
          treeSha,
          stagedFileCount,
          url: "https://cloud-itonami.github.io/app-itonami-daw/",
          legacyUrl: "https://cloud-itonami.github.io/app-itonami-daw/daw/",
        },
        null,
        2,
      ),
    );
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
    rmSync(indexFile, { force: true });
  }
}

main();
