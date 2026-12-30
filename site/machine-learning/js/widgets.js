// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = { data: () => import("./tools/data.js"), trees: () => import("./tools/trees.js"), lines: () => import("./tools/lines.js"), nets: () => import("./tools/nets.js"), images: () => import("./tools/images.js"), agents: () => import("./tools/agents.js"), clusters: () => import("./tools/clusters.js"), margins: () => import("./tools/margins.js"), python: () => import("../../shared/js/code/python.js"), sorting: () => import("./tools/sorting.js"), practice: () => import("./tools/practice.js") };
/** Tool name → the file it is in. */
export const TOOLS = {
  versionspace: "data", scaler: "data", pca: "data", folds: "data", threshold: "data", lift: "data",
  neighbours: "trees", fit: "trees", impurity: "trees", treebuilder: "trees", regtree: "trees", bootstrap: "trees", adaboost: "trees",
  line: "lines", logistic: "lines", descent: "lines", perceptron: "lines",
  activations: "nets", softmax: "nets", neuron: "nets", boolmlp: "nets", regions: "nets", backprop: "nets", earlystop: "nets",
  conv1d: "images", conv2d: "images", shapes: "images", lstm: "images", attention: "images", skipgram: "images",
  td: "agents", gridworld: "agents", bandit: "agents",
  kmeans: "clusters", choosek: "clusters", dendrogram: "clusters", similarity: "clusters",
  svm: "margins", kernel: "margins", shatter: "margins", rbf: "margins",
  python: "python",
  match: "sorting", buckets: "sorting", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
