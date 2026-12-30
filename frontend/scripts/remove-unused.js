#!/usr/bin/env node

/**
 * Remove unused variables, imports, and non-exported functions from Next.js / TypeScript project.
 *
 * Usage:
 *   node scripts/remove-unused.js
 *   node scripts/remove-unused.js --dry-run
 *   node scripts/remove-unused.js --verbose
 */

const path = require("path");
const { Project, SyntaxKind, Node } = require("ts-morph");

const ROOT = process.cwd();
const DRY_RUN = process.argv.includes("--dry-run");
const VERBOSE = process.argv.includes("--verbose");

const IGNORE_PATTERNS = [
  "node_modules",
  ".next",
  "dist",
  "build",
  "coverage",
  ".git",
];

const EXTENSIONS = [".ts", ".tsx"];

const project = new Project({
  tsConfigFilePath: path.join(ROOT, "tsconfig.json"),
  skipAddingFilesFromTsConfig: false,
});

const typeChecker = project.getTypeChecker();

function log(...args) {
  console.log(...args);
}

function verbose(...args) {
  if (VERBOSE) console.log("  ", ...args);
}

function isSourceFile(file) {
  const filePath = file.getFilePath();
  const normalized = filePath.replace(/\\/g, "/");

  if (normalized.endsWith(".d.ts")) return false;
  if (!EXTENSIONS.some((ext) => normalized.endsWith(ext))) return false;
  if (IGNORE_PATTERNS.some((pattern) => normalized.includes(`/${pattern}/`))) return false;

  return true;
}

/**
 * Check if local identifier has real references inside the file.
 * Handles imports, variables, and local functions scoped to the file.
 */
function isUnusedInFile(nameNode, sourceFile) {
  if (!nameNode || !Node.isIdentifier(nameNode)) return false;

  const name = nameNode.getText();
  if (name.startsWith("_") || name === "React") return false;

  const symbol = typeChecker.getSymbolAtLocation(nameNode);
  const allIdentifiers = sourceFile.getDescendantsOfKind(SyntaxKind.Identifier);

  const realRefs = allIdentifiers.filter((id) => {
    if (id === nameNode) return false;
    if (id.getText() !== name) return false;

    // Fast check: if node is an export specifier referencing this name, it is used
    const parent = id.getParent();
    if (parent && Node.isExportSpecifier(parent)) return true;

    // Symbol equivalence check
    if (symbol) {
      const idSymbol = typeChecker.getSymbolAtLocation(id);
      if (idSymbol === symbol) return true;
      // Handle aliased symbols (imports)
      const aliased = typeChecker.getAliasedSymbol(idSymbol);
      if (aliased === symbol) return true;
    } else {
      // Fallback: exact identifier match in AST if symbol was null
      return true;
    }

    return false;
  });

  return realRefs.length === 0;
}

/**
 * Clean unused imports
 */
function cleanImports(sourceFile, stats) {
  const importDeclarations = [...sourceFile.getImportDeclarations()];

  for (const importDecl of importDeclarations) {
    let touched = false;

    // Default import
    const defaultImport = importDecl.getDefaultImport();
    if (defaultImport && isUnusedInFile(defaultImport, sourceFile)) {
      verbose(`${sourceFile.getBaseName()}: remove default import "${defaultImport.getText()}"`);
      if (!DRY_RUN) importDecl.removeDefaultImport();
      stats.imports++;
      touched = true;
    }

    // Named imports
    for (const named of [...importDecl.getNamedImports()]) {
      const targetNode = named.getAliasNode() || named.getNameNode();
      if (isUnusedInFile(targetNode, sourceFile)) {
        verbose(`${sourceFile.getBaseName()}: remove named import "${named.getText()}"`);
        if (!DRY_RUN) named.remove();
        stats.imports++;
        touched = true;
      }
    }

    // Namespace import (import * as Foo)
    const ns = importDecl.getNamespaceImport();
    if (ns && isUnusedInFile(ns, sourceFile)) {
      verbose(`${sourceFile.getBaseName()}: remove namespace import "${ns.getText()}"`);
      if (!DRY_RUN) importDecl.removeNamespaceImport();
      stats.imports++;
      touched = true;
    }

    // Empty imports cleanup (except side-effect imports e.g. import './globals.css')
    const hasDefault = Boolean(importDecl.getDefaultImport());
    const hasNs = Boolean(importDecl.getNamespaceImport());
    const hasNamed = importDecl.getNamedImports().length > 0;
    const isSideEffectOnly = !hasDefault && !hasNs && !hasNamed && !importDecl.getImportClause();

    if (!isSideEffectOnly && !hasDefault && !hasNs && !hasNamed) {
      if (!DRY_RUN) importDecl.remove();
    }
  }
}

