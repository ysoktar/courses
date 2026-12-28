// The tools of the course, by name. A page writes <div data-widget="name"></div>; only the files it needs are loaded.
import { toolLoader } from "../../shared/js/lecture.js";

const FILES = {
  method: () => import("./tools/method.js"), neuron: () => import("./tools/neuron.js"), brain: () => import("./tools/brain.js"), senses: () => import("./tools/senses.js"), attention: () => import("./tools/attention.js"),
  learn: () => import("./tools/learn.js"), memory: () => import("./tools/memory.js"), mind: () => import("./tools/mind.js"), sorting: () => import("./tools/sorting.js"), practice: () => import("./tools/practice.js"),
};
/** Tool name → the file it is in. */
export const TOOLS = {
  assign: "method", scatter: "method", third: "method", darts: "method", twins: "method", neuron: "neuron", synapse: "neuron", brainmap: "brain", splitbrain: "brain",
  jnd: "senses", weber: "senses", sdt: "senses", tone: "senses", direction: "senses", gestalt: "senses", cues: "senses", illusion: "senses", context: "senses", search: "attention", stroop: "attention",
  conditioning: "learn", predict: "learn", blocking: "learn", lever: "learn", records: "learn", shaping: "learn", maze: "learn",
  flash: "memory", span: "memory", recall: "memory", levels: "memory", forgetting: "memory", ebbinghaus: "memory", savings: "memory", sleep: "memory", cards: "memory",
  wason: "mind", room: "mind", srn: "mind", observers: "mind", match: "sorting", buckets: "sorting", drill: "practice", mock: "practice",
};

export const mountAll = toolLoader(TOOLS, FILES);
