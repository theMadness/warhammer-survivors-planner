import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const DEFAULT_SOURCE_DIR = path.join(
  PROJECT_ROOT,
  "references",
  "Bulk Export",
  "Assets",
  "Resources",
  "spritesheets",
);
const DEFAULT_DLC_SOURCE_DIR = path.join(
  PROJECT_ROOT,
  "references",
  "Bulk Export",
  "Assets",
  "BundledAssets",
  "dlc",
  "ws_broncos",
  "persistent",
  "art",
  "2D",
  "sprites",
);
const DEFAULT_OUTPUT_DIR = path.join(PROJECT_ROOT, "references", "extracted");
const DEFAULT_ATLAS_MAP = new Map([
  ["171", "AOS_UI_New.png"],
  ["199", "40K_UI_New.png"],
  ["164", "AOS_Items.png"],
  ["241", "40K_Items.png"],
  ["129", "WS_Items.png"],
  ["cab-7f04426d1b84a81b028e9823315c57df", "AOS_VFX_Broncos.png"],
  ["cab-58deb18ba7359b4522807a8c63084af5", "40K_VFX_Broncos.png"],
  ["cab-f589ee2f14b5701e6ad2135dc8645238", "AOS_Items_Broncos.png"],
  ["cab-2b58b5edd65b909633661abc7a2ba011", "AOS_Items_Broncos.png"],
  ["cab-dff849bc687a5b6ac6a3bea2de7e43df", "40K_Items_Broncos.png"],
]);

export function globToRegExp(glob) {
  const expression = [...glob]
    .map((character) => {
      if (character === "*") return ".*";
      if (character === "?") return ".";
      return character.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
    })
    .join("");

  return new RegExp(`^${expression}$`);
}

export function unityRectToImageGeometry(rect, atlasHeight) {
  return `${rect.m_Width}x${rect.m_Height}+${rect.m_X}+${atlasHeight - rect.m_Y - rect.m_Height}`;
}

export function findAtlasForTexture(texture, atlasMap) {
  return (
    atlasMap.get(texture?.m_Collection) ??
    atlasMap.get(String(texture?.m_PathID ?? ""))
  );
}

function parseAtlasMap(value) {
  const map = new Map();
  for (const entry of value.split(",")) {
    const separator = entry.indexOf("=");
    if (separator <= 0 || separator === entry.length - 1) {
      throw new Error(
        `Invalid atlas mapping "${entry}". Expected PATH_ID_OR_COLLECTION=ATLAS.png.`,
      );
    }
    map.set(entry.slice(0, separator), entry.slice(separator + 1));
  }
  return map;
}

function parseArguments(argv) {
  const options = {
    sourceDirs: [DEFAULT_SOURCE_DIR, DEFAULT_DLC_SOURCE_DIR],
    outputDir: DEFAULT_OUTPUT_DIR,
    atlasMap: new Map(DEFAULT_ATLAS_MAP),
    force: false,
    allMapped: false,
    help: false,
  };
  const positionals = [];

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      options.help = true;
    } else if (argument === "--force") {
      options.force = true;
    } else if (argument === "--all-mapped") {
      options.allMapped = true;
    } else if (
      ["--source", "--output", "--atlas", "--atlas-map", "--magick"].includes(
        argument,
      )
    ) {
      const value = argv[index + 1];
      if (!value || value.startsWith("--"))
        throw new Error(`Missing value for ${argument}.`);
      index += 1;

      if (argument === "--source") options.sourceDirs = [path.resolve(value)];
      if (argument === "--output") options.outputDir = path.resolve(value);
      if (argument === "--atlas") options.atlas = value;
      if (argument === "--atlas-map") {
        for (const [textureId, atlas] of parseAtlasMap(value))
          options.atlasMap.set(textureId, atlas);
      }
      if (argument === "--magick") options.magick = value;
    } else if (argument.startsWith("-")) {
      throw new Error(`Unknown option: ${argument}`);
    } else {
      positionals.push(argument);
    }
  }

  if (
    !options.help &&
    (options.allMapped ? positionals.length !== 0 : positionals.length !== 1)
  ) {
    throw new Error(
      options.allMapped
        ? "Do not provide a sprite-name glob with --all-mapped."
        : "Provide exactly one sprite-name glob or use --all-mapped.",
    );
  }
  options.pattern = positionals[0];
  return options;
}

