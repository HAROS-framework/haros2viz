/**
 * Layer 0: Codebase Structure (Workspace, Package, File)
 */

import type { ElementProvenance } from './common';

export interface File {
  id: string;
  path: string;
  language: string;
  provenance: ElementProvenance;
}

export interface Package {
  id: string;
  name: string;
  version: string;
  build_system: string;
  path: string;
  files: File[];
  provenance: ElementProvenance;
}

export interface Workspace {
  id: string;
  name: string;
  path: string;
  ros_distro: string;
  packages: Package[];
  provenance: ElementProvenance;
}
