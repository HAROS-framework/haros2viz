/**
 * Package-related utility functions for filtering and metric calculation
 */

import type { Model } from '../types/model';
import type { Package, Workspace } from '../types/layer0';

/**
 * Count node implementations for a package
 */
export function countNodeImplementationsForPackage(model: Model, packageName: string): number {
  return model.node_implementations.filter((ni) => ni.package === packageName).length;
}

/**
 * Count launch descriptions associated with a package via heuristic path matching
 * Since launch_file_id is not explicitly linked to packages, we use file path matching
 */
export function countLaunchDescriptionsForPackage(
  model: Model,
  pkg: Package
): number {
  return model.launch_descriptions.filter((ld) => {
    // Try to match launch file path against package path
    if (!ld.launch_file_id) return false;

    // Simple heuristic: if the launch file path contains the package name or path
    const launchPath = ld.launch_file_id.toLowerCase();
    const packageName = pkg.name.toLowerCase();
    const packagePath = pkg.path.toLowerCase();

    return launchPath.includes(packageName) || launchPath.includes(packagePath);
  }).length;
}

/**
 * Count issues scoped to a package by matching file path
 */
export function countIssuesForPackage(model: Model, pkg: Package): number {
  return model.issues.filter((issue) => {
    if (!issue.location) return false;
    // Match if issue location path is within package path
    const issuePath = issue.location.file_path.toLowerCase();
    const packagePath = pkg.path.toLowerCase();
    return issuePath.includes(packagePath) || issuePath.startsWith(pkg.name.toLowerCase());
  }).length;
}

/**
 * Get node implementations for a package
 */
export function getNodeImplementationsForPackage(
  model: Model,
  packageName: string
) {
  return model.node_implementations.filter((ni) => ni.package === packageName);
}

/**
 * Get launch descriptions associated with a package via heuristic path matching
 */
export function getLaunchDescriptionsForPackage(model: Model, pkg: Package) {
  return model.launch_descriptions.filter((ld) => {
    if (!ld.launch_file_id) return false;
    const launchPath = ld.launch_file_id.toLowerCase();
    const packageName = pkg.name.toLowerCase();
    const packagePath = pkg.path.toLowerCase();
    return launchPath.includes(packageName) || launchPath.includes(packagePath);
  });
}

/**
 * Get issues scoped to a package
 */
export function getIssuesForPackage(model: Model, pkg: Package) {
  return model.issues.filter((issue) => {
    if (!issue.location) return false;
    const issuePath = issue.location.file_path.toLowerCase();
    const packagePath = pkg.path.toLowerCase();
    return issuePath.includes(packagePath) || issuePath.startsWith(pkg.name.toLowerCase());
  });
}

/**
 * Find a package by ID in the first workspace
 */
export function findPackageById(model: Model, packageId: string): Package | undefined {
  const workspace = model.workspaces[0];
  if (!workspace) return undefined;
  return workspace.packages.find((p) => p.id === packageId);
}

/**
 * Get the first workspace
 */
export function getFirstWorkspace(model: Model): Workspace | undefined {
  return model.workspaces[0];
}