/**
 * Clean unused variables (non-exported only)
 */
function cleanVariables(sourceFile, stats) {
  let changed = true;
  let guard = 0;

  while (changed && guard++ < 8) {
    changed = false;
    const statements = [...sourceFile.getVariableStatements()];

    for (const stmt of statements) {
      if (stmt.wasForgotten()) continue;
      if (stmt.hasExportKeyword()) continue;

      const declarations = [...stmt.getDeclarations()];
      for (const decl of declarations) {
        if (decl.wasForgotten()) continue;
        const nameNode = decl.getNameNode();

        if (nameNode.getKind() === SyntaxKind.Identifier && isUnusedInFile(nameNode, sourceFile)) {
          const varName = decl.getName();
          verbose(`${sourceFile.getBaseName()}: remove unused variable "${varName}"`);

          if (!DRY_RUN) {
            if (stmt.getDeclarations().length === 1) {
              stmt.remove();
            } else {
              decl.remove();
            }
          }
          stats.variables++;
          changed = true;
        }
      }
    }
  }
}

/**
 * Clean unused functions (non-exported only)
 */
function cleanFunctions(sourceFile, stats) {
  let changed = true;
  let guard = 0;

  while (changed && guard++ < 8) {
    changed = false;
    const funcs = [...sourceFile.getFunctions()];

    for (const fn of funcs) {
      if (fn.wasForgotten()) continue;
      if (fn.hasExportKeyword() || fn.isDefaultExport()) continue;

      const nameNode = fn.getNameNode();
      if (nameNode && isUnusedInFile(nameNode, sourceFile)) {
        const fnName = fn.getName();
        verbose(`${sourceFile.getBaseName()}: remove unused function "${fnName}"`);

        if (!DRY_RUN) {
          fn.remove();
        }
        stats.functions++;
        changed = true;
      }
    }
  }
}

async function main() {
  log("");
  log("=========================================");
  log(" Vantage Unused Code Cleaner");
  log("=========================================");
  log(`Mode:    ${DRY_RUN ? "DRY-RUN (No changes applied)" : "MODIFY FILES"}`);
  log(`Config:  ${path.join(ROOT, "tsconfig.json")}`);
  log("");

  const sourceFiles = project.getSourceFiles().filter(isSourceFile);

  if (sourceFiles.length === 0) {
    console.error("No source files found under tsconfig.json");
    process.exit(1);
  }

  const stats = {
    files: 0,
    imports: 0,
    variables: 0,
    functions: 0,
  };

  for (const file of sourceFiles) {
    stats.files++;
    cleanImports(file, stats);
    cleanVariables(file, stats);
    cleanFunctions(file, stats);
  }

  if (!DRY_RUN) {
    await project.save();
  }

  log("-----------------------------------------");
  log(`Files scanned:       ${stats.files}`);
  log(`Unused imports:      ${stats.imports}`);
  log(`Unused variables:    ${stats.variables}`);
  log(`Unused functions:    ${stats.functions}`);
  log("-----------------------------------------");
  if (DRY_RUN) {
    log("Dry run complete. Run `pnpm run clean:unused` to apply changes.");
  } else {
    log("Cleanup completed and saved.");
  }
  log("");
}

main().catch((err) => {
  console.error("Cleanup error:", err);
  process.exit(1);
});