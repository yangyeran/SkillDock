import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const roots = readRepeatedArgument("--root");
const output = readSingleArgument("--output") || path.resolve("data", "user-skill-index.json");

if (roots.length === 0) {
  console.error("请使用 --root 提供至少一个用户级 Skill 根目录。");
  process.exitCode = 1;
} else {
  await main();
}

function readRepeatedArgument(name) {
  const values = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === name && args[index + 1]) values.push(args[index + 1]);
  }
  return values;
}

function readSingleArgument(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

async function main() {
  const visitedDirectories = new Set();
  const skills = [];
  const resolvedRoots = [];

  for (const root of roots) {
    const absoluteRoot = path.resolve(root);
    const realRoot = await fs.realpath(absoluteRoot);
    resolvedRoots.push({ input: absoluteRoot, real: realRoot, label: makeRootLabel(realRoot) });
    await walkRoot(realRoot, realRoot, makeRootLabel(realRoot), visitedDirectories, skills);
  }

  skills.sort((left, right) => left.name.localeCompare(right.name, "zh-CN"));

  const manifest = {
    schemaVersion: 1,
    scope: "user",
    generatedAt: new Date().toISOString(),
    roots: resolvedRoots,
    skills
  };

  await fs.mkdir(path.dirname(path.resolve(output)), { recursive: true });
  await fs.writeFile(path.resolve(output), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`已扫描 ${skills.length} 个用户级 Skill`);
  console.log(`索引文件 ${path.resolve(output)}`);
}

async function walkRoot(directory, root, rootLabel, visitedDirectories, skills) {
  let realDirectory;
  try {
    realDirectory = await fs.realpath(directory);
  } catch {
    return;
  }

  if (visitedDirectories.has(realDirectory)) return;
  visitedDirectories.add(realDirectory);

  let entries;
  try {
    entries = await fs.readdir(realDirectory, { withFileTypes: true });
  } catch {
    return;
  }

  const skillFile = entries.find((entry) => entry.isFile() && entry.name === "SKILL.md");
  if (skillFile) {
    const skillDirectory = realDirectory;
    const entryPath = path.join(skillDirectory, skillFile.name);
    const skill = await readSkill(entryPath, skillDirectory, root, rootLabel);
    if (skill) skills.push(skill);
  }

  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    if ([".git", "node_modules", ".venv", "__pycache__"].includes(entry.name)) continue;
    await walkRoot(path.join(realDirectory, entry.name), root, rootLabel, visitedDirectories, skills);
  }
}

async function readSkill(entryPath, skillDirectory, root, rootLabel) {
  let content;
  let stat;
  try {
    [content, stat] = await Promise.all([
      fs.readFile(entryPath, "utf8"),
      fs.stat(entryPath)
    ]);
  } catch {
    return null;
  }

  const frontmatter = parseFrontmatter(content);
  const name = frontmatter.name || path.basename(skillDirectory);
  const description = normalizeWhitespace(frontmatter.description || "");
  const relativeDirectory = path.relative(root, skillDirectory).split(path.sep).join("/") || ".";
  const canonicalPath = `${rootLabel}/${relativeDirectory}`;
  const id = createHash("sha256").update(canonicalPath).digest("hex").slice(0, 24);
  const summary = normalizeWhitespace([name, description].filter(Boolean).join("。 ")).slice(0, 480);

  return {
    id,
    scope: "user",
    name,
    description,
    summary,
    group: "未分组",
    rootLabel,
    rootPath: root,
    skillPath: skillDirectory,
    entryFile: entryPath,
    relativeDirectory,
    contentBytes: stat.size,
    summaryBytes: Buffer.byteLength(summary, "utf8"),
    updatedAt: stat.mtime.toISOString(),
    contentHash: createHash("sha256").update(content).digest("hex")
  };
}

function parseFrontmatter(content) {
  const lines = content.split(/\r?\n/);
  if (lines[0]?.trim() !== "---") return {};

  const values = {};
  for (let index = 1; index < lines.length; index += 1) {
    if (lines[index].trim() === "---") break;
    const match = lines[index].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) continue;

    const key = match[1];
    const rawValue = match[2].trim();
    if (rawValue === "|" || rawValue === ">") {
      const continuation = [];
      for (let next = index + 1; next < lines.length; next += 1) {
        if (!/^\s+/.test(lines[next]) || /^[A-Za-z0-9_-]+:\s*/.test(lines[next])) break;
        continuation.push(lines[next].trim());
        index = next;
      }
      values[key] = continuation.join(rawValue === ">" ? " " : "\n");
      continue;
    }
    values[key] = stripQuotes(rawValue);
  }
  return values;
}

function stripQuotes(value) {
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim();
}

function makeRootLabel(root) {
  const parts = root.split(path.sep).filter(Boolean);
  const parent = parts.at(-2) || "user";
  const leaf = parts.at(-1) || "skills";
  return `${parent.replace(/^\./, "")}/${leaf}`;
}
