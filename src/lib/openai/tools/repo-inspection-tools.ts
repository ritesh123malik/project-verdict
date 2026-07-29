import * as fs from "fs";
import * as path from "path";

import { glob } from "glob";

import { Tool } from "./types";

function safePath(workspacePath: string, targetPath: string): string {
  const resolved = path.resolve(workspacePath, targetPath);
  if (!resolved.startsWith(path.resolve(workspacePath))) {
    throw new Error("Path traversal is not allowed.");
  }
  return resolved;
}

export const listFilesTool: Tool = {
  name: "list_files",
  definition: {
    type: "function",
    function: {
      name: "list_files",
      description: "Lists all files in a specific directory within the workspace.",
      parameters: {
        type: "object",
        properties: {
          directory: {
            type: "string",
            description:
              "The directory path relative to the root of the workspace. Use '.' for the root.",
          },
        },
        required: ["directory"],
        additionalProperties: false,
      },
    },
  },
  execute: async (args: { directory: string }, meta: import("../tool-call").CallWithToolsMeta) => {
    if (!meta.workspacePath) throw new Error("workspacePath is required in meta context.");

    const targetDir = safePath(meta.workspacePath, args.directory);
    if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
      return { error: `Directory not found: ${args.directory}` };
    }

    // Limit to depth 2 to avoid huge output, unless specifically requested
    const files = await glob("**/*", { cwd: targetDir, maxDepth: 2, nodir: true });
    return { files: files.slice(0, 100) }; // Cap to 100 files
  },
};

export const readFileTool: Tool = {
  name: "read_file",
  definition: {
    type: "function",
    function: {
      name: "read_file",
      description: "Reads the content of a specific file within the workspace.",
      parameters: {
        type: "object",
        properties: {
          filePath: {
            type: "string",
            description: "The file path relative to the root of the workspace.",
          },
        },
        required: ["filePath"],
        additionalProperties: false,
      },
    },
  },
  execute: async (args: { filePath: string }, meta: import("../tool-call").CallWithToolsMeta) => {
    if (!meta.workspacePath) throw new Error("workspacePath is required in meta context.");

    const targetFile = safePath(meta.workspacePath, args.filePath);
    if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
      return { error: `File not found: ${args.filePath}` };
    }

    const content = fs.readFileSync(targetFile, "utf-8");
    // Cap read size to avoid context overflow
    if (content.length > 20000) {
      return { content: content.slice(0, 20000) + "\n...[TRUNCATED]" };
    }
    return { content };
  },
};

export const listTestsTool: Tool = {
  name: "list_tests",
  definition: {
    type: "function",
    function: {
      name: "list_tests",
      description: "Scans the workspace for common test files (e.g., .test.ts, .spec.js, etc).",
      parameters: {
        type: "object",
        properties: {},
        required: [],
        additionalProperties: false,
      },
    },
  },
  execute: async (_args: unknown, meta: import("../tool-call").CallWithToolsMeta) => {
    if (!meta.workspacePath) throw new Error("workspacePath is required in meta context.");

    const testFiles = await glob("**/*.{test,spec}.{js,ts,jsx,tsx}", {
      cwd: meta.workspacePath,
      ignore: ["node_modules/**"],
    });

    return { testFiles: testFiles.slice(0, 50) }; // Cap output
  },
};

export const repoInspectionTools = [listFilesTool, readFileTool, listTestsTool];