function findMagick(command) {
  if (command) return command;

  const probe = spawnSync("magick", ["-version"], {
    stdio: "ignore",
    windowsHide: true,
  });
  if (!probe.error && probe.status === 0) return "magick";

  if (process.platform === "win32") {
    const installRoots = [
      process.env.ProgramFiles,
      process.env["ProgramFiles(x86)"],
    ].filter(Boolean);
    for (const root of installRoots) {
      let directories;
      try {
        directories = fs
          .readdirSync(root)
          .filter((name) => /^ImageMagick-/i.test(name))
          .sort()
          .reverse();
      } catch {
        continue;
      }
      for (const directory of directories) {
        const executable = path.join(root, directory, "magick.exe");
        if (fs.existsSync(executable)) return executable;
      }
    }
  }

  throw new Error(
    "ImageMagick was not found. Install it, add magick to PATH, or pass --magick <path>.",
  );
}

function runMagick(magick, args) {
  const result = spawnSync(magick, args, {
    encoding: "utf8",
    windowsHide: true,
  });
  if (result.error)
    throw new Error(`Could not run ImageMagick: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(
      `ImageMagick failed: ${(result.stderr || result.stdout || "").trim()}`,
    );
  }
  return result.stdout.trim();
}

function safeFileName(name) {
  const fileName = name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
    .replace(/[. ]+$/g, "");
  if (!fileName || fileName === "." || fileName === "..") {
    throw new Error(
      `Sprite has an invalid output name: ${JSON.stringify(name)}`,
    );
  }
  return fileName;
}

function readJsonFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return readJsonFiles(entryPath);
    return entry.isFile() && entry.name.toLowerCase().endsWith(".json")
      ? [entryPath]
      : [];
  });
}

export function readSpriteDescriptors(sourceDirs, pattern) {
  const matcher = globToRegExp(pattern.replace(/\.json$/i, ""));
  const matches = [];

  for (const sourceRoot of sourceDirs) {
    for (const descriptorPath of readJsonFiles(sourceRoot)) {
      let descriptor;
      try {
        descriptor = JSON.parse(fs.readFileSync(descriptorPath, "utf8"));
      } catch (error) {
        throw new Error(
          `Could not read sprite descriptor ${descriptorPath}: ${error.message}`,
        );
      }

      const fileName = path.basename(
        descriptorPath,
        path.extname(descriptorPath),
      );
      if (
        matcher.test(fileName) ||
        (typeof descriptor.m_Name === "string" &&
          matcher.test(descriptor.m_Name))
      ) {
        matches.push({
          descriptor,
          descriptorPath,
          sourceRoot,
          descriptorDir: path.dirname(descriptorPath),
        });
      }
    }
  }

  return matches;
}

export function readMappedSpriteDescriptors(
  sourceDirs,
  atlasMap = DEFAULT_ATLAS_MAP,
) {
  return readSpriteDescriptors(sourceDirs, "*").filter(({ descriptor }) =>
    findAtlasForTexture(descriptor.m_RD?.m_Texture, atlasMap),
  );
}

function prepareCrop(match, options, atlasDimensions) {
  const { descriptor, descriptorPath } = match;
  const spriteName = descriptor.m_Name;
  if (typeof spriteName !== "string" || !spriteName) {
    throw new Error(`Missing m_Name in ${descriptorPath}.`);
  }

  const texture = descriptor.m_RD?.m_Texture;
  const textureId = String(texture?.m_PathID ?? "");
  const rect = descriptor.m_RD?.m_TextureRect;
  if (!textureId || !rect)
    throw new Error(`Missing texture or crop rectangle in ${descriptorPath}.`);
  for (const key of ["m_X", "m_Y", "m_Width", "m_Height"]) {
    if (!Number.isInteger(rect[key]))
      throw new Error(`Invalid ${key} in ${descriptorPath}.`);
  }
  if (rect.m_X < 0 || rect.m_Y < 0 || rect.m_Width <= 0 || rect.m_Height <= 0) {
    throw new Error(`Invalid crop rectangle in ${descriptorPath}.`);
  }

  const atlasValue =
    options.atlas ?? findAtlasForTexture(texture, options.atlasMap);
  if (!atlasValue) {
    throw new Error(
      `No atlas is configured for texture collection ${texture?.m_Collection ?? "(unknown)"} ` +
        `or PathID ${textureId} (${spriteName}). ` +
        "Use --atlas for one source sheet or --atlas-map COLLECTION_OR_PATH_ID=ATLAS.png.",
    );
  }
  const atlasCandidates = path.isAbsolute(atlasValue)
    ? [atlasValue]
    : [
        path.resolve(match.descriptorDir, atlasValue),
        path.resolve(match.sourceRoot, atlasValue),
      ];
  const atlasPath =
    atlasCandidates.find((candidate) => fs.existsSync(candidate)) ??
    atlasCandidates[0];
  if (!fs.existsSync(atlasPath))
    throw new Error(`Atlas image does not exist: ${atlasPath}`);

  let dimensions = atlasDimensions.get(atlasPath);
  if (!dimensions) {
    const identify = runMagick(options.magick, [
      "identify",
      "-format",
      "%w %h",
      atlasPath,
    ]);
    dimensions = identify.split(/\s+/).map(Number);
    if (!Number.isInteger(dimensions[0]) || !Number.isInteger(dimensions[1])) {
      throw new Error(`Could not determine atlas dimensions: ${atlasPath}`);
    }
    atlasDimensions.set(atlasPath, dimensions);
  }
  const [atlasWidth, atlasHeight] = dimensions;
  if (
    rect.m_X + rect.m_Width > atlasWidth ||
    rect.m_Y + rect.m_Height > atlasHeight
  ) {
    throw new Error(
      `Crop rectangle extends outside ${atlasPath} (${descriptorPath}).`,
    );
  }

  const atlasFolder = path.parse(atlasPath).name;
  const destination = path.join(
    options.outputDir,
    atlasFolder,
    `${safeFileName(spriteName)}.png`,
  );
  return {
    spriteName,
    atlasPath,
    destination,
    rect,
    geometry: unityRectToImageGeometry(rect, atlasHeight),
  };
}

export function extractSprites(options) {
  const sourceDirs = options.sourceDirs.filter((sourceDir) =>
    fs.existsSync(sourceDir),
  );
  for (const sourceDir of sourceDirs) {
    if (!fs.statSync(sourceDir).isDirectory()) {
      throw new Error(
        `Sprite descriptor directory does not exist: ${sourceDir}`,
      );
    }
  }
  if (sourceDirs.length === 0) {
    throw new Error(
      `Sprite descriptor directories do not exist: ${options.sourceDirs.join(", ")}`,
    );
  }
  const matches = options.allMapped
    ? readMappedSpriteDescriptors(sourceDirs, options.atlasMap)
    : readSpriteDescriptors(sourceDirs, options.pattern);
  if (matches.length === 0)
    throw new Error(
      options.allMapped
        ? "No sprite descriptors reference a configured atlas."
        : `No sprite descriptors matched "${options.pattern}".`,
    );

  options.magick = findMagick(options.magick);
  const atlasDimensions = new Map();
  const crops = matches.map((match) =>
    prepareCrop(match, options, atlasDimensions),
  );
  const destinations = new Set();
  for (const crop of crops) {
    if (destinations.has(crop.destination))
      throw new Error(`Multiple sprites would overwrite ${crop.destination}.`);
    destinations.add(crop.destination);
    if (!options.force && fs.existsSync(crop.destination)) {
      throw new Error(
        `Output already exists; refusing to overwrite it: ${crop.destination} (use --force).`,
      );
    }
  }

  for (const crop of crops) {
    fs.mkdirSync(path.dirname(crop.destination), { recursive: true });
    runMagick(options.magick, [
      crop.atlasPath,
      "-crop",
      crop.geometry,
      "+repage",
      crop.destination,
    ]);
    const outputDimensions = runMagick(options.magick, [
      "identify",
      "-format",
      "%w %h",
      crop.destination,
    ]);
    const expectedDimensions = `${crop.rect.m_Width} ${crop.rect.m_Height}`;
    if (outputDimensions !== expectedDimensions) {
      throw new Error(
        `Unexpected output dimensions for ${crop.destination}: ${outputDimensions}.`,
      );
    }
    console.log(
      `Extracted ${crop.spriteName} -> ${path.relative(process.cwd(), crop.destination)}`,
    );
  }

  console.log(
    `Extracted ${crops.length} sprite${crops.length === 1 ? "" : "s"} as PNG.`,
  );
}

function printHelp() {
  console.log(`Usage: node scripts/extract-sprites.js [<sprite-glob> | --all-mapped] [options]

Extract matching Unity sprite descriptors from the base-game and DLC exports.

Options:
  --source <dir>       Search this directory recursively instead of the default sources
  --all-mapped         Extract every descriptor using a configured atlas mapping
  --output <dir>       Output root (default: references/extracted)
  --atlas <file>       Use one atlas image for every match
  --atlas-map <map>    Add PathID or collection mappings, e.g. 203=UI.png,cab-123=VFX.png
  --magick <command>   ImageMagick executable (default: magick on PATH)
  --force              Overwrite existing PNGs
  --help, -h           Show this help

Known base PathIDs: 171 -> AOS_UI_New.png; 199 -> 40K_UI_New.png; 164 -> AOS_Items.png;
241 -> 40K_Items.png; 129 -> WS_Items.png.
Known DLC collections resolve to the matching *_Broncos.png atlases.
Example: node scripts/extract-sprites.js "Frame_WeaponSlots_Evo_*"`);
}

function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  extractSprites(options);
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    main();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}
