/**
 * Layer 3: Execution Configurations
 */

export type ExecutionCommand =
  | {
      type: 'launch';
      launch_file: string;
      arguments?: Record<string, string>;
    }
  | {
      type: 'run';
      package: string;
      executable: string;
      arguments?: Record<string, string>;
      parameters?: Record<string, unknown>;
    };

export interface ExecutionConfiguration {
  id: string;
  name: string;
  description?: string;
  global_parameter_values?: Record<string, unknown>;
  execution_commands: ExecutionCommand[];
}
