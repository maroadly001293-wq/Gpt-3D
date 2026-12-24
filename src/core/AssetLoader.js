import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

export class AssetLoader {
  constructor() {
    this.gltfLoader = new GLTFLoader();
  }

  async loadOptionalGLB(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const data = await response.arrayBuffer();
      const basePath = new URL("./", new URL(url, window.location.href)).href;
      return await this.gltfLoader.parseAsync(data, basePath);
    } catch (error) {
      console.warn("Optional model could not be loaded:", url, error);
      return null;
    }
  }
}
