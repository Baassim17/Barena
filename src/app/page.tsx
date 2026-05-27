import { readFileSync } from "node:fs";
import path from "node:path";

import { RivageShell } from "@/components/RivageShell";

type CloneData = {
  htmlAttrs: Record<string, string>;
  bodyAttrs: Record<string, string>;
  bodyHtml: string;
  stylesheets: string[];
  externalScripts: string[];
  inlineHeadScripts: string[];
  inlineBodyScripts: string[];
};

function getCloneData(): CloneData {
  const filePath = path.join(
    process.cwd(),
    "src",
    "generated",
    "barenagolf-clone.json"
  );

  return JSON.parse(readFileSync(filePath, "utf8")) as CloneData;
}

export default function Home() {
  const clone = getCloneData();
  return <RivageShell clone={clone} />;
}
