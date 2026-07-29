import { Tool } from "./types";
import { repoInspectionTools } from "./repo-inspection-tools";

/**
 * The strict central registry of all available tools.
 * Tools must be explicitly registered here before they can be assigned to an agent's allow-list.
 */
class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  /**
   * Registers a tool into the global registry.
   */
  public register(tool: Tool) {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool ${tool.name} is already registered.`);
    }
    this.tools.set(tool.name, tool);
  }

  /**
   * Retrieves the explicitly allowed tools.
   * Throws a security-relevant error if an allowed tool name is not in the registry.
   */
  public getAllowedTools(allowedNames: string[]): Tool[] {
    return allowedNames.map((name) => {
      const tool = this.tools.get(name);
      if (!tool) {
        throw new Error(
          `Security Exception: Agent requested access to unregistered tool '${name}'`,
        );
      }
      return tool;
    });
  }
}

export const registry = new ToolRegistry();

for (const tool of repoInspectionTools) {
  registry.register(tool);
}
