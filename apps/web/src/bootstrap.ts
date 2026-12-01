import { APP_LICENSE, APP_NAME, SOURCE_REPO_URL } from "@sporeboard/shared";
import { ItemKindRegistry } from "@sporeboard/board";

export function createAppBootstrapInfo(): {
  appName: string;
  license: string;
  sourceRepoUrl: string;
  registeredKinds: number;
} {
  const registry = new ItemKindRegistry();
  return {
    appName: APP_NAME,
    license: APP_LICENSE,
    sourceRepoUrl: SOURCE_REPO_URL,
    registeredKinds: registry.list().length,
  };
}
