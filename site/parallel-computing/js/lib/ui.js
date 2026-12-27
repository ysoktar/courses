// UI building blocks: C/C++/CUDA syntax highlighting.

import { highlight } from "../../../shared/js/dom.js";

export { h, $, $$, escapeHtml, dedent } from "../../../shared/js/dom.js";

// ---------------------------------------------------------------- C / C++ / CUDA highlighting
//   tok-kw    control flow and declarations   for if return struct …
//   tok-type  types                           int float size_t dim3 …
//   tok-con   CUDA qualifiers                 __global__ __shared__ __syncthreads …
//   tok-lit   CUDA built-in variables         threadIdx blockIdx blockDim gridDim warpSize
//   tok-fn    CUDA runtime API                cudaMalloc cudaMemcpy …
//   tok-op    <<< >>> launch brackets
//   tok-str / tok-num / tok-cmt               "text", 42, // comments
const words = (t) => new Set(t.split(/\s+/).filter(Boolean));
const KW = words(`for while do if else return break continue switch case default struct class typedef using namespace template
typename const static extern inline volatile sizeof new delete public private auto #include #define #pragma unroll true false nullptr NULL`);
const TYPE = words(`void int unsigned signed char short long float double bool size_t dim3 float2 float4 int2 int4 uchar uint
cudaError_t cudaArray_t cudaTextureObject_t cudaPitchedPtr cudaExtent std thread mutex atomic`);
const CON = words(`__global__ __device__ __host__ __shared__ __constant__ __restrict__ __syncthreads __syncwarp __threadfence __align__
__launch_bounds__ __CUDA_ARCH__ __cluster_dims__`);
const LIT = words("threadIdx blockIdx blockDim gridDim warpSize");
export const wordClass = (w) => (LIT.has(w) ? "tok-lit" : CON.has(w) ? "tok-con" : TYPE.has(w) ? "tok-type" : KW.has(w) ? "tok-kw"
  : /^(cuda|cu)[A-Z]\w*$|^tex[123]D\w*$|^make_cuda\w+$/.test(w) ? "tok-fn" : null);

export function highlightC(src) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(<<<|>>>)|(\b\d+(?:\.\d+)?f?\b)|(#?[A-Za-z_][A-Za-z0-9_]*)/g;
  return highlight(src, re, ([, cmt, str, launch, num, word]) =>
    (cmt ? "tok-cmt" : str ? "tok-str" : launch ? "tok-op" : num ? "tok-num" : word ? wordClass(word) : null));
}
